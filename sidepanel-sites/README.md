# SideBar Sites

Chrome/Brave MV3 extension. Saves pages in a browser side panel as site logos.
Clicking a logo opens a real browser window docked to the right edge, in PC or
mobile view. Theme: Nothing design system, dark/OLED mode.

## Install

1. Open `chrome://extensions` (or `brave://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.

## Use

- Click the toolbar icon or press `Alt+Shift+S` to open the panel.
- Right-click a page or a link → `ADD PAGE TO SIDEBAR` / `ADD LINK TO SIDEBAR`.
- In the panel, `+ ADD` saves the active tab. Each row shows the site logo.
- Click a logo to open that site in a right-docked window. Clicking the same
  logo again focuses the existing window.
- `SETTINGS` → set `PC` or `MOB` per site. Import/export JSON there.
- `SETTINGS` → `DIL / LANGUAGE` switches between Turkish and English. Default
  is Turkish. Context-menu titles and all panel text follow the choice.
- `PC` docks a full-height 420px window to the right edge. `MOB` docks a
  390×780 window and sets a mobile `User-Agent` for that tab only.

## Permissions

- `sidePanel` — panel UI.
- `contextMenus` — right-click add.
- `storage` — saved sites and per-site view mode.
- `tabs` — add active tab, open pages.
- `system.display` — measure the current monitor and dock to its right edge.
- `declarativeNetRequest` + `<all_urls>` — set mobile `User-Agent` per tab.
- Favicons come from Google's favicon service, with the site's own
  `/favicon.ico` as fallback.
- `script-src 'self'`, Google Fonts allowed for Space Grotesk / Space Mono / Doto.

## Limits

- Cannot write into Brave's built-in sidebar. No extension API exists for it.
  This extension uses `chrome.sidePanel`, its own panel.
- The docked site is a separate popup window, not an iframe inside the panel.
  Every site works, including login pages.
- Mobile view is viewport + `User-Agent` emulation, not full DevTools device
  emulation. Sites with strict bot checks may still differ.
- `chrome.sidePanel` needs Chrome/Brave 114+.
