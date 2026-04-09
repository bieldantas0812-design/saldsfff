/**
 * TÓRIO TOOLS | Utils
 * Shared helper functions for the extension
 */

const Utils = {
  /**
   * Delay execution for a specified time
   * @param {number} ms - Milliseconds to wait
   */
  delay: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

  /**
   * Log a message with a specific style
   * @param {string} message - The message to log
   * @param {string} type - 'info', 'success', 'error', 'warning'
   */
  log: (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const styles = {
      info: 'color: #8E9299',
      success: 'color: #4CAF50; font-weight: bold',
      error: 'color: #FF5252; font-weight: bold',
      warning: 'color: #FFD740; font-weight: bold',
      action: 'color: #F27D26; font-weight: bold'
    };
    console.log(`%c[TÓRIO TOOLS] [${timestamp}] ${message}`, styles[type] || styles.info);
  },

  /**
   * Save data to chrome.storage.local
   * @param {Object} data - Key-value pairs to save
   */
  saveStorage: (data) => {
    return new Promise((resolve) => {
      chrome.storage.local.set(data, () => {
        resolve();
      });
    });
  },

  /**
   * Get data from chrome.storage.local
   * @param {string|Array} keys - Key or keys to retrieve
   */
  getStorage: (keys) => {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, (result) => {
        resolve(result);
      });
    });
  },

  /**
   * Format a filename for download
   * @param {string} projectName - Name of the project
   * @param {number} promptIndex - Index of the prompt in the queue
   * @param {number} imgIndex - Index of the image for that prompt
   * @param {string} extension - File extension (e.g., 'png')
   */
  formatFilename: (projectName, promptIndex, imgIndex, extension = 'png') => {
    const pIndex = String(promptIndex + 1).padStart(3, '0');
    const iIndex = String(imgIndex + 1).padStart(2, '0');
    const sanitizedProject = projectName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    return `${sanitizedProject}_prompt${pIndex}_img${iIndex}.${extension}`;
  }
};

// Export for different environments
if (typeof module !== 'undefined') {
  module.exports = Utils;
}
