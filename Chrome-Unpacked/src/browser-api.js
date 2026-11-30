// Cross-browser WebExtension API bridge.
// Chromium MV3: chrome.* returns promises.
// Firefox: browser.* returns promises; chrome.* is callback-based.
// Prefer browser.* wherever both namespaces exist.
(function () {
  var api =
    typeof browser !== 'undefined' && browser && browser.runtime
      ? browser
      : typeof chrome !== 'undefined'
        ? chrome
        : null;

  if (!api) return;

  if (!api.contextMenus && api.menus) {
    api.contextMenus = api.menus;
  }

  globalThis.browserApi = api;
})();
