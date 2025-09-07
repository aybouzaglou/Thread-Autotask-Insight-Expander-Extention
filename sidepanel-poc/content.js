// Content Script for Thread Side Panel
// Detects Thread iframes and enables side panel integration

console.log('[Thread Content] Script loaded on:', window.location.href);

// Track if we're in the main frame or an iframe
const isMainFrame = window.top === window.self;

// Only run detection in main frame
if (isMainFrame) {
  console.log('[Thread Content] Running in main frame');
  initThreadDetection();
} else {
  console.log('[Thread Content] Running in iframe, skipping detection');
}

function initThreadDetection() {
  // Initial scan
  scanForThreadIframes();
  
  // Watch for dynamic content
  observePageChanges();
  
  // Listen for messages from background
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'scanForThread') {
      console.log('[Thread Content] Manual scan requested');
      scanForThreadIframes();
    }
  });
}

// Scan page for Thread iframes
function scanForThreadIframes() {
  console.log('[Thread Content] Scanning for Thread iframes...');
  
  const iframes = document.querySelectorAll('iframe');
  let threadFound = false;
  
  iframes.forEach(iframe => {
    const src = iframe.getAttribute('src');
    if (src && isThreadIframe(src)) {
      console.log('[Thread Content] Found Thread iframe:', src);
      threadFound = true;
      
      // Check if button already exists
      if (!iframe.dataset.threadPanelEnabled) {
        iframe.dataset.threadPanelEnabled = 'true';
        addPanelButton(iframe, src);
        
        // Auto-open panel if this is a new Thread detection
        openThreadPanel(src);
      }
    }
  });
  
  if (!threadFound) {
    console.log('[Thread Content] No Thread iframes found');
  }
}

// Check if URL is a Thread iframe
function isThreadIframe(url) {
  try {
    const u = new URL(url, window.location.href);
    return (
      u.protocol === 'https:' &&
      u.hostname === 'inbox.getthread.com' &&
      u.pathname.startsWith('/autotask/chat')
    );
  } catch {
    return false;
  }
}

// Add "Open in Side Panel" button near Thread iframe
function addPanelButton(iframe, threadUrl) {
  console.log('[Thread Content] Adding panel button for iframe');
  
  // Create button container
  const container = document.createElement('div');
  container.style.cssText = `
    margin: 10px 0;
    text-align: right;
    padding: 0 10px;
  `;
  
  // Create button
  const button = document.createElement('button');
  button.textContent = '📱 Open Thread in Side Panel';
  button.style.cssText = `
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border: none;
    padding: 8px 16px;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  `;
  
  // Hover effect
  button.onmouseover = () => {
    button.style.transform = 'translateY(-1px)';
    button.style.boxShadow = '0 4px 8px rgba(0,0,0,0.15)';
  };
  
  button.onmouseout = () => {
    button.style.transform = 'translateY(0)';
    button.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
  };
  
  // Click handler
  button.onclick = () => {
    openThreadPanel(threadUrl);
  };
  
  container.appendChild(button);
  
  // Insert after the iframe
  iframe.parentNode.insertBefore(container, iframe.nextSibling);
}

// Open Thread in side panel
function openThreadPanel(threadUrl) {
  console.log('[Thread Content] Opening Thread in side panel:', threadUrl);
  
  // Extract ticket ID from page if possible
  const ticketId = extractTicketId();
  
  // Send message to background script
  chrome.runtime.sendMessage({
    action: 'openThreadPanel',
    url: threadUrl,
    ticketId: ticketId
  });
}

// Extract ticket ID from Autotask page
function extractTicketId() {
  // Try various methods to get ticket ID
  
  // Method 1: From URL
  const urlMatch = window.location.href.match(/ticketID=(\d+)/i);
  if (urlMatch) return urlMatch[1];
  
  // Method 2: From page title
  const titleMatch = document.title.match(/Ticket\s+#?(\d+)/i);
  if (titleMatch) return titleMatch[1];
  
  // Method 3: From ticket header element (common in Autotask)
  const ticketHeader = document.querySelector('[class*="ticket-number"], [class*="ticket-id"], h1, h2');
  if (ticketHeader) {
    const match = ticketHeader.textContent.match(/\d{5,}/);
    if (match) return match[0];
  }
  
  return null;
}

// Observe page for dynamic content changes
function observePageChanges() {
  const observer = new MutationObserver((mutations) => {
    // Check if any new iframes were added
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        for (const node of mutation.addedNodes) {
          if (node.nodeName === 'IFRAME') {
            console.log('[Thread Content] New iframe detected');
            setTimeout(scanForThreadIframes, 100);
            return;
          }
          // Also check if added node contains iframes
          if (node.querySelectorAll) {
            const iframes = node.querySelectorAll('iframe');
            if (iframes.length > 0) {
              console.log('[Thread Content] New iframes detected in added node');
              setTimeout(scanForThreadIframes, 100);
              return;
            }
          }
        }
      }
    }
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  
  console.log('[Thread Content] Page observer started');
}

// Also listen for focus events to update panel when switching tabs
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    console.log('[Thread Content] Page became visible, checking for Thread');
    scanForThreadIframes();
  }
});
