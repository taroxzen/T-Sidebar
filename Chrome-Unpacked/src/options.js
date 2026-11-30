const list = document.getElementById('list');
const countEl = document.getElementById('count');
const addStatus = document.getElementById('add-status');
const listStatus = document.getElementById('list-status');
const langSeg = document.getElementById('lang-seg');
const folderCountEl = document.getElementById('folder-count');
const folderForm = document.getElementById('folder-form');
const folderStatus = document.getElementById('folder-status');
const folderList = document.getElementById('folder-list');
const newFolder = document.getElementById('new-folder');
const newFolderSelect = document.getElementById('new-folder-select');

let sites = [];
let folders = [];

function send(msg) {
  return browserApi.runtime.sendMessage(msg);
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
    ['desktop', t('modeDesktop')],
    ['mobile', t('modeMobile')],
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

function makeFolderSelect(selectedId) {
  const select = document.createElement('select');
  const none = document.createElement('option');
  none.value = '';
  none.textContent = t('uncategorized');
  select.append(none);

  for (const folder of folders) {
    const option = document.createElement('option');
    option.value = folder.id;
    option.textContent = folder.name;
    select.append(option);
  }
  select.value = folders.some((f) => f.id === selectedId) ? selectedId : '';
  return select;
}

function renderFolders() {
  folderList.replaceChildren();
  folderCountEl.textContent = String(folders.length).padStart(2, '0');

  if (!folders.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = t('noFolders');
    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.textContent = t('folderHint');
    empty.append(label, hint);
    folderList.append(empty);
    return;
  }

  for (const folder of folders) {
    const row = document.createElement('div');
    row.className = 'folder-row';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.maxLength = 60;
    nameInput.value = folder.name;

    const count = document.createElement('span');
    count.className = 'label folder-count';
    count.textContent = String(sites.filter((s) => s.folderId === folder.id).length).padStart(2, '0');

    const save = document.createElement('button');
    save.className = 'save';
    save.textContent = t('save');
    save.addEventListener('click', async () => {
      const res = await send({
        type: 'update-folder',
        id: folder.id,
        name: nameInput.value,
      });
      setStatus(folderStatus, res.ok ? t('folderSaved') : res.error || t('saveFailed'), res.ok ? 'ok' : 'err');
      await load();
    });

    const del = document.createElement('button');
    del.className = 'danger';
    del.textContent = t('remove');
    del.addEventListener('click', async () => {
      if (!window.confirm(t('confirmRemoveFolder'))) return;
      await send({ type: 'delete-folder', id: folder.id });
      setStatus(folderStatus, t('folderRemoved'), 'ok');
      await load();
    });

    row.append(makeField(t('name'), nameInput), count, save, del);
    folderList.append(row);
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
    const folderSelect = makeFolderSelect(site.folderId);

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
        folderId: folderSelect.value,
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
      makeField(t('folder'), folderSelect),
      save,
      del
    );
    list.append(row);
  }
}

async function load() {
  const [siteRes, folderRes] = await Promise.all([
    send({ type: 'get-sites' }),
    send({ type: 'get-folders' }),
  ]);
  sites = siteRes.sites || [];
  folders = folderRes.folders || [];
  renderFolders();
  render();
}

langSeg.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-lang]');
  if (!button) return;
  await setLang(button.dataset.lang);
  updateLangSeg();
  render();
});

folderForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const res = await send({ type: 'add-folder', name: newFolder.value });
  if (!res.ok) {
    setStatus(folderStatus, res.error || t('folderEmpty'), 'err');
    return;
  }
  newFolder.value = '';
  setStatus(folderStatus, t('folderAdded'), 'ok');
  await load();
});

document.getElementById('add-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const url = document.getElementById('new-url');
  const title = document.getElementById('new-title');
  const mode = document.getElementById('new-mode').value;
  const res = await send({
    type: 'add-site',
    url: url.value,
    title: title.value,
    mode,
    folderId: newFolderSelect.value,
  });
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
  const blob = new Blob([JSON.stringify({ sites, folders }, null, 2)], {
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
    const incomingFolders = Array.isArray(parsed) ? [] : parsed.folders || [];
    const res = await send({
      type: 'replace-sites',
      sites: incoming,
      folders: incomingFolders,
    });
    if (!res.ok) throw new Error(res.error || t('importFailed'));
    setStatus(listStatus, `${t('imported')} ${res.count}`, 'ok');
    await load();
  } catch (err) {
    setStatus(listStatus, String(err.message || err).toUpperCase(), 'err');
  }
  event.target.value = '';
});

browserApi.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'local') return;
  if (changes.lang) {
    await initI18n();
    applyI18n();
    updateLangSeg();
  }
  if (changes.lang || changes.sites || changes.folders) await load();
});

(async () => {
  await initI18n();
  applyI18n();
  updateLangSeg();
  await load();
})();
