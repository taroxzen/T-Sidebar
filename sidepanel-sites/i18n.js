const I18N_STRINGS = {
  en: {
    brandPanel: 'SIDEBAR / SITES',
    brandConfig: 'SIDEBAR / CONFIG',
    darkOled: 'DARK / OLED',
    langLabel: 'LANG',
    add: 'ADD',
    addCurrent: '+ ADD',
    savedSites: 'SAVED SITES',
    configuredSites: 'CONFIGURED SITES',
    filter: 'FILTER',
    filterPlaceholder: 'TYPE TO FILTER',
    optional: 'OPTIONAL',
    settings: 'SETTINGS',
    rightClickHint: 'RIGHT-CLICK A PAGE TO ADD',
    newEntry: 'NEW ENTRY',
    name: 'NAME',
    view: 'VIEW',
    saved: 'SAVED',
    export: 'EXPORT',
    import: 'IMPORT',
    save: 'SAVE',
    remove: 'REMOVE',
    noMatch: 'NO MATCH',
    noSites: 'NO SITES YET',
    clearFilter: 'CLEAR THE FILTER.',
    rightClickOrAdd: 'RIGHT-CLICK A PAGE OR USE + ADD.',
    emptyHintOptions: 'ADD ONE ABOVE OR RIGHT-CLICK A PAGE.',
    confirmRemove: 'REMOVE THIS SITE?',
    removeTitle: 'Remove',
    removed: 'REMOVED',
    added: 'ADDED',
    exported: 'EXPORTED',
    imported: 'IMPORTED',
    couldNotAdd: 'COULD NOT ADD',
    saveFailed: 'SAVE FAILED',
    importFailed: 'IMPORT FAILED',
    invalidFile: 'INVALID FILE',
    menuPage: 'ADD PAGE TO SIDEBAR',
    menuLink: 'ADD LINK TO SIDEBAR',
    errHttpOnly: 'ONLY HTTP/HTTPS PAGES CAN BE ADDED.',
    errAlready: 'ALREADY IN SIDEBAR.',
    errNoTab: 'NO ACTIVE TAB.',
    errNotFound: 'SITE NOT FOUND.',
    errInvalidUrl: 'INVALID URL.',
    errUnknown: 'UNKNOWN MESSAGE.',
  },
  tr: {
    brandPanel: 'KENAR ÇUBUĞU / SİTELER',
    brandConfig: 'KENAR ÇUBUĞU / AYARLAR',
    darkOled: 'KOYU / OLED',
    langLabel: 'DİL',
    add: 'EKLE',
    addCurrent: '+ EKLE',
    savedSites: 'KAYITLI SİTELER',
    configuredSites: 'YAPILANDIRILAN SİTELER',
    filter: 'FİLTRE',
    filterPlaceholder: 'FİLTRELEMEK İÇİN YAZIN',
    optional: 'İSTEĞE BAĞLI',
    settings: 'AYARLAR',
    rightClickHint: 'EKLEMEK İÇİN SAYFAYA SAĞ TIKLAYIN',
    newEntry: 'YENİ GİRİŞ',
    name: 'AD',
    view: 'GÖRÜNÜM',
    saved: 'KAYITLI',
    export: 'DIŞA AKTAR',
    import: 'İÇE AKTAR',
    save: 'KAYDET',
    remove: 'KALDIR',
    noMatch: 'EŞLEŞME YOK',
    noSites: 'HENÜZ SİTE YOK',
    clearFilter: 'FİLTREYİ TEMİZLEYİN.',
    rightClickOrAdd: 'SAYFAYA SAĞ TIKLAYIN VEYA + EKLE’Yİ KULLANIN.',
    emptyHintOptions: 'YUKARIDAN EKLEYİN VEYA BİR SAYFAYA SAĞ TIKLAYIN.',
    confirmRemove: 'BU SİTE KALDIRILSIN MI?',
    removeTitle: 'Kaldır',
    removed: 'KALDIRILDI',
    added: 'EKLENDİ',
    exported: 'DIŞA AKTARILDI',
    imported: 'İÇE AKTARILDI',
    couldNotAdd: 'EKLENEMEDİ',
    saveFailed: 'KAYDEDİLEMEDİ',
    importFailed: 'İÇE AKTARIM BAŞARISIZ',
    invalidFile: 'GEÇERSİZ DOSYA',
    menuPage: 'SAYFAYI KENAR ÇUBUĞUNA EKLE',
    menuLink: 'BAĞLANTIYI KENAR ÇUBUĞUNA EKLE',
    errHttpOnly: 'SADECE HTTP/HTTPS SAYFALARI EKLENEBİLİR.',
    errAlready: 'ZATEN KENAR ÇUBUĞUNDA.',
    errNoTab: 'AKTİF SEKME YOK.',
    errNotFound: 'SİTE BULUNAMADI.',
    errInvalidUrl: 'GEÇERSİZ URL.',
    errUnknown: 'BİLİNMEYEN İLETİ.',
  },
};

const LANG_KEY = 'lang';
let currentLang = 'en';

async function initI18n() {
  const data = await chrome.storage.local.get(LANG_KEY);
  currentLang = data[LANG_KEY] === 'en' ? 'en' : 'tr';
  return currentLang;
}

function t(key) {
  const table = I18N_STRINGS[currentLang] || I18N_STRINGS.en;
  return table[key] || I18N_STRINGS.en[key] || key;
}

function applyI18n(root) {
  const scope = root || (typeof document !== 'undefined' ? document : null);
  if (!scope) return;

  scope.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  scope.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  scope.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.title = t(el.dataset.i18nTitle);
  });

  if (typeof document !== 'undefined') document.documentElement.lang = currentLang;
}

async function setLang(lang) {
  const value = lang === 'tr' ? 'tr' : 'en';
  await chrome.storage.local.set({ [LANG_KEY]: value });
  currentLang = value;
  applyI18n();
  return value;
}
