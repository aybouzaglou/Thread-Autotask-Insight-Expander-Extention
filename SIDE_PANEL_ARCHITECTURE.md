# Thread Expander - Side Panel Architecture Plan

## 🎯 Vision: Thread as a Side Panel

Instead of expanding Thread in an overlay, we'll move it to Chrome's native side panel - giving it a permanent, non-intrusive home alongside the Autotask interface.

## ✅ Why This is a GREAT Idea

1. **Better UX**: Users can see Autotask AND Thread simultaneously
2. **Native Feel**: Uses Chrome's built-in UI, feels professional
3. **Persistent**: Panel stays open across page navigations
4. **No Z-Index Issues**: No more overlay conflicts
5. **Resizable**: Users can adjust panel width
6. **Multi-Monitor Friendly**: Can drag to separate window

## 🔧 Technical Requirements

### Chrome Side Panel API (Chrome 114+)
```javascript
// manifest.json additions needed
{
  "permissions": ["sidePanel"],
  "side_panel": {
    "default_path": "sidepanel.html"
  }
}
```

### Key Capabilities
- ✅ Can be opened programmatically from content scripts
- ✅ Can communicate with content scripts via messaging
- ✅ Can load external URLs in iframes
- ✅ Persists across navigations
- ✅ Can be site-specific or global

## 🏗️ Proposed Architecture

### Version 1: Direct Thread Iframe (Simplest)
```
┌──────────────────────────────────────┐
│  Autotask Page                       │
│  ┌─────────────┐   Chrome Side Panel │
│  │Thread iframe│ ──trigger──> ┌──────┤
│  │(mini)       │              │Thread│
│  └─────────────┘              │iframe│
│                               │(full)│
│                               └──────┤
└──────────────────────────────────────┘
```

### Version 2: Smart Proxy (Better)
```
┌──────────────────────────────────────┐
│  Autotask Page                       │
│  ┌─────────────┐              ┌──────┤
│  │Thread iframe│ <--sync-->   │Smart │
│  │(hidden)     │   messages   │Panel │
│  └─────────────┘              │      │
│                               └──────┤
└──────────────────────────────────────┘
```

## 📝 Implementation Plan

### Phase 1: Basic Side Panel (Vanilla JS)
Still works with vanilla! Here's the structure:

```
thread-expander/
├── manifest.json         # Updated with sidePanel permission
├── content.js           # Detects Thread, adds "Open in Panel" button
├── sidepanel.html       # Side panel page
├── sidepanel.js         # Side panel logic
├── sidepanel.css        # Side panel styles
└── background.js        # Handles panel opening (new)
```

**manifest.json changes:**
```json
{
  "manifest_version": 3,
  "permissions": ["sidePanel", "storage"],
  "side_panel": {
    "default_path": "sidepanel.html"
  },
  "background": {
    "service_worker": "background.js"
  },
  "action": {
    "default_title": "Open Thread Panel"
  }
}
```

**content.js changes:**
```javascript
// Instead of overlay, send message to open panel
function openThreadInPanel(threadUrl) {
  chrome.runtime.sendMessage({
    action: 'openThreadPanel',
    url: threadUrl,
    ticketId: extractTicketId()
  });
}
```

**background.js (new):**
```javascript
chrome.runtime.onMessage.addListener((request, sender) => {
  if (request.action === 'openThreadPanel') {
    // Store the URL for the panel to load
    chrome.storage.session.set({ 
      threadUrl: request.url,
      ticketId: request.ticketId 
    });
    
    // Open the side panel
    chrome.sidePanel.open({ tabId: sender.tab.id });
  }
});
```

**sidepanel.html:**
```html
<!DOCTYPE html>
<html>
<head>
  <title>Thread Insights</title>
  <link rel="stylesheet" href="sidepanel.css">
</head>
<body>
  <div id="panel-header">
    <h3>Thread Insights</h3>
    <span id="ticket-id"></span>
  </div>
  <iframe id="thread-frame" sandbox="allow-same-origin allow-scripts allow-forms"></iframe>
  <script src="sidepanel.js"></script>
</body>
</html>
```

### Phase 2: Enhanced Features
Once basic panel works, add:
- Tab sync (panel updates when switching Autotask tabs)
- Settings (panel width preference)
- Quick actions toolbar
- Multiple Thread conversations support

## 🎨 Framework Recommendation for Side Panel

Given this new architecture, here's my updated framework recommendation:

### 🏆 **Plasmo** - Now Makes Sense!
With side panel + content script coordination, Plasmo becomes valuable:

```typescript
// src/contents/thread-detector.ts
export const config: PlasmoCSConfig = {
  matches: ["https://*.autotask.net/*"]
}

export default function ThreadDetector() {
  // Detect Thread iframes
  // Send message to open panel
}

// src/sidepanel.tsx
import { useStorage } from "@plasmohq/storage/hook"

function SidePanel() {
  const [threadUrl] = useStorage("threadUrl")
  
  return (
    <div className="thread-panel">
      <iframe src={threadUrl} />
    </div>
  )
}
```

**Why Plasmo now?**
- Built-in side panel support
- Easy messaging between components
- Storage sync out of the box
- React makes sense for panel UI
- HMR for faster development

### 🥈 **CRXJS** - Good Alternative
If you want to stay lighter:

```javascript
// vite.config.js
export default defineConfig({
  plugins: [
    crx({
      manifest: {
        permissions: ['sidePanel'],
        side_panel: { default_path: 'sidepanel.html' }
      }
    })
  ]
})
```

### 🥉 **Vanilla** - Still Viable!
You can absolutely do this without a framework:
- Pro: No dependencies, full control
- Con: More boilerplate for messaging/storage

## 📊 Complexity vs Benefit Analysis

| Feature | Vanilla Effort | Framework Benefit |
|---------|---------------|-------------------|
| Side Panel HTML | Easy | No advantage |
| Message Passing | Medium | Significant help |
| Storage Sync | Medium | Major help |
| State Management | Hard | Huge help |
| HMR Development | Hard | Huge help |
| TypeScript | Medium | Nice to have |

## 🚀 Recommended Approach

### Step 1: Proof of Concept (Vanilla)
Build basic side panel without framework to validate the approach:
1. Update manifest for sidePanel
2. Create simple sidepanel.html with iframe
3. Add background.js for panel control
4. Test with Thread URL

### Step 2: Choose Framework (If POC Works)
Once you confirm side panel works well:

**Go with Plasmo** because:
- Side panel = more complex than simple content script
- You'll need state management
- Message passing becomes important
- React components make sense here
- Built-in Chrome API wrappers

### Step 3: Build Features
- Panel persistence across tabs
- Ticket context awareness
- Quick reply from panel
- Notification badges
- Panel-to-content sync

## 💻 Quick Start Commands

### Vanilla POC (15 minutes):
```bash
# In your current directory
mkdir sidepanel-poc
cd sidepanel-poc

# Create files
touch manifest.json sidepanel.html sidepanel.js background.js content.js

# Copy your existing content.js logic
# Add side panel specific code
# Load unpacked in Chrome
```

### Plasmo Version (if POC succeeds):
```bash
npm create plasmo thread-sidepanel -- --with-src
cd thread-sidepanel

# Add to package.json
npm install @plasmohq/storage

# Create the structure
mkdir src/contents src/background
touch src/sidepanel.tsx src/contents/thread-detector.ts

npm run dev
```

## 🎯 Success Criteria

The side panel approach succeeds if:
1. ✅ Thread iframe loads in side panel
2. ✅ Panel opens when Thread detected
3. ✅ Panel persists across page navigations
4. ✅ No CORS or security issues
5. ✅ Better UX than current overlay

## ⚠️ Potential Challenges

1. **CORS**: Thread iframe might have restrictions
   - Solution: Test with actual Thread URL first
   
2. **Authentication**: Thread session might not carry over
   - Solution: May need to proxy through content script
   
3. **Panel Width**: Might be too narrow for Thread
   - Solution: Chrome allows 600px max width (usually enough)

4. **Browser Support**: Side Panel API is Chrome 114+
   - Solution: Fallback to overlay for older versions

## 📋 Next Steps

1. **Test Feasibility** (30 min):
   - Create minimal sidepanel.html with Thread iframe
   - Check if Thread loads properly
   - Verify no security issues

2. **Build POC** (2 hours):
   - Basic vanilla implementation
   - Test on real Autotask pages
   - Validate UX improvement

3. **Choose Path** (30 min):
   - If POC works → Consider Plasmo
   - If simple enough → Stay vanilla
   - If issues → Iterate on approach

## 🎉 This Could Be Awesome!

Your idea to use the side panel is excellent because:
- Native Chrome UI = professional feel
- Side-by-side view = better workflow
- Persistent panel = less clicking
- Modern approach = future-proof

This transforms your extension from a "hack" to a proper integration!
