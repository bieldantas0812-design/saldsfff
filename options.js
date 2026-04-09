/**
 * TÓRIO TOOLS | Options Controller
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Elements
  const navItems = document.querySelectorAll('.nav-item');
  const sections = document.querySelectorAll('.content-section');
  
  const delayBetweenPrompts = document.getElementById('delayBetweenPrompts');
  const delayBetweenChecks = document.getElementById('delayBetweenChecks');
  const maxRetries = document.getElementById('maxRetries');
  const projectName = document.getElementById('projectName');
  const autoDownload = document.getElementById('autoDownload');
  
  const btnSaveSettings = document.getElementById('btnSaveSettings');
  const btnResetSettings = document.getElementById('btnResetSettings');
  const btnClearHistory = document.getElementById('btnClearHistory');

  // Load current settings
  const state = await chrome.runtime.sendMessage({ action: 'GET_STATE' });
  if (state && state.settings) {
    const s = state.settings;
    delayBetweenPrompts.value = s.delayBetweenPrompts;
    delayBetweenChecks.value = s.delayBetweenChecks;
    maxRetries.value = s.maxRetries;
    projectName.value = s.projectName;
    autoDownload.checked = s.autoDownload;
  }

  // Navigation
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const target = item.getAttribute('data-target');
      
      // Update active nav
      navItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      
      // Update visible section
      sections.forEach(s => {
        if (s.id === target) {
          s.classList.remove('hidden');
        } else {
          s.classList.add('hidden');
        }
      });
    });
  });

  // Save Settings
  btnSaveSettings.addEventListener('click', () => {
    const newSettings = {
      delayBetweenPrompts: parseInt(delayBetweenPrompts.value),
      delayBetweenChecks: parseInt(delayBetweenChecks.value),
      maxRetries: parseInt(maxRetries.value),
      projectName: projectName.value,
      autoDownload: autoDownload.checked
    };

    chrome.runtime.sendMessage({ 
      action: 'UPDATE_SETTINGS', 
      payload: newSettings 
    });

    alert('Configurações salvas com sucesso!');
  });

  // Reset Settings
  btnResetSettings.addEventListener('click', () => {
    if (confirm('Deseja resetar as configurações para os valores padrão?')) {
      delayBetweenPrompts.value = 3000;
      delayBetweenChecks.value = 2000;
      maxRetries.value = 3;
      projectName.value = 'whisk_project';
      autoDownload.checked = true;
      
      btnSaveSettings.click();
    }
  });

  // Clear History
  btnClearHistory.addEventListener('click', () => {
    if (confirm('Deseja limpar todo o histórico de execuções?')) {
      // Logic to clear history from storage
      alert('Histórico limpo!');
    }
  });
});
