{{EXTENSION_NAME}} is a local-only page helper for Chrome and Brave. It marks
matching pages as read and keeps the list on the device.

Features:

<!-- FEATURES:START -->

- Page helper: Show a small panel on matching pages so the user can mark the current page as read.
- Popup: Toggle the page helper and open the options page or the side panel.
- Side panel: List pages the user marked as read, newest first.
- Options: Enable or disable the page helper and clear saved pages.

<!-- FEATURES:END -->

The sample content script runs on `https://example.com/*`. Settings and saved
pages stay in `chrome.storage.local`. The extension does not create accounts,
run analytics, or send browsing data to a server.

Replace the sample match pattern, listing text, and screenshots before the
first Chrome Web Store upload.
