/**
 * Demo Autofill Controller - Popup Script
 * Handles UI interactions, file uploads, and communication with content script
 */

// ============================================
// STATE MANAGEMENT
// ============================================

const STATE = {
  jsonData: null,
  flattenedData: null,
  arrayMode: false,
  arrayData: null,
  status: 'idle', // idle, running, paused, completed
  currentSpeed: 'instant',
  currentTab: null,
};

const CONFIG = {
  simulateTyping: true,
  skipFilled: true,
  highlightFields: true,
  autoScroll: true,
  typingDelay: { instant: 0, medium: 50, slow: 150 },
};

// ============================================
// DOM ELEMENTS
// ============================================

const DOM = {
  uploadBtn: document.getElementById('uploadBtn'),
  jsonFileInput: document.getElementById('jsonFileInput'),
  fileInfo: document.getElementById('fileInfo'),
  startBtn: document.getElementById('startBtn'),
  pauseBtn: document.getElementById('pauseBtn'),
  resumeBtn: document.getElementById('resumeBtn'),
  resetBtn: document.getElementById('resetBtn'),
  clearBtn: document.getElementById('clearBtn'),
  statusBadge: document.getElementById('statusBadge'),
  progressText: document.getElementById('progressText'),
  progressFill: document.getElementById('progressFill'),
  messageContainer: document.getElementById('messageContainer'),
  sectionSelect: document.getElementById('sectionSelect'),
  simulateTyping: document.getElementById('simulateTyping'),
  skipFilled: document.getElementById('skipFilled'),
  highlightFields: document.getElementById('highlightFields'),
  autoScroll: document.getElementById('autoScroll'),
  speedBtns: document.querySelectorAll('.speed-btn'),
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Flatten nested JSON object, creating dot-notation keys
 * Example: {user: {name: "John", address: {city: "NYC"}}}
 * Becomes: {"user.name": "John", "user.address.city": "NYC"}
 */
function flattenJSON(obj, prefix = '') {
  const flat = {};

  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const value = obj[key];
      const fullKey = prefix ? `${prefix}.${key}` : key;

      if (value && typeof value === 'object' && !Array.isArray(value)) {
        // Recursively flatten nested objects
        Object.assign(flat, flattenJSON(value, fullKey));
      } else if (Array.isArray(value)) {
        // For arrays, create individual entries
        value.forEach((item, index) => {
          if (item && typeof item === 'object') {
            Object.assign(flat, flattenJSON(item, `${fullKey}[${index}]`));
          } else {
            flat[`${fullKey}[${index}]`] = item;
          }
        });
      } else {
        // Store primitive values
        flat[fullKey] = value;
      }
    }
  }

  return flat;
}

/**
 * Extract top-level keys from JSON (for section selection)
 */
function getTopLevelKeys(obj) {
  if (!obj || typeof obj !== 'object') return [];
  return Object.keys(obj).filter(key => {
    const value = obj[key];
    return value && typeof value === 'object' && !Array.isArray(value);
  });
}

/**
 * Show message in the popup UI
 */
function showMessage(text, type = 'info') {
  const message = document.createElement('div');
  message.className = `message ${type}`;
  message.textContent = text;
  DOM.messageContainer.innerHTML = '';
  DOM.messageContainer.appendChild(message);

  if (type !== 'error') {
    setTimeout(() => {
      message.style.opacity = '0';
      setTimeout(() => message.remove(), 300);
    }, 4000);
  }
}

/**
 * Update UI status badge
 */
function updateStatus(newStatus) {
  STATE.status = newStatus;
  DOM.statusBadge.className = `status-badge ${newStatus}`;
  DOM.statusBadge.textContent = newStatus.charAt(0).toUpperCase() + newStatus.slice(1);

  // Update button states
  const isIdle = newStatus === 'idle';
  const isRunning = newStatus === 'running';
  const isPaused = newStatus === 'paused';

  DOM.startBtn.disabled = !isIdle && !isPaused;
  DOM.pauseBtn.disabled = !isRunning;
  DOM.resumeBtn.disabled = !isPaused;
  DOM.resetBtn.disabled = isIdle;
  DOM.clearBtn.disabled = isIdle;
}

/**
 * Update progress bar and counter
 */
function updateProgress(current, total) {
  if (total === 0) {
    DOM.progressFill.style.width = '0%';
    DOM.progressText.textContent = 'No fields to fill';
    return;
  }

  const percentage = (current / total) * 100;
  DOM.progressFill.style.width = `${percentage}%`;
  DOM.progressText.textContent = `${current} / ${total} fields filled`;
}

/**
 * Get the currently active tab
 */
async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

/**
 * Send message to content script
 */
async function sendToContent(action, data = {}) {
  const tab = await getActiveTab();
  if (!tab) {
    showMessage('No active tab found', 'error');
    return null;
  }

  try {
    return await chrome.tabs.sendMessage(tab.id, { action, ...data });
  } catch (error) {
    console.error('Error sending message to content script:', error);
    showMessage('Error communicating with page', 'error');
    return null;
  }
}

// ============================================
// FILE HANDLING
// ============================================

/**
 * Handle JSON file upload
 */
async function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    // Detect array mode
    if (Array.isArray(parsed)) {
      STATE.arrayMode = true;
      STATE.arrayData = parsed;
      STATE.jsonData = null;
      STATE.flattenedData = null;
    } else {
      STATE.arrayMode = false;
      STATE.arrayData = null;
      STATE.jsonData = parsed;
      STATE.flattenedData = flattenJSON(STATE.jsonData);
    }

    // Update UI
    DOM.fileInfo.textContent = `✓ Loaded: ${file.name}`;
    DOM.fileInfo.classList.add('loaded');
    if (STATE.arrayMode) {
      showMessage(`✓ Successfully loaded array with ${STATE.arrayData.length} entries`, 'success');
    } else {
      showMessage(`✓ Successfully loaded ${Object.keys(STATE.flattenedData).length} fields`, 'success');
    }

    // Populate section selector
    populateSectionSelector();

    // Enable controls
    DOM.startBtn.disabled = false;
    DOM.resetBtn.disabled = false;
    DOM.clearBtn.disabled = false;
  } catch (error) {
    showMessage(`Error parsing JSON: ${error.message}`, 'error');
    console.error('JSON parsing error:', error);
  }
}

/**
 * Populate the section selector dropdown
 */
function populateSectionSelector() {
  DOM.sectionSelect.innerHTML = '<option value="">-- Entire Form --</option>';

  const topLevelKeys = getTopLevelKeys(STATE.jsonData);
  topLevelKeys.forEach(key => {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = key;
    DOM.sectionSelect.appendChild(option);
  });
}

// ============================================
// AUTOFILL OPERATIONS
// ============================================

/**
 * Get data to fill based on section selection
 */
function getDataToFill() {
  const section = DOM.sectionSelect.value;

  if (!section) {
    // Return all flattened data
    return STATE.flattenedData;
  }

  // Return only data from selected section (flattened)
  const sectionData = STATE.jsonData[section];
  return flattenJSON(sectionData, section);
}

/**
 * Start autofill process
 */
async function startAutofill() {
  // Allow array-mode or key/value JSON
  if (!STATE.jsonData && !STATE.arrayMode) {
    showMessage('Please load a JSON file or array first', 'error');
    return;
  }

  updateStatus('running');

  try {
    // Build payload depending on mode
    if (STATE.arrayMode) {
      const fieldCount = Array.isArray(STATE.arrayData) ? STATE.arrayData.length : 0;
      if (fieldCount === 0) {
        showMessage('Array is empty, nothing to fill', 'error');
        updateStatus('idle');
        return;
      }

      await sendToContent('start_fill', {
        arrayMode: true,
        arrayData: STATE.arrayData,
        config: {
          ...CONFIG,
          simulateTyping: CONFIG.simulateTyping,
          skipFilled: CONFIG.skipFilled,
          highlightFields: CONFIG.highlightFields,
          autoScroll: CONFIG.autoScroll,
          typingDelay: CONFIG.typingDelay[STATE.currentSpeed],
        },
        fieldCount,
      });
    } else {
      const dataToFill = getDataToFill();
      const fieldCount = Object.keys(dataToFill).length;

      if (fieldCount === 0) {
        showMessage('No fields to fill', 'error');
        updateStatus('idle');
        return;
      }

      // Send configuration to content script
      await sendToContent('start_fill', {
        data: dataToFill,
        arrayMode: false,
        arrayData: null,
        config: {
          ...CONFIG,
          simulateTyping: CONFIG.simulateTyping,
          skipFilled: CONFIG.skipFilled,
          highlightFields: CONFIG.highlightFields,
          autoScroll: CONFIG.autoScroll,
          typingDelay: CONFIG.typingDelay[STATE.currentSpeed],
        },
        fieldCount,
      });
    }
  } catch (error) {
    console.error('Error starting autofill:', error);
    showMessage('Error starting autofill. Is this page accessible?', 'error');
    updateStatus('idle');
  }
}

/**
 * Pause autofill
 */
async function pauseAutofill() {
  updateStatus('paused');
  await sendToContent('pause_fill');
  showMessage('Autofill paused', 'info');
}

/**
 * Resume autofill
 */
async function resumeAutofill() {
  updateStatus('running');
  await sendToContent('resume_fill');
}

/**
 * Reset autofill (restart from beginning)
 */
async function resetAutofill() {
  updateStatus('idle');
  await sendToContent('reset_fill');
  updateProgress(0, Object.keys(getDataToFill()).length);
  showMessage('Autofill reset', 'info');
}

/**
 * Clear all filled fields
 */
async function clearAllFields() {
  if (!confirm('Are you sure you want to clear all filled fields? This cannot be undone.')) {
    return;
  }

  updateStatus('idle');
  await sendToContent('clear_all');
  updateProgress(0, Object.keys(getDataToFill()).length);
  showMessage('All fields cleared', 'success');
}

// ============================================
// EVENT LISTENERS
// ============================================

/**
 * File upload handling
 */
DOM.uploadBtn.addEventListener('click', () => {
  DOM.jsonFileInput.click();
});

DOM.jsonFileInput.addEventListener('change', handleFileUpload);

/**
 * Speed selection
 */
DOM.speedBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    DOM.speedBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    STATE.currentSpeed = btn.dataset.speed;
  });
});

/**
 * Control buttons
 */
DOM.startBtn.addEventListener('click', startAutofill);
DOM.pauseBtn.addEventListener('click', pauseAutofill);
DOM.resumeBtn.addEventListener('click', resumeAutofill);
DOM.resetBtn.addEventListener('click', resetAutofill);
DOM.clearBtn.addEventListener('click', clearAllFields);

/**
 * Configuration checkboxes
 */
DOM.simulateTyping.addEventListener('change', (e) => {
  CONFIG.simulateTyping = e.target.checked;
});

DOM.skipFilled.addEventListener('change', (e) => {
  CONFIG.skipFilled = e.target.checked;
});

DOM.highlightFields.addEventListener('change', (e) => {
  CONFIG.highlightFields = e.target.checked;
});

DOM.autoScroll.addEventListener('change', (e) => {
  CONFIG.autoScroll = e.target.checked;
});

// ============================================
// MESSAGE HANDLING FROM CONTENT SCRIPT
// ============================================

/**
 * Listen for messages from content script
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'update_progress') {
    updateProgress(request.current, request.total);
    sendResponse({ success: true });
  } else if (request.action === 'fill_complete') {
    updateStatus('completed');
    showMessage(`✓ Completed! ${request.total} fields filled`, 'success');
    sendResponse({ success: true });
  } else if (request.action === 'fill_error') {
    updateStatus('idle');
    showMessage(`Error: ${request.error}`, 'error');
    sendResponse({ success: true });
  } else if (request.action === 'status_update') {
    updateStatus(request.status);
    sendResponse({ success: true });
  }
});

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // Set initial state
  updateStatus('idle');
  updateProgress(0, 0);

  // Initialize with any stored data
  chrome.storage.local.get(['lastJsonData'], (result) => {
    if (result.lastJsonData) {
      STATE.jsonData = result.lastJsonData;
      STATE.flattenedData = flattenJSON(STATE.jsonData);
      DOM.fileInfo.textContent = '✓ Using previous JSON data';
      DOM.fileInfo.classList.add('loaded');
      populateSectionSelector();
      DOM.startBtn.disabled = false;
      DOM.resetBtn.disabled = false;
      DOM.clearBtn.disabled = false;
    }
  });
});
