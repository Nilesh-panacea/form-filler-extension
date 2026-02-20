/**
 * Demo Autofill Controller - Service Worker
 * Background service worker for Manifest V3
 * Handles extension installation and lifecycle
 */

/**
 * Extension installation handler
 */
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Demo Autofill Controller installed successfully');
    
    // Optional: Open welcome page or perform initialization
    // chrome.tabs.create({ url: 'welcome.html' });
  } else if (details.reason === 'update') {
    console.log('Demo Autofill Controller updated');
  }
});

/**
 * Listen for messages from popup and content script
 * This allows relay of messages if needed
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Log important events
  if (request.action === 'fill_complete' || request.action === 'fill_error') {
    console.log(`[${request.action}]`, request);
  }
  
  // Service worker can optionally handle or relay messages
  sendResponse({ received: true });
  return true;
});

/**
 * Initialize extension on startup
 */
chrome.runtime.onStartup.addListener(() => {
  console.log('Demo Autofill Controller started');
});

console.log('Demo Autofill Controller - Service Worker loaded');
