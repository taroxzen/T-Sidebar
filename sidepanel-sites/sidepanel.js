const list = document.getElementById('list');
const countEl = document.getElementById('count');
const statusEl = document.getElementById('status');
const search = document.getElementById('search');

let sites = [];

function send(msg) {
  return chrome.runtime.sendMessage(msg);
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

  for (const site of shown) {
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
    tag.textContent = site.viewMode === 'mobile' ? 'MOB' : 'PC';

    const del = document.createElement('button');
    del.className = 'del';
    del.dataset.action = 'delete';
    del.title = t('removeTitle');
    del.textContent = '×';

    row.addEventListener('click', (event) => {
      if (event.target.closest('button')) return;
      send({ type: 'open-site', id: site.id });
    });

    row.append(makeIcon(site), info, tag, del);
    list.append(row);
  }
}

async function load() {
  const res = await send({ type: 'get-sites' });
  sites = res.sites || [];
  render();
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
  chrome.runtime.openOptionsPage();
});

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'local' || !changes.lang) return;
  await initI18n();
  applyI18n();
  render();
});

(async () => {
  await initI18n();
  applyI18n();
  await load();
})();
