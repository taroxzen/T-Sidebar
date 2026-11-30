const list = document.getElementById('list');
const countEl = document.getElementById('count');
const statusEl = document.getElementById('status');
const search = document.getElementById('search');
const browserView = document.getElementById('browser');
const viewer = document.getElementById('viewer');
const frame = document.getElementById('site-frame');
const viewTitle = document.getElementById('view-title');
const viewBack = document.getElementById('view-back');
const viewForward = document.getElementById('view-forward');

let sites = [];
let folders = [];
const closedFolders = new Set();
let activeSite = null;
let navStack = [];
let navIndex = -1;
let bravePanel = false;

function send(msg) {
  return browserApi.runtime.sendMessage(msg);
}

function setStatus(text, kind = '') {
  statusEl.textContent = text ? `[${text}]` : '';
  statusEl.className = 'status' + (kind ? ' ' + kind : '');
}

function originFavicon(url) {
  try {
    return new URL(url).origin + '/favicon.ico';
  } catch {
    return '';
  }
}

function makeIcon(site) {
  const icon = document.createElement('div');
  icon.className = 'icon';

  const fallback = document.createElement('span');
  fallback.className = 'fallback';
  fallback.textContent = (site.title || '?').charAt(0).toUpperCase();

  const img = document.createElement('img');
  img.className = 'fav';
  img.src = site.favicon;
  img.alt = '';

  let stage = 0;
  img.addEventListener('error', () => {
    if (stage === 0) {
      stage = 1;
      const origin = originFavicon(site.url);
      if (origin) {
        img.src = origin;
        return;
      }
    }
    img.remove();
  });

  icon.append(fallback, img);
  return icon;
}

function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function makeSiteRow(site) {
  const row = document.createElement('div');
  row.className = 'site';
  row.dataset.id = site.id;

  const info = document.createElement('div');
  info.className = 'info';
  const title = document.createElement('div');
  title.className = 'title';
  title.textContent = site.title;
  const host = document.createElement('div');
  host.className = 'host';
  host.textContent = hostOf(site.url);
  info.append(title, host);

  const tag = document.createElement('span');
  tag.className = 'tag' + (site.viewMode === 'mobile' ? ' mob' : '');
  tag.textContent = site.viewMode === 'mobile' ? t('modeMobile') : t('modeDesktop');

  const del = document.createElement('button');
  del.className = 'del';
  del.dataset.action = 'delete';
  del.title = t('removeTitle');
  del.textContent = '×';

  row.addEventListener('click', (event) => {
    if (event.target.closest('button')) return;
    openInPanel(site);
  });

  row.append(makeIcon(site), info, tag, del);
  return row;
}

function render() {
  const query = search.value.trim().toLowerCase();
  const shown = sites.filter(
    (s) => (s.title + ' ' + s.url).toLowerCase().includes(query)
  );

  list.replaceChildren();
  countEl.textContent = String(sites.length).padStart(2, '0');

  if (!shown.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = sites.length ? t('noMatch') : t('noSites');
    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.textContent = sites.length ? t('clearFilter') : t('rightClickOrAdd');
    empty.append(label, hint);
    list.append(empty);
    return;
  }

  const groups = folders.map((f) => ({ id: f.id, name: f.name }));
  groups.push({ id: null, name: t('uncategorized') });

  for (const group of groups) {
    const members = shown.filter((s) => (s.folderId || null) === group.id);
    if (!members.length) continue;

    const section = document.createElement('section');
    section.className = 'folder';

    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'folder-head';
    const expanded = query ? true : !closedFolders.has(group.id);
    head.setAttribute('aria-expanded', String(expanded));

    const mark = document.createElement('span');
    mark.className = 'folder-mark';
    mark.textContent = expanded ? '-' : '+';

    const name = document.createElement('span');
    name.className = 'folder-name';
    name.textContent = group.name;

    const num = document.createElement('span');
    num.className = 'folder-num';
    num.textContent = String(members.length).padStart(2, '0');

    head.append(mark, name, num);
    head.addEventListener('click', () => {
      if (closedFolders.has(group.id)) closedFolders.delete(group.id);
      else closedFolders.add(group.id);
      render();
    });

    const items = document.createElement('div');
    items.className = 'folder-items';
    if (expanded) {
      for (const site of members) items.append(makeSiteRow(site));
    } else {
      items.hidden = true;
    }

    section.append(head, items);
    list.append(section);
  }
}

async function load() {
  const [siteRes, folderRes] = await Promise.all([
    send({ type: 'get-sites' }),
    send({ type: 'get-folders' }),
  ]);
  sites = siteRes.sites || [];
  folders = folderRes.folders || [];
  render();
}

function updateNavButtons() {
  viewBack.disabled = navIndex <= 0;
  viewForward.disabled = navIndex >= navStack.length - 1;
}

function currentUrl() {
  return activeSite ? navStack[navIndex] || activeSite.url : '';
}

async function reportFrameState() {
  let windowId = null;
  try {
    const win = await browserApi.windows.getCurrent();
    windowId = win.id;
  } catch {}
  return send({
    type: 'frame-state',
    active: !!activeSite,
    url: currentUrl(),
    mode: activeSite && activeSite.viewMode === 'mobile' ? 'mobile' : 'desktop',
    windowId,
    brave: bravePanel,
  }).catch(() => {});
}

function reportInactive() {
  return send({ type: 'frame-state', active: false, brave: bravePanel }).catch(() => {});
}

async function detectBrave() {
  try {
    if (navigator.brave && typeof navigator.brave.isBrave === 'function') {
      return !!(await navigator.brave.isBrave());
    }
  } catch {}
  return /Brave\//i.test(navigator.userAgent || '');
}

function loadFrame(url) {
  if (frame.getAttribute('src') === url) {
    frame.setAttribute('src', 'about:blank');
    requestAnimationFrame(() => frame.setAttribute('src', url));
    return;
  }
  frame.setAttribute('src', url);
}

async function openInPanel(site) {
  activeSite = site;
  navStack = [site.url];
  navIndex = 0;
  viewTitle.textContent = site.title;
  viewer.classList.toggle('mob', site.viewMode === 'mobile');
  browserView.hidden = true;
  viewer.hidden = false;
  updateNavButtons();
  setStatus('');
  await reportFrameState();
  loadFrame(site.url);
}

function closeViewer() {
  activeSite = null;
  navStack = [];
  navIndex = -1;
  viewer.hidden = true;
  browserView.hidden = false;
  viewer.classList.remove('mob');
  frame.setAttribute('src', 'about:blank');
  setStatus('');
  reportFrameState();
}

search.addEventListener('input', render);

list.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const row = button.closest('.site');
  if (!row) return;

  if (button.dataset.action === 'delete') {
    if (!window.confirm(t('confirmRemove'))) return;
    await send({ type: 'delete-site', id: row.dataset.id });
    setStatus(t('removed'), 'ok');
    await load();
  }
});

document.getElementById('add-current').addEventListener('click', async () => {
  const res = await send({ type: 'add-active-tab' });
  if (res.ok) {
    setStatus(t('added'), 'ok');
    await load();
  } else {
    setStatus(res.error || t('couldNotAdd'), 'err');
  }
});

document.getElementById('open-options').addEventListener('click', () => {
  browserApi.runtime.openOptionsPage();
});

document.getElementById('view-list').addEventListener('click', closeViewer);

viewBack.addEventListener('click', async () => {
  if (navIndex <= 0) return;
  navIndex -= 1;
  updateNavButtons();
  await reportFrameState();
  loadFrame(navStack[navIndex]);
});

viewForward.addEventListener('click', async () => {
  if (navIndex >= navStack.length - 1) return;
  navIndex += 1;
  updateNavButtons();
  await reportFrameState();
  loadFrame(navStack[navIndex]);
});

document.getElementById('view-reload').addEventListener('click', async () => {
  if (!activeSite) return;
  await reportFrameState();
  loadFrame(currentUrl());
});

document.getElementById('view-newtab').addEventListener('click', () => {
  if (!activeSite) return;
  browserApi.tabs.create({ url: currentUrl() });
});

browserApi.runtime.onMessage.addListener((msg) => {
  if (msg.type !== 'frame-navigated' || !activeSite) return;
  const url = msg.url;
  if (!url || url === navStack[navIndex]) return;
  navStack = navStack.slice(0, navIndex + 1);
  navStack.push(url);
  navIndex = navStack.length - 1;
  updateNavButtons();
  reportFrameState();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) reportInactive();
  else if (activeSite) reportFrameState();
});

window.addEventListener('pagehide', reportInactive);

browserApi.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'local') return;
  if (changes.lang) {
    await initI18n();
    applyI18n();
  }
  if (changes.lang || changes.sites || changes.folders) await load();
});

(async () => {
  await initI18n();
  applyI18n();
  bravePanel = await detectBrave();
  await load();
})();
