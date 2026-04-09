/**
 * TÓRIO TOOLS | Content Script
 * Interacts with the Google Whisk/Imagen DOM
 */

// Selectors (Robust strategy)
const SELECTORS = {
  promptInput: [
    'textarea[placeholder*="prompt"]',
    'textarea[aria-label*="prompt"]',
    'div[contenteditable="true"][aria-label*="prompt"]',
    'textarea',
    'input[type="text"]'
  ],
  generateButton: [
    'button[aria-label*="Generate"]',
    'button[aria-label*="Create"]',
    'button:has(span:contains("Generate"))',
    'button:has(span:contains("Create"))',
    'button[type="submit"]',
    '.generate-button'
  ],
  imageResults: [
    'img[src*="googleusercontent.com"]',
    'img[src*="blob:"]',
    '.image-result img',
    'div[role="grid"] img'
  ],
  loadingIndicator: [
    '[role="progressbar"]',
    '.loading-spinner',
    '.generating-indicator',
    'button[disabled] span:contains("Generating")'
  ]
};

let currentSettings = {};

/**
 * Find an element using multiple possible selectors
 * @param {Array} selectors - List of CSS selectors
 * @returns {Element|null}
 */
function findElement(selectors) {
  for (const selector of selectors) {
    try {
      const el = document.querySelector(selector);
      if (el) return el;
    } catch (e) {}
  }
  return null;
}

/**
 * Listen for messages from background script
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'EXECUTE_PROMPT') {
    executePrompt(message.payload.prompt, message.payload.settings);
  }
  return true;
});

/**
 * Fill prompt and click generate
 */
async function executePrompt(promptText, settings) {
  currentSettings = settings;
  Utils.log(`Executando prompt: ${promptText}`, 'action');

  const input = findElement(SELECTORS.promptInput);
  const btn = findElement(SELECTORS.generateButton);

  if (!input || !btn) {
    chrome.runtime.sendMessage({ 
      action: 'GENERATION_ERROR', 
      payload: { error: 'Não foi possível encontrar o campo de prompt ou o botão de gerar.' } 
    });
    return;
  }

  // Clear and fill input
  input.focus();
  if (input.tagName === 'DIV' && input.contentEditable === 'true') {
    input.innerText = promptText;
  } else {
    input.value = promptText;
  }
  
  // Trigger input events so the page reacts
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));

  await Utils.delay(500);

  // Click generate
  chrome.runtime.sendMessage({ action: 'PROMPT_SUBMITTED' });
  btn.click();
  
  // Start monitoring
  monitorGeneration();
}

/**
 * Monitor the page for generation progress
 */
async function monitorGeneration() {
  chrome.runtime.sendMessage({ action: 'GENERATION_STARTED' });

  let isGenerating = true;
  let attempts = 0;
  const maxAttempts = 60; // 2 minutes max (60 * 2s)
  
  // Initial set of images to compare later
  const initialImages = Array.from(document.querySelectorAll(SELECTORS.imageResults.join(','))).map(img => img.src);

  while (isGenerating && attempts < maxAttempts) {
    await Utils.delay(currentSettings.delayBetweenChecks || 2000);
    attempts++;

    const loading = findElement(SELECTORS.loadingIndicator);
    const btn = findElement(SELECTORS.generateButton);
    
    // Check if loading finished
    // Usually the button becomes enabled again or the progress bar disappears
    if (!loading && (btn && !btn.disabled)) {
      // Check if new images appeared
      const currentImages = Array.from(document.querySelectorAll(SELECTORS.imageResults.join(',')))
        .map(img => img.src)
        .filter(src => src && !src.includes('placeholder'));
      
      const newImages = currentImages.filter(src => !initialImages.includes(src));

      if (newImages.length > 0) {
        isGenerating = false;
        chrome.runtime.sendMessage({ 
          action: 'GENERATION_COMPLETED', 
          payload: { images: newImages } 
        });
        return;
      }
    }
    
    // Check for error messages on page
    const errorText = document.body.innerText.toLowerCase();
    if (errorText.includes('error') || errorText.includes('failed') || errorText.includes('something went wrong')) {
       // Wait a bit more just in case it's a transient UI glitch
       await Utils.delay(2000);
       if (document.body.innerText.toLowerCase().includes('error')) {
         chrome.runtime.sendMessage({ 
           action: 'GENERATION_ERROR', 
           payload: { error: 'Detectado erro na interface do Whisk.' } 
         });
         return;
       }
    }
  }

  if (attempts >= maxAttempts) {
    chrome.runtime.sendMessage({ 
      action: 'GENERATION_ERROR', 
      payload: { error: 'Timeout: A geração demorou demais ou não foi detectada.' } 
    });
  }
}

// Notify background that content script is ready
chrome.runtime.sendMessage({ action: 'CONTENT_READY' });
Utils.log('Content script pronto.', 'success');
