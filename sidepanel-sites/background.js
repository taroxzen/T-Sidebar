importScripts('i18n.js');

const STORE_KEY = 'sites';
const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

async function getSites() {
  const data = await chrome.storage.local.get(STORE_KEY);
  const sites = Array.isArray(data[STORE_KEY]) ? data[STORE_KEY] : [];
  let dirty = false;
  for (const site of sites) {
    try {
      const u = new URL(site.url);
      if (!/^https?:$/.test(u.protocol)) continue;
      u.hash = '';
      if (u.username || u.password) {
        u.username = '';
        u.password = '';
      }
      const clean = u.href;
      if (clean !== site.url) {
        site.url = clean;
        dirty = true;
      }
      const favicon = faviconFor(clean);
      if (site.favicon !== favicon) {
        site.favicon = favicon;
        dirty = true;
      }
    } catch {}
  }
  if (dirty) await setSites(sites);
  return sites;
}

async function setSites(sites) {
  await chrome.storage.local.set({ [STORE_KEY]: sites });
}

function normalizeUrl(raw) {
  try {
    const u = new URL(raw);
    if (!/^https?:$/.test(u.protocol)) return null;
    if (u.username || u.password) return null;
    u.hash = '';
    return u.href;
  } catch {
    return null;
  }
}

function faviconFor(url) {
  try {
    return (
      'https://www.google.com/s2/favicons?sz=64&domain_url=' +
      encodeURIComponent(new URL(url).origin)
    );
  } catch {
    return '';
  }
}

function newId() {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : String(Date.now()) + '-' + String(Math.random()).slice(2);
}

async function addSite(rawUrl, rawTitle, mode) {
  await initI18n();
  const url = normalizeUrl(rawUrl);
  if (!url) return { ok: false, error: t('errHttpOnly') };

  const sites = await getSites();
  if (sites.some((s) => s.url === url)) {
    return { ok: false, error: t('errAlready') };
  }

  const hostname = new URL(url).hostname;
  const title = String(rawTitle || hostname).trim().slice(0, 120) || hostname;
  sites.push({
    id: newId(),
    url,
    title,
    favicon: faviconFor(url),
    viewMode: mode === 'mobile' ? 'mobile' : 'desktop',
    createdAt: Date.now(),
  });
  await setSites(sites);
  return { ok: true };
}

async function targetDisplay() {
  const win = await chrome.windows.getCurrent();
  const x = win.left + win.width / 2;
  const y = win.top + win.height / 2;
  const displays = await chrome.system.display.getInfo();
  return (
    displays.find((d) => {
      const a = d.workArea;
      return (
        x >= a.left &&
        x <= a.left + a.width &&
        y >= a.top &&
        y <= a.top + a.height
      );
    }) || displays[0]
  );
}

async function openDocked(url, width, height) {
  const area = (await targetDisplay()).workArea;
  const realHeight = height === 'full' ? area.height : height;
  return chrome.windows.create({
    url,
    type: 'popup',
    width,
    height: realHeight,
    left: area.left + Math.max(0, area.width - width),
    top: area.top,
    focused: true,
  });
}

async function focusExistingDock(key) {
  const data = await chrome.storage.session.get(key);
  const windowId = data[key];
  if (!windowId) return false;
  try {
    await chrome.windows.update(windowId, { focused: true });
    return true;
  } catch {
    await chrome.storage.session.remove(key);
    return false;
  }
}

async function openSite(site) {
  const key = `dock:${site.id}:${site.viewMode}`;
  if (await focusExistingDock(key)) return;

  if (site.viewMode === 'mobile') {
    const win = await openDocked('about:blank', 390, 780);
    const tabId = win.tabs[0].id;

    await chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [tabId],
      addRules: [
        {
          id: tabId,
          priority: 1,
          action: {
            type: 'modifyHeaders',
            requestHeaders: [
              { header: 'User-Agent', operation: 'set', value: MOBILE_UA },
            ],
          },
          condition: {
            tabIds: [tabId],
            resourceTypes: ['main_frame', 'sub_frame'],
          },
        },
      ],
    });

    await chrome.tabs.update(tabId, { url: site.url });
    await chrome.storage.session.set({ [key]: win.id });
    return;
  }

  const win = await openDocked(site.url, 420, 'full');
  await chrome.storage.session.set({ [key]: win.id });
}

async function buildMenus() {
  await initI18n();
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: 'add-page',
    title: t('menuPage'),
    contexts: ['page'],
  });
  chrome.contextMenus.create({
    id: 'add-link',
    title: t('menuLink'),
    contexts: ['link'],
  });
}

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  buildMenus();
});

chrome.runtime.onStartup.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  buildMenus();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.lang) buildMenus();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const isLink = info.menuItemId === 'add-link';
  const url = isLink ? info.linkUrl : info.pageUrl;
  const title = isLink ? info.linkUrl || '' : tab?.title || '';
  const res = await addSite(url, title);
  if (!res.ok) console.warn('[SideBar Sites] ' + res.error);
});

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.declarativeNetRequest
    .updateSessionRules({ removeRuleIds: [tabId] })
    .catch(() => {});
});

chrome.windows.onRemoved.addListener(async (windowId) => {
  const data = await chrome.storage.session.get(null);
  const keys = Object.keys(data).filter(
    (key) => key.startsWith('dock:') && data[key] === windowId
  );
  if (keys.length) await chrome.storage.session.remove(keys);
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'open-panel') return;
  const win = await chrome.windows.getCurrent();
  await chrome.sidePanel.open({ windowId: win.id });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    await initI18n();
    switch (msg.type) {
      case 'get-sites': {
        sendResponse({ sites: await getSites() });
        break;
      }
      case 'add-site': {
        sendResponse(await addSite(msg.url, msg.title, msg.mode));
        break;
      }
      case 'add-active-tab': {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab) {
          sendResponse({ ok: false, error: t('errNoTab') });
          break;
        }
        sendResponse(await addSite(tab.url, tab.title));
        break;
      }
      case 'open-site': {
        const site = (await getSites()).find((s) => s.id === msg.id);
        if (!site) {
          sendResponse({ ok: false, error: t('errNotFound') });
          break;
        }
        await openSite(site);
        sendResponse({ ok: true });
        break;
      }
      case 'set-mode': {
        const sites = await getSites();
        const site = sites.find((s) => s.id === msg.id);
        if (!site) {
          sendResponse({ ok: false });
          break;
        }
        site.viewMode = msg.mode === 'mobile' ? 'mobile' : 'desktop';
        await setSites(sites);
        sendResponse({ ok: true });
        break;
      }
      case 'update-site': {
        const sites = await getSites();
        const site = sites.find((s) => s.id === msg.id);
        if (!site) {
          sendResponse({ ok: false });
          break;
        }
        const url = normalizeUrl(msg.url);
        if (!url) {
          sendResponse({ ok: false, error: t('errInvalidUrl') });
          break;
        }
        site.url = url;
        site.title = String(msg.title || '').trim().slice(0, 120) || new URL(url).hostname;
        site.favicon = faviconFor(url);
        if (msg.mode) site.viewMode = msg.mode === 'mobile' ? 'mobile' : 'desktop';
        await setSites(sites);
        sendResponse({ ok: true });
        break;
      }
      case 'delete-site': {
        const sites = (await getSites()).filter((s) => s.id !== msg.id);
        await setSites(sites);
        sendResponse({ ok: true });
        break;
      }
      case 'replace-sites': {
        if (!Array.isArray(msg.sites)) {
          sendResponse({ ok: false, error: t('invalidFile') });
          break;
        }
        const clean = msg.sites
          .map((s) => {
            const url = normalizeUrl(s && s.url);
            if (!url) return null;
            return {
              id: s.id || newId(),
              url,
              title: String(s.title || new URL(url).hostname).slice(0, 120),
              favicon: faviconFor(url),
              viewMode: s.viewMode === 'mobile' ? 'mobile' : 'desktop',
              createdAt: Number(s.createdAt) || Date.now(),
            };
          })
          .filter(Boolean);
        await setSites(clean);
        sendResponse({ ok: true, count: clean.length });
        break;
      }
      default: {
        sendResponse({ ok: false, error: t('errUnknown') });
      }
    }
  })().catch((err) => sendResponse({ ok: false, error: String(err).toUpperCase() }));
  return true;
});
