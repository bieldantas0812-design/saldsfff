/**
 * TÓRIO TOOLS | Popup Controller
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Elements
  const promptInput = document.getElementById('promptInput');
  const promptCount = document.getElementById('promptCount');
  const btnPaste = document.getElementById('btnPaste');
  const btnClear = document.getElementById('btnClear');
  const btnStart = document.getElementById('btnStart');
  const btnOptions = document.getElementById('btnOptions');
  
  const inputSection = document.getElementById('inputSection');
  const progressSection = document.getElementById('progressSection');
  
  const progressBar = document.getElementById('progressBar');
  const progressPercent = document.getElementById('progressPercent');
  const statCurrent = document.getElementById('statCurrent');
  const statImages = document.getElementById('statImages');
  const statFailed = document.getElementById('statFailed');
  const currentPromptText = document.getElementById('currentPromptText');
  
  const btnPause = document.getElementById('btnPause');
  const btnResume = document.getElementById('btnResume');
  const btnStop = document.getElementById('btnStop');
  
  const logContainer = document.getElementById('logContainer');
  const btnClearLogs = document.getElementById('btnClearLogs');
  const connectionStatus = document.getElementById('connectionStatus');

  // Load initial state
  const state = await chrome.runtime.sendMessage({ action: 'GET_STATE' });
  updateUI(state);

  // Check connection to Whisk
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && (tab.url.includes('whisk.google.com') || tab.url.includes('imagen.google.com'))) {
    connectionStatus.innerText = 'Conectado ao Whisk';
    connectionStatus.className = 'status-online';
  } else {
    connectionStatus.innerText = 'Abra o Google Whisk para iniciar';
    connectionStatus.className = 'status-offline';
  }

  // Event Listeners
  promptInput.addEventListener('input', () => {
    const count = getValidPrompts().length;
    promptCount.innerText = `${count} prompts`;
  });

  btnPaste.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      promptInput.value = text;
      promptInput.dispatchEvent(new Event('input'));
    } catch (err) {
      console.error('Falha ao ler área de transferência', err);
    }
  });

  btnClear.addEventListener('click', () => {
    promptInput.value = '';
    promptInput.dispatchEvent(new Event('input'));
  });

  btnStart.addEventListener('click', () => {
    const prompts = getValidPrompts();
    if (prompts.length === 0) {
      alert('Por favor, insira pelo menos um prompt válido.');
      return;
    }

    const queue = prompts.map(text => ({ text, retries: 0 }));
    chrome.runtime.sendMessage({ 
      action: 'START_AUTOMATION', 
      payload: { queue } 
    });
  });

  btnPause.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'PAUSE_AUTOMATION' });
  });

  btnResume.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'RESUME_AUTOMATION' });
  });

  btnStop.addEventListener('click', () => {
    if (confirm('Tem certeza que deseja interromper a automação?')) {
      chrome.runtime.sendMessage({ action: 'STOP_AUTOMATION' });
    }
  });

  btnOptions.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  btnClearLogs.addEventListener('click', () => {
    logContainer.innerHTML = '';
  });

  // Listen for state updates from background
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'STATE_UPDATED') {
      updateUI(message.payload);
    }
  });

  // Helper Functions
  function getValidPrompts() {
    return promptInput.value
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
  }

  function updateUI(state) {
    if (!state) return;

    if (state.isRunning) {
      inputSection.classList.add('hidden');
      progressSection.classList.remove('hidden');
      
      // Update stats
      const percent = Math.round((state.currentIndex / state.stats.total) * 100) || 0;
      progressBar.style.width = `${percent}%`;
      progressPercent.innerText = `${percent}%`;
      statCurrent.innerText = `${state.currentIndex + 1}/${state.stats.total}`;
      statImages.innerText = state.stats.imagesFound;
      statFailed.innerText = state.stats.failed;
      
      if (state.queue[state.currentIndex]) {
        currentPromptText.innerText = state.queue[state.currentIndex].text;
      }

      // Pause/Resume buttons
      if (state.isPaused) {
        btnPause.classList.add('hidden');
        btnResume.classList.remove('hidden');
      } else {
        btnPause.classList.remove('hidden');
        btnResume.classList.add('hidden');
      }
    } else {
      inputSection.classList.remove('hidden');
      progressSection.classList.add('hidden');
    }

    // Update Logs
    if (state.logs && state.logs.length > 0) {
      renderLogs(state.logs);
    }
  }

  function renderLogs(logs) {
    logContainer.innerHTML = '';
    logs.forEach(log => {
      const div = document.createElement('div');
      div.className = `log-entry ${log.type}`;
      div.innerHTML = `<span class="log-time">[${log.timestamp}]</span> ${log.text}`;
      logContainer.appendChild(div);
    });
  }
});
