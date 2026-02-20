/**
 * Demo Autofill Controller - Content Script
 * Runs on the page and handles all form field detection and filling
 */

// ============================================
// STATE MANAGEMENT
// ============================================

const FILL_STATE = {
  isRunning: false,
  isPaused: false,
  currentIndex: 0,
  fields: [],
  data: {},
  config: {},
  pausedPromiseResolve: null,
};

// Style for highlighting fields while filling
const HIGHLIGHT_STYLE = `
  background-color: #fff59d !important;
  outline: 3px solid #ffeb3b !important;
  box-shadow: 0 0 8px rgba(255, 235, 59, 0.5) !important;
  transition: all 0.3s ease;
`;

// ============================================
// UI / Interaction Helpers
// ============================================

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function synthClick(el) {
  if (!el) return;
  ['pointerdown','mousedown','pointerup','mouseup','click'].forEach(type => {
    try {
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    } catch (e) {}
  });
}

/**
 * Find menu element after opening. Returns first matching menu or null.
 */
function findMenu(menuSelector) {
  const defaultMenu = "ul[role='listbox'], ul.MuiList-root, div[role='menu']";
  return document.querySelector(menuSelector || defaultMenu);
}

/**
 * Click a menu item by data-value or text
 */
function clickMenuItem(menu, { by = 'data-value', value }) {
  if (!menu) return false;
  const itemSelector = "li[role='option'], .MuiMenuItem-root";
  const items = Array.from(menu.querySelectorAll(itemSelector));
  const match = items.find(it => {
    if (by === 'data-value') {
      const dv = it.getAttribute('data-value');
      if (dv === value) return true;
      if (dv && dv.toLowerCase() === String(value).toLowerCase()) return true;
    }
    const txt = it.textContent && it.textContent.trim();
    if (by === 'text' && txt && (txt === value || txt.toLowerCase() === String(value).toLowerCase())) return true;
    return false;
  });

  if (!match) return false;
  synthClick(match);
  match.setAttribute && match.setAttribute('aria-selected', 'true');
  return true;
}

/**
 * Open trigger and select menu item
 */
async function openTriggerAndSelect({ triggerSelector, triggerIndex = 0, menuSelector, selectBy = 'data-value', value, timeout = 800 }) {
  const triggers = Array.from(document.querySelectorAll(triggerSelector || 'button, [role="button"], .MuiSelect-root, .select-trigger'));
  const trigger = triggers[triggerIndex];
  if (!trigger) return false;

  synthClick(trigger);
  await wait(100);

  const start = Date.now();
  let menu = null;
  while (Date.now() - start < timeout) {
    menu = findMenu(menuSelector);
    if (menu) break;
    await wait(50);
  }

  if (!menu) return false;
  const ok = clickMenuItem(menu, { by: selectBy === 'text' ? 'text' : 'data-value', value });
  return ok;
}

// ============================================
// FIELD DETECTION & MATCHING
// ============================================

/**
 * Find all potential form fields on the page
 * Searches for: text inputs, number inputs, textareas, selects, radios, checkboxes
 */
function findAllFormFields() {
  const fieldSelectors = [
    'input[type="text"]',
    'input[type="number"]',
    'input[type="email"]',
    'input[type="password"]',
    'input[type="tel"]',
    'input[type="url"]',
    'input[type="search"]',
    'input[type="date"]',
    'input[type="time"]',
    'input[type="datetime-local"]',
    'input[type="month"]',
    'input[type="week"]',
    'input[type="color"]',
    'input[type="range"]',
    'input[type="radio"]',
    'input[type="checkbox"]',
    'textarea',
    'select',
  ];

  const fields = [];
  const uniqueFields = new Set();

  fieldSelectors.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    elements.forEach(element => {
      if (isFieldVisible(element) && !uniqueFields.has(element)) {
        uniqueFields.add(element);
        fields.push(element);
      }
    });
  });
  console.log({fields});

  return fields;
}

/**
 * Check if field is visible (not hidden)
 */
function isFieldVisible(element) {
  if (element.type === 'hidden') return false;
  
  const style = window.getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }

  // Check if element has width/height
  if (element.offsetWidth === 0 && element.offsetHeight === 0) {
    return false;
  }

  return true;
}

/**
 * Get all potential identifiers for a field
 * Returns array of keys that could match to JSON data
 */
function getFieldIdentifiers(element) {
  const identifiers = [];

  // Add name attribute
  if (element.name) {
    identifiers.push(element.name);
  }

  // Add id attribute
  if (element.id) {
    identifiers.push(element.id);
  }

  // Add data-* attributes
  Array.from(element.attributes).forEach(attr => {
    if (attr.name.startsWith('data-')) {
      identifiers.push(attr.value);
    }
  });

  // For radio/checkbox, add name with value combination
  if ((element.type === 'radio' || element.type === 'checkbox') && element.value && element.name) {
    identifiers.push(`${element.name}.${element.value}`);
    identifiers.push(`${element.name}[${element.value}]`);
  }

  return identifiers.filter(id => id && id.trim());
}

/**
 * Match a field to JSON data keys
 * Returns the best matching key from data
 */
function matchFieldToData(element, dataKeys) {
  const fieldIds = getFieldIdentifiers(element);
  
  // Exact match
  for (const fieldId of fieldIds) {
    if (dataKeys.includes(fieldId)) {
      return fieldId;
    }
  }

  // Case-insensitive match
  for (const fieldId of fieldIds) {
    const lowerFieldId = fieldId.toLowerCase();
    for (const dataKey of dataKeys) {
      if (dataKey.toLowerCase() === lowerFieldId) {
        return dataKey;
      }
    }
  }

  // Partial match (field name is substring of data key)
  for (const fieldId of fieldIds) {
    const lowerFieldId = fieldId.toLowerCase();
    for (const dataKey of dataKeys) {
      if (dataKey.toLowerCase().includes(lowerFieldId)) {
        return dataKey;
      }
    }
  }

  return null;
}

/**
 * Build field map: match fields to data
 */
function buildFieldMap(fields, data) {
  const dataKeys = Object.keys(data);
  const fieldMap = [];

  fields.forEach(field => {
    const matchedKey = matchFieldToData(field, dataKeys);
    if (matchedKey) {
      fieldMap.push({
        element: field,
        key: matchedKey,
        value: data[matchedKey],
      });
    }
  });

  return fieldMap;
}

// ============================================
// FIELD MANIPULATION
// ============================================

/**
 * Scroll element into view with offset for better visibility
 */
function scrollToField(element) {
  const offsetTop = element.getBoundingClientRect().top + window.scrollY - 100;
  window.scrollTo({
    top: Math.max(0, offsetTop),
    behavior: 'smooth',
  });
}

/**
 * Apply highlight to field
 */
function highlightField(element) {
  const originalStyle = element.getAttribute('style') || '';
  element.setAttribute('style', originalStyle + '; ' + HIGHLIGHT_STYLE);
}

/**
 * Remove highlight from field
 */
function removeHighlight(element) {
  element.style.backgroundColor = '';
  element.style.outline = '';
  element.style.boxShadow = '';
}

/**
 * Dispatch all necessary events for form field changes
 * This handles React, Vue, and standard form inputs
 */
function dispatchFieldEvents(element, value) {
  // Store original values for comparison
  const originalValue = element.value;

  // Methods to trigger change detection:
  const methods = [
    // Standard DOM events
    () => {
      const event = new Event('input', { bubbles: true });
      element.dispatchEvent(event);
    },
    () => {
      const event = new Event('change', { bubbles: true });
      element.dispatchEvent(event);
    },
    () => {
      const event = new Event('blur', { bubbles: true });
      element.dispatchEvent(event);
    },
    // React-style synthetic events
    () => {
      const descriptor = Object.getOwnPropertyDescriptor(element, 'value');
      if (descriptor && descriptor.set) {
        descriptor.set.call(element, value);
      }
      const event = new Event('input', { bubbles: true });
      Object.defineProperty(event, 'target', { value: element, enumerable: true });
      element.dispatchEvent(event);
    },
    // Vue-style v-model
    () => {
      if (element.__vue__) {
        element.__vue__.value = value;
      }
    },
  ];

  // Execute all methods to ensure compatibility
  methods.forEach(method => {
    try {
      method();
    } catch (e) {
      // Silently fail for methods not applicable to this element
    }
  });
}

/**
 * Fill a text-based field (input, textarea)
 */
async function fillTextField(element, value, typingDelay) {
  element.focus();

  if (typingDelay === 0 || !value) {
    // Instant fill
    element.value = String(value);
    dispatchFieldEvents(element, value);
  } else {
    // Simulate typing
    const stringValue = String(value);
    element.value = '';

    for (let i = 0; i < stringValue.length; i++) {
      element.value += stringValue[i];
      
      const event = new Event('input', { bubbles: true });
      element.dispatchEvent(event);
      
      await new Promise(resolve => setTimeout(resolve, typingDelay));
    }

    dispatchFieldEvents(element, value);
  }

  element.blur();
}

/**
 * Fill a select (dropdown) field
 */
function fillSelect(element, value) {
  element.focus();
  
  const stringValue = String(value);
  
  // Try exact match first
  for (const option of element.options) {
    if (option.value === stringValue || option.textContent.trim() === stringValue) {
      element.value = option.value;
      dispatchFieldEvents(element, option.value);
      element.blur();
      return;
    }
  }

  // Try case-insensitive match
  const lowerValue = stringValue.toLowerCase();
  for (const option of element.options) {
    if (option.value.toLowerCase() === lowerValue || 
        option.textContent.trim().toLowerCase() === lowerValue) {
      element.value = option.value;
      dispatchFieldEvents(element, option.value);
      element.blur();
      return;
    }
  }

  // Fallback: just try to set the value
  element.value = stringValue;
  dispatchFieldEvents(element, stringValue);
  element.blur();
}

/**
 * Fill a radio button group
 */
function fillRadio(fieldMap, key, value) {
  const stringValue = String(value);
  const radioGroup = fieldMap
    .filter(f => f.element.name === key && f.element.type === 'radio')
    .map(f => f.element);

  for (const radio of radioGroup) {
    if (radio.value === stringValue) {
      radio.checked = true;
      dispatchFieldEvents(radio, true);
      return;
    }
  }

  // Try case-insensitive
  const lowerValue = stringValue.toLowerCase();
  for (const radio of radioGroup) {
    if (radio.value.toLowerCase() === lowerValue) {
      radio.checked = true;
      dispatchFieldEvents(radio, true);
      return;
    }
  }
}

/**
 * Fill a checkbox
 */
function fillCheckbox(element, value) {
  const boolValue = String(value).toLowerCase() === 'true' || value === true || value === 1;
  element.checked = boolValue;
  dispatchFieldEvents(element, boolValue);
}

/**
 * Main function to fill a field with value
 */
async function fillField(fieldInfo, typingDelay = 0, config = {}) {
  const { element, key, value } = fieldInfo;

  if (!element) return false;

  try {
    // Skip already filled fields if configured
    if (config.skipFilled && element.value && element.type !== 'radio' && element.type !== 'checkbox') {
      return false;
    }

    // Highlight if configured
    if (config.highlightFields) {
      highlightField(element);
    }

    // Auto-scroll if configured
    if (config.autoScroll) {
      scrollToField(element);
      // Wait for scroll to complete
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    // If value is an action object, handle UI actions (e.g., select_from_menu)
    if (value && typeof value === 'object' && value.action === 'select_from_menu') {
      const triggerSelector = value.triggerSelector || null;
      const triggerIndex = value.triggerIndex || 0;
      const menuSelector = value.menuSelector || null;
      const selectBy = value.selectBy || 'data-value';
      const selectValue = value.value;

      // If element is itself the trigger, use it
      if (element && (element.matches && element.matches(triggerSelector))) {
        const ok = await openTriggerAndSelect({ triggerSelector, triggerIndex, menuSelector, selectBy, value: selectValue });
        return ok;
      }

      // Try using provided trigger selector
      if (triggerSelector) {
        const ok = await openTriggerAndSelect({ triggerSelector, triggerIndex, menuSelector, selectBy, value: selectValue });
        return ok;
      }

      // Fallback: try to find a nearby trigger from element's ancestors
      try {
        const nearby = element && element.closest && (element.closest('label, .MuiSelect-root, [role="button"]') || element.parentElement);
        if (nearby) {
          const trigger = nearby.querySelector(triggerSelector || 'button, [role="button"], .MuiSelect-root, .select-trigger') || nearby;
          if (trigger) {
            const ok = await openTriggerAndSelect({ triggerSelector: null, triggerIndex: 0, menuSelector, selectBy, value: selectValue });
            return ok;
          }
        }
      } catch (e) {}

      // Unable to perform ui action
      return false;
    }

    // Fill based on field type
    if (element.tagName === 'SELECT') {
      fillSelect(element, value);
    } else if (element.type === 'checkbox') {
      fillCheckbox(element, value);
    } else if (element.type === 'radio') {
      // Try to select this radio if its value matches the provided value
      const stringValue = String(value);
      try {
        if (element.value === stringValue) {
          element.checked = true;
          dispatchFieldEvents(element, true);
          return true;
        }

        // Case-insensitive match
        if (element.value.toLowerCase() === stringValue.toLowerCase()) {
          element.checked = true;
          dispatchFieldEvents(element, true);
          return true;
        }
      } catch (e) {
        // ignore
      }

      return false;
    } else if (element.tagName === 'TEXTAREA' || element.type === 'text' || !element.type) {
      await fillTextField(element, value, typingDelay);
    } else if (element.type === 'number' || element.type === 'range') {
      element.value = value;
      dispatchFieldEvents(element, value);
    } else if (element.type === 'date' || element.type === 'time' || element.type === 'datetime-local') {
      element.value = value;
      dispatchFieldEvents(element, value);
    } else {
      // Fallback for other input types
      element.value = value;
      dispatchFieldEvents(element, value);
    }

    // Remove highlight after a short delay
    if (config.highlightFields) {
      await new Promise(resolve => setTimeout(resolve, 100));
      removeHighlight(element);
    }

    return true;
  } catch (error) {
    console.error(`Error filling field ${key}:`, error);
    return false;
  }
}

// ============================================
// AUTOFILL ORCHESTRATION
// ============================================

/**
 * Main autofill loop
 */
async function runAutofill() {
  while (FILL_STATE.isRunning && FILL_STATE.currentIndex < FILL_STATE.fields.length) {
    // Check if paused
    if (FILL_STATE.isPaused) {
      await new Promise(resolve => {
        FILL_STATE.pausedPromiseResolve = resolve;
      });
      continue;
    }

    const fieldInfo = FILL_STATE.fields[FILL_STATE.currentIndex];

    // Fill the field
    await fillField(
      fieldInfo,
      FILL_STATE.config.typingDelay,
      FILL_STATE.config
    );

    FILL_STATE.currentIndex++;

    // Update progress
    sendProgressUpdate();

    // Small delay between fields for stability
    await new Promise(resolve => setTimeout(resolve, 50));
  }

  // Autofill complete
  if (FILL_STATE.isRunning) {
    FILL_STATE.isRunning = false;
    chrome.runtime.sendMessage({
      action: 'fill_complete',
      total: FILL_STATE.fields.length,
    });
  }
}

/**
 * Send progress update to popup
 */
function sendProgressUpdate() {
  chrome.runtime.sendMessage({
    action: 'update_progress',
    current: FILL_STATE.currentIndex,
    total: FILL_STATE.fields.length,
  });
}

// ============================================
// MESSAGE HANDLING FROM POPUP
// ============================================

/**
 * Listen for messages from popup script
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'start_fill') {
    // handleStartFill may be async
    handleStartFill(request, sendResponse);
  } else if (request.action === 'pause_fill') {
    handlePauseFill(sendResponse);
  } else if (request.action === 'resume_fill') {
    handleResumeFill(sendResponse);
  } else if (request.action === 'reset_fill') {
    handleResetFill(sendResponse);
  } else if (request.action === 'clear_all') {
    handleClearAll(sendResponse);
  }
  
  return true; // Keep channel open for async response
});

/**
 * Handle start fill command
 */
async function handleStartFill(request, sendResponse) {
    console.log({request});
  try {
    // If sequenceActions provided, execute them before other fills
    if (Array.isArray(request.sequenceActions) && request.sequenceActions.length > 0) {
      for (const step of request.sequenceActions) {
        if (!step || !step.action) continue;
        if (step.action === 'click' && step.selector) {
          const elems = Array.from(document.querySelectorAll(step.selector));
          const el = elems[step.index || 0];
          if (el) synthClick(el);
        } else if (step.action === 'wait') {
          await wait(step.ms || 200);
        } else if (step.action === 'click_menu_item') {
          // either menuSelector provided, or try to find menu after a prior trigger
          const menu = findMenu(step.menuSelector);
          if (!clickMenuItem(menu, { by: step.by || 'data-value', value: step.value })) {
            // fallback: try opening closest trigger then selecting
            if (step.triggerSelector) {
              await openTriggerAndSelect({ triggerSelector: step.triggerSelector, triggerIndex: step.index || 0, menuSelector: step.menuSelector, selectBy: step.by || 'data-value', value: step.value });
            }
          }
        }
        // small pause between steps
        await wait(80);
      }
    }
    // Support both key/value data and array-mode sequential filling
    FILL_STATE.data = request.data || {};
    FILL_STATE.config = request.config || {};

    // Find all form fields in DOM order
    const allFields = findAllFormFields();

    if (allFields.length === 0) {
      chrome.runtime.sendMessage({
        action: 'fill_error',
        error: 'No form fields found on this page',
      });
      sendResponse({ success: false });
      return;
    }

    // If arrayMode is requested, map array entries sequentially to allFields
    if (request.arrayMode && Array.isArray(request.arrayData)) {
      const arrayData = request.arrayData;
      const skipToken = request.skipToken || '[PASS]';

      const seqFields = [];

      for (let i = 0; i < allFields.length; i++) {
        const el = allFields[i];
        const rawVal = arrayData[i];

        // If undefined or equals skip token, skip this field
        if (rawVal === undefined || rawVal === null) continue;
        if (typeof rawVal === 'string' && rawVal === skipToken) continue;

        seqFields.push({ element: el, key: null, value: rawVal });
      }

      if (seqFields.length === 0) {
        chrome.runtime.sendMessage({ action: 'fill_error', error: 'Array mode provided but no values mapped to fields.' });
        sendResponse({ success: false });
        return;
      }

      // Initialize fill state for array mode
      FILL_STATE.fields = seqFields;
      FILL_STATE.currentIndex = 0;
      FILL_STATE.isRunning = true;
      FILL_STATE.isPaused = false;

      // Start autofill loop
      runAutofill();

      sendResponse({ success: true, fieldsFound: seqFields.length });
      return;
    }

    // If data contains action-objects (select_from_menu), we handle them during fill

    // Default: key/value mapping
    const fieldMap = buildFieldMap(allFields, FILL_STATE.data);

    if (fieldMap.length === 0) {
      chrome.runtime.sendMessage({
        action: 'fill_error',
        error: 'No fields matched JSON keys. Check field names match.',
      });
      sendResponse({ success: false });
      return;
    }

    // Initialize fill state
    FILL_STATE.fields = fieldMap;
    FILL_STATE.currentIndex = 0;
    FILL_STATE.isRunning = true;
    FILL_STATE.isPaused = false;

    // Start autofill loop
    runAutofill();

    sendResponse({ success: true, fieldsFound: fieldMap.length });
  } catch (error) {
    console.error('Error starting fill:', error);
    chrome.runtime.sendMessage({
      action: 'fill_error',
      error: error.message,
    });
    sendResponse({ success: false, error: error.message });
  }
}

/**
 * Handle pause fill command
 */
function handlePauseFill(sendResponse) {
  FILL_STATE.isPaused = true;
  chrome.runtime.sendMessage({ action: 'status_update', status: 'paused' });
  sendResponse({ success: true });
}

/**
 * Handle resume fill command
 */
function handleResumeFill(sendResponse) {
  FILL_STATE.isPaused = false;
  if (FILL_STATE.pausedPromiseResolve) {
    FILL_STATE.pausedPromiseResolve();
    FILL_STATE.pausedPromiseResolve = null;
  }
  chrome.runtime.sendMessage({ action: 'status_update', status: 'running' });
  sendResponse({ success: true });
}

/**
 * Handle reset fill command
 */
function handleResetFill(sendResponse) {
  FILL_STATE.isRunning = false;
  FILL_STATE.isPaused = false;
  FILL_STATE.currentIndex = 0;
  FILL_STATE.fields = [];
  sendResponse({ success: true });
}

/**
 * Handle clear all fields command
 */
function handleClearAll(sendResponse) {
  const allFields = findAllFormFields();
  
  allFields.forEach(field => {
    if (field.type === 'checkbox' || field.type === 'radio') {
      field.checked = false;
    } else {
      field.value = '';
    }
    dispatchFieldEvents(field, field.value);
  });

  sendResponse({ success: true });
}

// ============================================
// INITIALIZATION
// ============================================

console.log('Demo Autofill Controller - Content script loaded');
