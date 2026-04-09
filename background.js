/**
 * TÓRIO TOOLS | Background Service Worker
 * Orchestrates the automation flow and handles downloads
 */

importScripts('utils.js');

let automationState = {
  isRunning: false,
  isPaused: false,
  currentIndex: 0,
  queue: [],
  settings: {
    delayBetweenPrompts: 3000,
    delayBetweenChecks: 2000,
    maxRetries: 3,
    projectName: 'whisk_project',
    autoDownload: true
  },
  stats: {
    total: 0,
    completed: 0,
    failed: 0,
    imagesFound: 0,
    downloadsStarted: 0
  },
  logs: []
};

// Initialize state from storage
chrome.runtime.onInstalled.addListener(async () => {
  const stored = await Utils.getStorage(['automationState']);
  if (stored.automationState) {
    // Merge stored state but reset running status
    automationState = { ...automationState, ...stored.automationState, isRunning: false, isPaused: false };
  }
  Utils.log('Extension installed and background script initialized.', 'success');
});

/**
 * Handle messages from popup and content scripts
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'START_AUTOMATION':
      startAutomation(message.payload);
      break;
    case 'PAUSE_AUTOMATION':
      pauseAutomation();
      break;
    case 'RESUME_AUTOMATION':
      resumeAutomation();
      break;
    case 'STOP_AUTOMATION':
      stopAutomation();
      break;
    case 'GET_STATE':
      sendResponse(automationState);
      break;
    case 'UPDATE_SETTINGS':
      automationState.settings = { ...automationState.settings, ...message.payload };
      saveState();
      break;
    case 'CONTENT_READY':
      // Content script is ready to receive commands
      if (automationState.isRunning && !automationState.isPaused) {
        processNextPrompt();
      }
      break;
    case 'PROMPT_SUBMITTED':
      addLog(`Prompt enviado: "${automationState.queue[automationState.currentIndex].text}"`, 'action');
      break;
    case 'GENERATION_STARTED':
      addLog('Geração iniciada...', 'info');
      break;
    case 'GENERATION_COMPLETED':
      addLog('Geração concluída!', 'success');
      handleGenerationResults(message.payload);
      break;
    case 'GENERATION_ERROR':
      handleGenerationError(message.payload);
      break;
    case 'LOG':
      addLog(message.payload.text, message.payload.type);
      break;
  }
  return true;
});

async function startAutomation(payload) {
  automationState.queue = payload.queue;
  automationState.currentIndex = 0;
  automationState.isRunning = true;
  automationState.isPaused = false;
  automationState.stats = { total: payload.queue.length, completed: 0, failed: 0, imagesFound: 0, downloadsStarted: 0 };
  automationState.logs = [];
  
  addLog('Iniciando automação...', 'success');
  saveState();
  
  // Check if we are on the right tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || (!tab.url.includes('whisk.google.com') && !tab.url.includes('imagen.google.com'))) {
    addLog('Erro: Você não está na página do Google Whisk/Imagen.', 'error');
    stopAutomation();
    return;
  }

  processNextPrompt();
}

function pauseAutomation() {
  automationState.isPaused = true;
  addLog('Automação pausada.', 'warning');
  saveState();
  notifyPopup();
}

function resumeAutomation() {
  automationState.isPaused = false;
  addLog('Automação retomada.', 'success');
  saveState();
  notifyPopup();
  processNextPrompt();
}

function stopAutomation() {
  automationState.isRunning = false;
  automationState.isPaused = false;
  addLog('Automação interrompida.', 'error');
  saveState();
  notifyPopup();
}

async function processNextPrompt() {
  if (!automationState.isRunning || automationState.isPaused) return;

  if (automationState.currentIndex >= automationState.queue.length) {
    addLog('Fila finalizada com sucesso!', 'success');
    automationState.isRunning = false;
    saveState();
    notifyPopup();
    return;
  }

  const currentPrompt = automationState.queue[automationState.currentIndex];
  addLog(`Processando prompt ${automationState.currentIndex + 1}/${automationState.queue.length}`, 'info');
  
  // Send command to content script
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    chrome.tabs.sendMessage(tab.id, { 
      action: 'EXECUTE_PROMPT', 
      payload: { 
        prompt: currentPrompt.text,
        settings: automationState.settings
      } 
    });
  }
}

async function handleGenerationResults(payload) {
  const images = payload.images || [];
  automationState.stats.imagesFound += images.length;
  addLog(`${images.length} imagens encontradas.`, 'success');

  if (automationState.settings.autoDownload && images.length > 0) {
    for (let i = 0; i < images.length; i++) {
      const filename = Utils.formatFilename(
        automationState.settings.projectName,
        automationState.currentIndex,
        i
      );
      
      chrome.downloads.download({
        url: images[i],
        filename: filename,
        saveAs: false
      });
      automationState.stats.downloadsStarted++;
    }
    addLog(`${images.length} downloads iniciados.`, 'info');
  }

  automationState.stats.completed++;
  automationState.currentIndex++;
  saveState();
  notifyPopup();

  // Wait for the configured delay before next prompt
  await Utils.delay(automationState.settings.delayBetweenPrompts);
  processNextPrompt();
}

function handleGenerationError(payload) {
  addLog(`Erro na geração: ${payload.error}`, 'error');
  
  const currentPrompt = automationState.queue[automationState.currentIndex];
  currentPrompt.retries = (currentPrompt.retries || 0) + 1;

  if (currentPrompt.retries <= automationState.settings.maxRetries) {
    addLog(`Tentativa ${currentPrompt.retries}/${automationState.settings.maxRetries} em 5 segundos...`, 'warning');
    setTimeout(processNextPrompt, 5000);
  } else {
    addLog(`Máximo de tentativas atingido para este prompt. Pulando...`, 'error');
    automationState.stats.failed++;
    automationState.currentIndex++;
    saveState();
    notifyPopup();
    processNextPrompt();
  }
}

function addLog(text, type = 'info') {
  const logEntry = {
    text,
    type,
    timestamp: new Date().toLocaleTimeString()
  };
  automationState.logs.unshift(logEntry);
  if (automationState.logs.length > 100) automationState.logs.pop();
  
  // Also log to console for debugging
  Utils.log(text, type);
  
  notifyPopup();
}

function saveState() {
  chrome.storage.local.set({ automationState });
}

function notifyPopup() {
  chrome.runtime.sendMessage({ action: 'STATE_UPDATED', payload: automationState }).catch(() => {
    // Popup might be closed, that's fine
  });
}
