# 🧑‍💻 Developer Guide - Demo Autofill Controller

This guide explains the extension architecture for developers who want to customize, debug, or extend the extension.

## 📐 Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Chrome Extension                      │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  manifest.json (Configuration)                          │
│  └─ Defines permissions, scripts, manifest V3 settings │
│                                                          │
│  ┌─────────────────────────────────────────────────┐   │
│  │          SERVICE WORKER (Background)            │   │
│  │          service-worker.js                      │   │
│  │  ├─ Extension lifecycle                         │   │
│  │  ├─ Install/Update handlers                     │   │
│  │  └─ Message relay (minimal)                     │   │
│  └─────────────────────────────────────────────────┘   │
│                          ▲                              │
│                 chrome.runtime.sendMessage              │
│                          │                              │
│          ┌───────────────┼───────────────┐              │
│          │               │               │              │
│  ┌───────▼──────┐ ┌────▼──────────┐ ┌──▼─────────┐    │
│  │   POPUP      │ │   CONTENT     │ │  PAGE      │    │
│  │popup.html    │ │ SCRIPT        │ │  (Form)    │    │
│  │popup.js      │ │ content.js    │ │            │    │
│  │              │ │               │ │  ← Form fields   │
│  │ • File input │ │ • Field found │ │            │    │
│  │ • Controls   │ │ • Field match │ │            │    │
│  │ • Progress   │ │ • Field fill  │ │            │    │
│  │ • Status     │ │ • Events      │ │            │    │
│  └──────────────┘ └───────────────┘ └────────────┘    │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

## 🗂️ File Descriptions

### manifest.json (Configuration)
```json
{
  "manifest_version": 3,          // Required for Chrome
  "name": "Demo Autofill Controller",
  "permissions": ["activeTab", "scripting", "tabs"],
  "host_permissions": ["<all_urls>"],  // Any website
  "background": {
    "service_worker": "service-worker.js"  // MV3 background
  },
  "action": {
    "default_popup": "popup.html"  // UI when clicked
  },
  "content_scripts": [{
    "matches": ["<all_urls>"],
    "js": ["content.js"]           // Injected into pages
  }]
}
```

### service-worker.js (Background Service Worker)
**Purpose**: Lifecycle management (optional, minimal use)

```javascript
chrome.runtime.onInstalled.addListener(...) // Install handler
chrome.runtime.onMessage.addListener(...)    // Message relay
```

**Key Points**:
- Service workers are stateless
- Unload when not in use (after ~5 min inactivity)
- Use for lightweight operations only
- Store persistent data in `chrome.storage`

### popup.html (User Interface)
**Purpose**: UI that appears when extension is clicked

**Key Sections**:
```html
<!-- Status badge -->
<div id="statusBadge">Idle</div>

<!-- Progress indicator -->
<div id="progressFill"></div>

<!-- File upload -->
<input type="file" id="jsonFileInput">

<!-- Speed control -->
<button data-speed="instant">Instant</button>

<!-- Action buttons -->
<button id="startBtn">Start</button>
<button id="pauseBtn">Pause</button>

<!-- Options checkboxes -->
<input type="checkbox" id="simulateTyping">
```

### popup.js (Popup Logic)
**Purpose**: Handle UI interactions and coordinate autofill

**Key Functions**:
```javascript
handleFileUpload()        // Parse uploaded JSON
flattenJSON()            // Convert nested JSON to flat keys
showMessage()            // Display feedback
updateStatus()           // Update status badge
updateProgress()         // Update progress bar
startAutofill()          // Initiate filling via message
pauseAutofill()          // Pause filling
chrome.runtime.onMessage // Receive updates from content script
```

**State Management**:
```javascript
STATE = {
  jsonData: null,           // Original JSON
  flattenedData: null,      // Flattened version
  status: 'idle',           // Current status
  currentSpeed: 'instant'   // Selected speed
}

CONFIG = {
  simulateTyping: true,
  skipFilled: true,
  highlightFields: true,
  autoScroll: true,
  typingDelay: { instant: 0, medium: 50, slow: 150 }
}
```

**Message Flow**:
```
User clicks "Start"
  ↓
startAutofill()
  ↓
getDataToFill()
  ↓
sendToContent('start_fill', { data, config })
  ↓
content.js receives & processes
```

### content.js (Form Manipulation)
**Purpose**: Find, match, and fill form fields

**Key Functions**:

#### Field Detection
```javascript
findAllFormFields()        // Query all form elements
getFieldIdentifiers()      // Extract name, id, data-*
matchFieldToData()         // Match field to JSON key
buildFieldMap()            // Create field→data map
```

#### Field Filling
```javascript
fillTextField()           // Fill text/textarea with typing
fillSelect()              // Fill dropdown
fillRadio()               // Fill radio button
fillCheckbox()            // Fill checkbox
dispatchFieldEvents()     // Trigger React/Vue reactivity
```

#### Scrolling & Highlighting
```javascript
scrollToField()           // Auto-scroll to field
highlightField()          // Apply yellow highlight
removeHighlight()         // Remove highlight
```

#### Orchestration
```javascript
runAutofill()             // Main loop
fillField()               // Fill one field
sendProgressUpdate()      // Send progress to popup
```

**State Management**:
```javascript
FILL_STATE = {
  isRunning: false,
  isPaused: false,
  currentIndex: 0,
  fields: [],              // Matched field map
  data: {},                // Flattened JSON
  config: {}               // Config from popup
}
```

## 🔄 Message Passing Flow

### Message Format
```javascript
{
  action: "start_fill",    // What to do
  data: { ... },           // Additional data
  config: { ... }          // Options
}
```

### Popup → Content Messages
```javascript
// Start filling
{ action: 'start_fill', data: {...}, config: {...} }

// Pause filling
{ action: 'pause_fill' }

// Resume from pause
{ action: 'resume_fill' }

// Reset to beginning
{ action: 'reset_fill' }

// Clear all fields
{ action: 'clear_all' }
```

### Content → Popup Messages
```javascript
// Update progress
{ action: 'update_progress', current: 23, total: 150 }

// Filling complete
{ action: 'fill_complete', total: 150 }

// Error occurred
{ action: 'fill_error', error: "message" }

// Status changed
{ action: 'status_update', status: 'running' }
```

## 🔀 Field Matching Algorithm

```
For each form field:
  1. Get identifiers:
     - name attribute
     - id attribute
     - data-* attributes
  
  2. Try to match to JSON key:
     PASS 1: Exact match (case-sensitive)
       field.name == data.key → MATCH
     
     PASS 2: Case-insensitive
       field.name.toLowerCase() == data.key.toLowerCase() → MATCH
     
     PASS 3: Partial match
       data.key.toLowerCase().includes(field.name.toLowerCase()) → MATCH
     
     NO MATCH → Skip field

  3. Build fieldMap:
     [{
       element: <DOM element>,
       key: "json.key",
       value: "actual data"
     }, ...]
```

## ⚙️ Filling Algorithm

```
For each matched field:
  1. Check visibility (skip hidden fields)
  
  2. Optional: Skip if already filled
  
  3. Optional: Highlight field (yellow)
  
  4. Optional: Auto-scroll to field
  
  5. Focus field
  
  6. Fill based on type:
     - Text input → fillTextField() (with typing)
     - Select → fillSelect()
     - Checkbox → fillCheckbox()
     - Radio → fillRadio()
     - etc.
  
  7. Dispatch events:
     - input event
     - change event
     - blur event
     (Ensures React/Vue reactivity)
  
  8. Blur field
  
  9. Optional: Remove highlight
  
  10. Optional: Wait for typing delay
  
  11. Report progress
```

## 🎯 Event Dispatch (React/Vue Compatibility)

```javascript
// Method 1: Native events
element.dispatchEvent(new Event('input', { bubbles: true }))
element.dispatchEvent(new Event('change', { bubbles: true }))
element.dispatchEvent(new Event('blur', { bubbles: true }))

// Method 2: Property descriptor (React)
const descriptor = Object.getOwnPropertyDescriptor(element, 'value')
descriptor.set.call(element, value)

// Method 3: Vue v-model
if (element.__vue__) {
  element.__vue__.value = value
}
```

## 🐛 Debugging Guide

### Enable Console Logging
Edit `content.js` line ~500:
```javascript
console.log(`Filling field: ${key} with ${value}`)
```

### Inspect Message Passing
1. Open Chrome DevTools (F12)
2. Go to "Network" tab → "Fetch/XHR" filter (doesn't show messages)
3. Alternative: Add to code:
```javascript
chrome.runtime.onMessage.addListener((msg) => {
  console.log('Received:', msg)
})
```

### Check Field Detection
In page console, run:
```javascript
// See all form fields found
console.log(document.querySelectorAll('input, select, textarea'))

// Check specific field
document.querySelector('input[name="firstName"]')
```

### Test Field Filling
```javascript
// Manually fill a field
const input = document.querySelector('input[name="firstName"]')
input.value = "Test Value"
input.dispatchEvent(new Event('input', { bubbles: true }))
input.dispatchEvent(new Event('change', { bubbles: true }))
```

## 🔧 Common Customizations

### Change Typing Speed
Edit `popup.js` line ~450:
```javascript
typingDelay: { 
  instant: 0, 
  medium: 100,      // Change from 50
  slow: 300         // Change from 150
}
```

### Change Highlight Color
Edit `content.js` line ~25:
```javascript
const HIGHLIGHT_STYLE = `
  background-color: #FF0000 !important;  // Red instead of yellow
  outline: 3px solid #FF0000 !important;
  ...
`
```

### Change UI Colors
Edit `popup.html` CSS section:
```css
body {
  background: linear-gradient(135deg, #FF0000, #FF00FF);  /* New colors */
}
```

### Add Custom Field Matching
Edit `content.js` `getFieldIdentifiers()`:
```javascript
// Add custom selector
if (element.getAttribute('data-custom')) {
  identifiers.push(element.getAttribute('data-custom'))
}
```

### Skip Field Type
Edit `content.js` `fillField()`:
```javascript
if (element.type === 'password') {
  return false  // Skip password fields
}
```

## 📊 Performance Optimization

### For Large Forms (500+ fields)

**1. Increase Batch Processing**
Edit `content.js` line ~450:
```javascript
// Wait longer between fields
await new Promise(resolve => setTimeout(resolve, 100))  // From 50
```

**2. Sample Field Filling**
Only fill every Nth field:
```javascript
if (FILL_STATE.currentIndex % 2 !== 0) continue  // Every 2nd field
```

**3. Disable Highlighting**
Uncheck "Highlight while filling" in UI

**4. Use Instant Speed**
Skip typing animation for large forms

## 🧪 Testing Checklist

```javascript
// 1. Test field detection
console.assert(allFields.length > 0, 'No fields found')

// 2. Test field matching
console.assert(fieldMap.length > 0, 'No fields matched')

// 3. Test flat JSON
console.assert(flattenedData.length > 0, 'JSON not flattened')

// 4. Test event dispatch
console.assert(element.value === expectedValue, 'Value not set')

// 5. Test pause/resume
// Start → Pause after 5 fields → Resume → Verify continues

// 6. Test different speeds
// Test instant, medium, slow speed options

// 7. Test all field types
// Input, textarea, select, radio, checkbox, number, date
```

## 🚀 Advanced Extensions

### Add Database Integration
```javascript
// Save/load form data from storage
chrome.storage.local.get(['previousJSON'], (result) => {
  // Use previous data
})
```

### Add Form Recording
```javascript
// Record form structure automatically
const formData = {}
document.querySelectorAll('input').forEach(input => {
  formData[input.name] = input.placeholder || input.id
})
```

### Add Validation
```javascript
function validateField(element, value) {
  if (element.type === 'email') {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  }
  return true
}
```

### Add Conditional Logic
```javascript
// Fill different data based on conditions
if (formType === 'personal') {
  data = personalJSON
} else if (formType === 'business') {
  data = businessJSON
}
```

## 📚 Chrome Extension Resources

- [Manifest V3 Documentation](https://developer.chrome.com/docs/extensions/mv3/)
- [Message Passing](https://developer.chrome.com/docs/extensions/mv3/messaging/)
- [Content Scripts](https://developer.chrome.com/docs/extensions/mv3/content_scripts/)
- [Service Workers](https://developer.chrome.com/docs/extensions/mv3/service_workers/)

## ⚖️ Security Considerations

1. **Never store sensitive data** in popup/content scripts
2. **Always validate** JSON input
3. **Never auto-submit** forms (safety)
4. **Only fill visible fields** (user intent)
5. **Dispatch proper events** to avoid bypassing validation
6. **Handle errors gracefully** to avoid crashes

---

**Happy Coding!** 🚀

For questions or improvements, inspect the source code and add your own comments.
