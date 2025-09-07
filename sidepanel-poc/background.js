// Background Service Worker for Thread Side Panel

console.log('[Thread Background] Service worker initialized');

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[Thread Background] Message received:', request);
  
  if (request.action === 'openThreadPanel') {
    handleOpenPanel(request, sender.tab);
  }
  
  return true; // Keep message channel open for async response
});

// Handle opening the side panel
async function handleOpenPanel(request, tab) {
  console.log('[Thread Background] Opening side panel for tab:', tab.id);
  
  try {
    // Store the Thread URL and ticket info for the panel to load
    await chrome.storage.session.set({
      threadUrl: request.url,
      ticketId: request.ticketId,
      tabId: tab.id
    });
    
    // Open the side panel for this tab
    await chrome.sidePanel.open({ tabId: tab.id });
    console.log('[Thread Background] Side panel opened successfully');
    
    // Send update message to panel (if already open)
    chrome.runtime.sendMessage({
      action: 'updateThreadPanel',
      url: request.url,
      ticketId: request.ticketId
    });
    
  } catch (error) {
    console.error('[Thread Background] Failed to open side panel:', error);
  }
}

// Handle extension icon click - toggle panel
chrome.action.onClicked.addListener(async (tab) => {
  console.log('[Thread Background] Extension icon clicked');
  
  try {
    // Check if we're on an Autotask page
    if (tab.url && tab.url.includes('autotask.net')) {
      // Try to get stored Thread URL for this session
      const stored = await chrome.storage.session.get(['threadUrl']);
      
      if (stored.threadUrl) {
        // Open panel with stored URL
        await chrome.sidePanel.open({ tabId: tab.id });
      } else {
        // Open panel in waiting state
        await chrome.sidePanel.open({ tabId: tab.id });
        
        // Tell content script to look for Thread
        chrome.tabs.sendMessage(tab.id, { 
          action: 'scanForThread' 
        });
      }
    } else {
      // Not on Autotask, just open panel
      await chrome.sidePanel.open({ tabId: tab.id });
    }
  } catch (error) {
    console.error('[Thread Background] Error handling icon click:', error);
  }
});

// Optional: Set panel behavior per site
chrome.runtime.onInstalled.addListener(() => {
  console.log('[Thread Background] Extension installed/updated');
  
  // Set side panel behavior
  chrome.sidePanel.setPanelBehavior({ 
    openPanelOnActionClick: true 
  }).catch((error) => console.error(error));
  
  // Optional: Only enable on Autotask sites
  chrome.sidePanel.setOptions({
    enabled: true,
    path: 'sidepanel.html'
  });
});
