// Side Panel Logic for Thread Insights

let currentThreadUrl = null;
let currentTicketId = null;

// Initialize panel
async function initPanel() {
  console.log('[Thread Panel] Initializing...');
  
  // Load any stored Thread URL
  const stored = await chrome.storage.session.get(['threadUrl', 'ticketId']);
  if (stored.threadUrl) {
    loadThread(stored.threadUrl, stored.ticketId);
  }
  
  // Listen for updates from content script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('[Thread Panel] Received message:', message);
    
    if (message.action === 'updateThreadPanel') {
      loadThread(message.url, message.ticketId);
    }
  });
  
  // Setup control buttons
  document.getElementById('refresh-btn').addEventListener('click', refreshThread);
  document.getElementById('open-external').addEventListener('click', openInNewTab);
}

// Load Thread URL into iframe
function loadThread(url, ticketId) {
  console.log('[Thread Panel] Loading Thread:', url, 'Ticket:', ticketId);
  
  if (!url || !isValidThreadURL(url)) {
    console.error('[Thread Panel] Invalid Thread URL:', url);
    showStatus('Invalid Thread URL', 'error');
    return;
  }
  
  currentThreadUrl = url;
  currentTicketId = ticketId;
  
  // Update UI
  const iframe = document.getElementById('thread-frame');
  const loading = document.getElementById('loading');
  const emptyState = document.getElementById('empty-state');
  const ticketInfo = document.getElementById('ticket-info');
  
  // Show loading
  emptyState.style.display = 'none';
  loading.style.display = 'block';
  iframe.classList.remove('loaded');
  
  // Update ticket info
  if (ticketId) {
    ticketInfo.textContent = `Ticket #${ticketId}`;
  }
  
  // Set iframe source
  iframe.src = url;
  
  // Handle load complete
  iframe.onload = () => {
    console.log('[Thread Panel] Thread loaded successfully');
    loading.style.display = 'none';
    iframe.classList.add('loaded');
    hideStatus();
  };
  
  // Handle load error
  iframe.onerror = (error) => {
    console.error('[Thread Panel] Failed to load Thread:', error);
    loading.style.display = 'none';
    showStatus('Failed to load Thread. The session may have expired.', 'error');
  };
}

// Validate Thread URL (same as main extension)
function isValidThreadURL(url) {
  try {
    const u = new URL(url);
    return (
      u.protocol === 'https:' &&
      u.hostname === 'inbox.getthread.com' &&
      u.pathname.startsWith('/autotask/chat')
    );
  } catch {
    return false;
  }
}

// Refresh current Thread
function refreshThread() {
  if (currentThreadUrl) {
    console.log('[Thread Panel] Refreshing Thread...');
    const iframe = document.getElementById('thread-frame');
    iframe.src = currentThreadUrl;
  }
}

// Open Thread in new tab
function openInNewTab() {
  if (currentThreadUrl) {
    console.log('[Thread Panel] Opening in new tab:', currentThreadUrl);
    chrome.tabs.create({ url: currentThreadUrl });
  }
}

// Show status message
function showStatus(message, type = 'info') {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = 'active';
  
  if (type === 'error') {
    status.style.background = '#f8d7da';
    status.style.color = '#721c24';
    status.style.borderColor = '#f5c6cb';
  } else {
    status.style.background = '#fff3cd';
    status.style.color = '#856404';
    status.style.borderColor = '#ffeaa7';
  }
}

// Hide status message
function hideStatus() {
  const status = document.getElementById('status');
  status.classList.remove('active');
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPanel);
} else {
  initPanel();
}
