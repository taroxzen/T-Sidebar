const list = document.getElementById('list');
const countEl = document.getElementById('count');
const addStatus = document.getElementById('add-status');
const listStatus = document.getElementById('list-status');
const langSeg = document.getElementById('lang-seg');

let sites = [];

function send(msg) {
  return chrome.runtime.sendMessage(msg);
}

function setStatus(el, text, kind = '') {
  el.textContent = text ? `[${text}]` : '';
  el.className = 'status' + (kind ? ' ' + kind : '');
}

function makeField(labelText, input) {
  const field = document.createElement('div');
  field.className = 'field';
  const label = document.createElement('label');
  label.className = 'label';
  label.textContent = labelText;
  field.append(label, input);
  return field;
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

function makeSegmented(mode) {
  const seg = document.createElement('div');
  seg.className = 'seg';
  seg.dataset.mode = mode;

  for (const [value, text] of [
    ['desktop', 'PC'],
    ['mobile', 'MOB'],
  ]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    if (mode === value) button.classList.add('active');
    button.addEventListener('click', () => {
      seg.dataset.mode = value;
      for (const child of seg.children) child.classList.remove('active');
      button.classList.add('active');
    });
    seg.append(button);
  }
  return seg;
}

function updateLangSeg() {
  for (const button of langSeg.children) {
    button.classList.toggle('active', button.dataset.lang === currentLang);
  }
}

function render() {
  list.replaceChildren();
  countEl.textContent = String(sites.length).padStart(2, '0');

  if (!sites.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = t('noSites');
    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.textContent = t('emptyHintOptions');
    empty.append(label, hint);
    list.append(empty);
    return;
  }

  for (const site of sites) {
    const row = document.createElement('div');
    row.className = 'row';

    const urlInput = document.createElement('input');
    urlInput.type = 'url';
    urlInput.value = site.url;

    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.value = site.title;

    const seg = makeSegmented(site.viewMode);

    const save = document.createElement('button');
    save.className = 'save';
    save.textContent = t('save');
    save.addEventListener('click', async () => {
      const res = await send({
        type: 'update-site',
        id: site.id,
        url: urlInput.value,
        title: titleInput.value,
        mode: seg.dataset.mode,
      });
      if (res.ok) {
        setStatus(listStatus, t('saved'), 'ok');
        await load();
      } else {
        setStatus(listStatus, res.error || t('saveFailed'), 'err');
      }
    });

    const del = document.createElement('button');
    del.className = 'danger';
    del.textContent = t('remove');
    del.addEventListener('click', async () => {
      if (!window.confirm(t('confirmRemove'))) return;
      await send({ type: 'delete-site', id: site.id });
      setStatus(listStatus, t('removed'), 'ok');
      await load();
    });

    row.append(
      makeIcon(site),
      makeField('URL', urlInput),
      makeField(t('name'), titleInput),
      makeField(t('view'), seg),
      save,
      del
    );
    list.append(row);
  }
}

async function load() {
  const res = await send({ type: 'get-sites' });
  sites = res.sites || [];
  render();
}

langSeg.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-lang]');
  if (!button) return;
  await setLang(button.dataset.lang);
  updateLangSeg();
  render();
});

document.getElementById('add-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const url = document.getElementById('new-url');
  const title = document.getElementById('new-title');
  const mode = document.getElementById('new-mode').value;
  const res = await send({ type: 'add-site', url: url.value, title: title.value, mode });
  if (!res.ok) {
    setStatus(addStatus, res.error || t('couldNotAdd'), 'err');
    return;
  }
  url.value = '';
  title.value = '';
  setStatus(addStatus, t('added'), 'ok');
  await load();
});

document.getElementById('export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ sites }, null, 2)], {
    type: 'application/json',
  });
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = 'sidebar-sites.json';
  link.click();
  URL.revokeObjectURL(href);
  setStatus(listStatus, t('exported'), 'ok');
});

document.getElementById('import').addEventListener('change', async (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const incoming = Array.isArray(parsed) ? parsed : parsed.sites;
    const res = await send({ type: 'replace-sites', sites: incoming });
    if (!res.ok) throw new Error(res.error || t('importFailed'));
    setStatus(listStatus, `${t('imported')} ${res.count}`, 'ok');
    await load();
  } catch (err) {
    setStatus(listStatus, String(err.message || err).toUpperCase(), 'err');
  }
  event.target.value = '';
});

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'local' || !changes.lang) return;
  await initI18n();
  applyI18n();
  updateLangSeg();
  render();
});

(async () => {
  await initI18n();
  applyI18n();
  updateLangSeg();
  await load();
})();
