if (typeof importScripts === 'function') {
  importScripts('browser-api.js');
  importScripts('i18n.js');
}

const STORE_KEY = 'sites';
const FOLDER_KEY = 'folders';
const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const FRAME_RULE_ID = 1;
const MOBILE_UA_RULE_ID = 2;
const MOBILE_HOST_UA_RULE_ID = 3;
const MOBILE_TAB_RULE_BASE = 1000000;
const RULE_PRIORITY = 100;

async function getSites() {
  const data = await browserApi.storage.local.get(STORE_KEY);
  const sites = Array.isArray(data[STORE_KEY]) ? data[STORE_KEY] : [];
  let dirty = false;
  for (const site of sites) {
    if (site.folderId === undefined) {
      site.folderId = null;
      dirty = true;
    }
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
  await browserApi.storage.local.set({ [STORE_KEY]: sites });
}

async function getFolders() {
  const data = await browserApi.storage.local.get(FOLDER_KEY);
  return Array.isArray(data[FOLDER_KEY]) ? data[FOLDER_KEY] : [];
}

async function setFolders(folders) {
  await browserApi.storage.local.set({ [FOLDER_KEY]: folders });
}

function cleanFolderName(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 60);
}

async function validFolderId(raw) {
  if (!raw) return null;
  const folders = await getFolders();
  return folders.some((f) => f.id === raw) ? raw : null;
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

async function addSite(rawUrl, rawTitle, mode, rawFolderId) {
  await initI18n();
  const url = normalizeUrl(rawUrl);
  if (!url) return { ok: false, error: t('errHttpOnly') };

  const folderId = await validFolderId(rawFolderId);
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
    folderId,
    createdAt: Date.now(),
  });
  await setSites(sites);
  return { ok: true };
}

async function cleanFolders(rawFolders) {
  if (!Array.isArray(rawFolders)) return [];
  const seenNames = new Set();
  const seenIds = new Set();
  const folders = [];
  for (const folder of rawFolders) {
    const name = cleanFolderName(folder && folder.name);
    if (!name) continue;
    const key = name.toLocaleLowerCase();
    if (seenNames.has(key)) continue;
    let id = String((folder && folder.id) || newId()).slice(0, 128) || newId();
    if (seenIds.has(id)) id = newId();
    seenNames.add(key);
    seenIds.add(id);
    folders.push({
      id,
      name,
      createdAt: Number(folder && folder.createdAt) || Date.now(),
    });
  }
  return folders;
}

async function getFrameState() {
  const data = await browserApi.storage.session.get('frameState');
  return (
    data.frameState || {
      active: false,
      url: '',
      mode: 'desktop',
      tabId: null,
      windowId: null,
      brave: false,
    }
  );
}

function hostOfUrl(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

function frameHosts(url) {
  const host = hostOfUrl(url);
  if (!host) return [];
  const hosts = new Set([host]);
  // Bare and www hosts can produce different request domains; cover both.
  if (host.startsWith('www.')) hosts.add(host.slice(4));
  else hosts.add('www.' + host);
  return [...hosts];
}

function tabScoped(condition, tabId) {
  if (tabId) condition.tabIds = [tabId];
  return condition;
}

async function applyFrameRules(state) {
  const removeRuleIds = [FRAME_RULE_ID, MOBILE_UA_RULE_ID, MOBILE_HOST_UA_RULE_ID];
  const addRules = [];
  const hosts = state.active ? frameHosts(state.url) : [];
  // Brave side-panel requests carry no tab id. Other browsers do; scope there.
  const scopedTabId = state.brave ? null : state.tabId;

  if (state.active && hosts.length && (state.brave || state.tabId)) {
    addRules.push({
      id: FRAME_RULE_ID,
      priority: RULE_PRIORITY,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          { header: 'Cache-Control', operation: 'set', value: 'no-cache' },
          { header: 'Pragma', operation: 'set', value: 'no-cache' },
        ],
        responseHeaders: [
          { header: 'x-frame-options', operation: 'remove' },
          { header: 'frame-options', operation: 'remove' },
          { header: 'content-security-policy', operation: 'remove' },
          { header: 'content-security-policy-report-only', operation: 'remove' },
          { header: 'x-content-security-policy', operation: 'remove' },
        ],
      },
      condition: tabScoped(
        {
          resourceTypes: ['sub_frame'],
          requestDomains: hosts,
        },
        scopedTabId
      ),
    });

    if (state.mode === 'mobile') {
      if (state.tabId) {
        addRules.push({
          id: MOBILE_UA_RULE_ID,
          priority: RULE_PRIORITY,
          action: {
            type: 'modifyHeaders',
            requestHeaders: [
              { header: 'User-Agent', operation: 'set', value: MOBILE_UA },
            ],
          },
          condition: {
            tabIds: [state.tabId],
            resourceTypes: ['sub_frame', 'xmlhttprequest'],
          },
        });
      }
      // Host-based rule covers Brave side-panel requests without a tab id.
      addRules.push({
        id: MOBILE_HOST_UA_RULE_ID,
        priority: RULE_PRIORITY,
        action: {
          type: 'modifyHeaders',
          requestHeaders: [
            { header: 'User-Agent', operation: 'set', value: MOBILE_UA },
          ],
        },
        condition: tabScoped(
          {
            resourceTypes: ['sub_frame', 'xmlhttprequest'],
            requestDomains: hosts,
          },
          scopedTabId
        ),
      });
    }
  }

  try {
    await browserApi.declarativeNetRequest.updateSessionRules({
      removeRuleIds,
      addRules,
    });
  } catch (err) {
    console.warn('[T-Sidebar] DNR: ' + String(err));
  }
}

async function setTabMobileUa(tabId) {
  const ruleId = MOBILE_TAB_RULE_BASE + tabId;
  await browserApi.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [ruleId],
    addRules: [
      {
        id: ruleId,
        priority: 2,
        action: {
          type: 'modifyHeaders',
          requestHeaders: [
            { header: 'User-Agent', operation: 'set', value: MOBILE_UA },
          ],
        },
        condition: {
          tabIds: [tabId],
          resourceTypes: ['main_frame', 'sub_frame', 'xmlhttprequest'],
        },
      },
    ],
  });
}

async function buildMenus() {
  await initI18n();
  await browserApi.contextMenus.removeAll();
  browserApi.contextMenus.create({
    id: 'add-page',
    title: t('menuPage'),
    contexts: ['page'],
  });
  browserApi.contextMenus.create({
    id: 'add-link',
    title: t('menuLink'),
    contexts: ['link'],
  });
}

const hasSidePanel = !!(browserApi.sidePanel && browserApi.sidePanel.open);
const hasSidebar = !!(browserApi.sidebarAction && browserApi.sidebarAction.open);

async function initPanelBehavior() {
  if (!hasSidePanel) return;
  try {
    await browserApi.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (err) {
    console.warn('[T-Sidebar] sidePanel: ' + String(err));
  }
}

async function openPanel() {
  if (hasSidePanel) {
    const win = await browserApi.windows.getCurrent();
    await browserApi.sidePanel.open({ windowId: win.id });
    return;
  }
  if (hasSidebar) await browserApi.sidebarAction.open();
}

async function clearFrameStateAndRules() {
  const cleared = {
    active: false,
    url: '',
    mode: 'desktop',
    tabId: null,
    windowId: null,
    brave: false,
  };
  await browserApi.storage.session.set({ frameState: cleared });
  await applyFrameRules(cleared);
}

initPanelBehavior();

browserApi.runtime.onInstalled.addListener(() => {
  initPanelBehavior();
  buildMenus();
  clearFrameStateAndRules();
});

browserApi.runtime.onStartup.addListener(() => {
  initPanelBehavior();
  buildMenus();
  clearFrameStateAndRules();
});

if (browserApi.windows && browserApi.windows.onFocusChanged) {
  browserApi.windows.onFocusChanged.addListener(async (windowId) => {
    const state = await getFrameState();
    if (!state.active || state.windowId === null || state.windowId === undefined) return;
    if (windowId === -1 || windowId !== state.windowId) {
      await clearFrameStateAndRules();
    }
  });
}

if (hasSidebar && browserApi.action && browserApi.action.onClicked) {
  browserApi.action.onClicked.addListener(() => {
    openPanel().catch((err) => console.warn('[T-Sidebar] sidebar: ' + String(err)));
  });
}

browserApi.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.lang) buildMenus();
});

browserApi.contextMenus.onClicked.addListener(async (info, tab) => {
  const isLink = info.menuItemId === 'add-link';
  const url = isLink ? info.linkUrl : info.pageUrl;
  const title = isLink ? info.linkUrl || '' : tab?.title || '';
  const res = await addSite(url, title);
  if (!res.ok) console.warn('[T-Sidebar] ' + res.error);
});

browserApi.tabs.onActivated.addListener(async ({ tabId, windowId }) => {
  const state = await getFrameState();
  if (!state.active) return;
  if (windowId !== state.windowId) {
    await clearFrameStateAndRules();
    return;
  }
  state.tabId = tabId;
  await browserApi.storage.session.set({ frameState: state });
  await applyFrameRules(state);
});

browserApi.tabs.onRemoved.addListener(async (tabId) => {
  try {
    await browserApi.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [MOBILE_TAB_RULE_BASE + tabId],
    });
  } catch {}
  const state = await getFrameState();
  if (state.tabId !== tabId) return;
  const cleared = {
    active: false,
    url: '',
    mode: 'desktop',
    tabId: null,
    windowId: null,
    brave: false,
  };
  await browserApi.storage.session.set({ frameState: cleared });
  await applyFrameRules(cleared);
});

browserApi.webNavigation.onCommitted.addListener(async (details) => {
  const state = await getFrameState();
  if (!state.active || details.tabId !== state.tabId) return;
  if (details.frameId === 0 || details.parentFrameId !== -1) return;
  const url = normalizeUrl(details.url);
  if (!url) return;
  browserApi.runtime.sendMessage({ type: 'frame-navigated', url }).catch(() => {});
});

browserApi.tabs.onCreated.addListener(async (tab) => {
  const state = await getFrameState();
  if (!state.active || state.mode !== 'mobile') return;
  if (!tab.openerTabId || tab.openerTabId !== state.tabId) return;
  try {
    await setTabMobileUa(tab.id);
  } catch (err) {
    console.warn('[SideBar Sites] DNR: ' + String(err));
  }
});

browserApi.commands.onCommand.addListener(async (command) => {
  if (command !== 'open-panel') return;
  await openPanel();
});

browserApi.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') {
    sendResponse({ ok: false });
    return true;
  }
  if (
    sender &&
    sender.id &&
    browserApi.runtime.id &&
    sender.id !== browserApi.runtime.id
  ) {
    sendResponse({ ok: false });
    return true;
  }
  (async () => {
    await initI18n();
    switch (msg.type) {
      case 'get-sites': {
        sendResponse({ sites: await getSites() });
        break;
      }
      case 'get-folders': {
        sendResponse({ folders: await getFolders() });
        break;
      }
      case 'add-folder': {
        const name = cleanFolderName(msg.name);
        if (!name) {
          sendResponse({ ok: false, error: t('folderEmpty') });
          break;
        }
        const folders = await getFolders();
        if (folders.some((f) => f.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
          sendResponse({ ok: false, error: t('folderExists') });
          break;
        }
        folders.push({ id: newId(), name, createdAt: Date.now() });
        await setFolders(folders);
        sendResponse({ ok: true, folders });
        break;
      }
      case 'update-folder': {
        const name = cleanFolderName(msg.name);
        if (!name) {
          sendResponse({ ok: false, error: t('folderEmpty') });
          break;
        }
        const folders = await getFolders();
        if (folders.some(
          (f) => f.id !== msg.id && f.name.toLocaleLowerCase() === name.toLocaleLowerCase()
        )) {
          sendResponse({ ok: false, error: t('folderExists') });
          break;
        }
        const folder = folders.find((f) => f.id === msg.id);
        if (!folder) {
          sendResponse({ ok: false, error: t('errNotFound') });
          break;
        }
        folder.name = name;
        await setFolders(folders);
        sendResponse({ ok: true, folders });
        break;
      }
      case 'delete-folder': {
        const folders = (await getFolders()).filter((f) => f.id !== msg.id);
        await setFolders(folders);
        const sites = await getSites();
        let dirty = false;
        for (const site of sites) {
          if (site.folderId === msg.id) {
            site.folderId = null;
            dirty = true;
          }
        }
        if (dirty) await setSites(sites);
        sendResponse({ ok: true, folders });
        break;
      }
      case 'add-site': {
        sendResponse(await addSite(msg.url, msg.title, msg.mode, msg.folderId));
        break;
      }
      case 'add-active-tab': {
        const [tab] = await browserApi.tabs.query({ active: true, currentWindow: true });
        if (!tab) {
          sendResponse({ ok: false, error: t('errNoTab') });
          break;
        }
        sendResponse(await addSite(tab.url, tab.title));
        break;
      }
      case 'frame-state': {
        const [tab] = await browserApi.tabs.query({ active: true, lastFocusedWindow: true });
        const url = msg.active ? normalizeUrl(msg.url) : '';
        const state = {
          active: !!msg.active && !!url,
          url: url || '',
          mode: msg.mode === 'mobile' ? 'mobile' : 'desktop',
          tabId: tab ? tab.id : null,
          windowId: Number.isInteger(msg.windowId) ? msg.windowId : tab ? tab.windowId : null,
          brave: !!msg.brave,
        };
        await browserApi.storage.session.set({ frameState: state });
        await applyFrameRules(state);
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
        if (msg.folderId !== undefined) {
          site.folderId = await validFolderId(msg.folderId);
        }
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
        const folders = await cleanFolders(msg.folders);
        const folderIds = new Set(folders.map((f) => f.id));
        const seenIds = new Set();
        const clean = msg.sites
          .map((s) => {
            const url = normalizeUrl(s && s.url);
            if (!url) return null;
            let id = typeof s.id === 'string' ? s.id.slice(0, 128) : '';
            if (!id || seenIds.has(id)) id = newId();
            seenIds.add(id);
            return {
              id,
              url,
              title: String(s.title || new URL(url).hostname).slice(0, 120),
              favicon: faviconFor(url),
              viewMode: s.viewMode === 'mobile' ? 'mobile' : 'desktop',
              folderId: folderIds.has(s && s.folderId) ? s.folderId : null,
              createdAt: Number(s.createdAt) || Date.now(),
            };
          })
          .filter(Boolean);
        await setFolders(folders);
        await setSites(clean);
        sendResponse({ ok: true, count: clean.length, folders });
        break;
      }
      default: {
        sendResponse({ ok: false, error: t('errUnknown') });
      }
    }
  })().catch((err) => sendResponse({ ok: false, error: String(err).toUpperCase() }));
  return true;
});
