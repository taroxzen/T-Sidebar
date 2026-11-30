# T-Sidebar

![Manifest](https://img.shields.io/badge/Manifest-V3-orange)
![Chrome](https://img.shields.io/badge/Chrome-114%2B-4285F4)
![Firefox](https://img.shields.io/badge/Firefox-115%2B-FF7139)
![Tarayıcı](https://img.shields.io/badge/Tarayıcı-Chrome%20%2F%20Brave%20%2F%20Firefox-5A5A5A)
![Dil](https://img.shields.io/badge/Dil-TR%20%2F%20EN-6F5CFF)

**Sık kullandığın siteleri tek yan panelde topla. Ayrı pencere yok, sekme kalabalığı yok.**

T-Sidebar, Chrome, Brave ve Firefox için MV3 uzantısıdır. Kaydettiğin siteleri panelde logo olarak gösterir. Bir logoya tıklayınca site aynı panelin içinde açılır. Masaüstü veya mobil görünüm seçersin. Tasarım Nothing sisteminden gelir; koyu ve OLED mod vardır.

Geliştirici: [taroxzen](https://github.com/taroxzen). Bağlantı panel başlığında ve ayarlar sayfasında da durur.

## Neden T-Sidebar?

- **Tek panel.** Siteler panel içinde açılır; yeni pencere ya da pencere içinde pencere oluşmaz.
- **Logo ile hızlı erişim.** Her kayıt panelde favicon'uyla görünür.
- **PC / MOBİL.** Site başına görünüm modu seçilir; genişlik sınırı yoktur.
- **Klasörler ve arama.** Siteleri klasörlere atar, panel içinde hızlıca bulursun.
- **Panel içi gezinme.** `GERİ`, `İLERİ`, `YENİLE` ve `SEKME` kontrolleri panelde durur.
- **Yedek alınabilir.** Ayarlar sayfasından JSON içe ve dışa aktarma yapılır.
- **İki dil.** Panel, ayarlar ve sağ tık menüsü Türkçe / İngilizce arasında geçiş yapar.
- **Klavye kısayolu.** `Alt+Shift+S` paneli açar.
- **Nothing esintisi.** Space Grotesk, Space Mono ve Doto; koyu / OLED tema.

## Ekran görüntüleri

Örnek site listesiyle gerçek arayüz önizlemesi. Koyu / OLED tema, klasörler ve site başına görünüm etiketleri görünür.

### Yan panel

![T-Sidebar yan paneli: klasörlere ayrılmış siteler, PC ve MOBİL etiketleri](docs/images/sidepanel.png)

### Ayarlar

![T-Sidebar ayarlar: klasörler, yeni giriş, görünüm modu ve JSON içe/dışa aktarma](docs/images/options.png)

## Kurulum

### Chrome / Brave / Edge

1. `chrome://extensions` (veya `brave://extensions`) adresini aç.
2. **Geliştirici modu**nu aç.
3. **Paketlenmemiş uzantı yükle**ye tıkla ve depodaki `Chrome-Unpacked` klasörünü seç.
4. Araç çubuğu simgesine tıkla veya `Alt+Shift+S` ile paneli aç.

### Firefox (geçici)

1. `about:debugging#/runtime/this-firefox` adresini aç.
2. **Geçici Eklenti Yükle**ye tıkla ve `Chrome-Unpacked/manifest.json` dosyasını seç.
3. Firefox 115 veya üstü gerekir.

> [!TIP]
> 📦 Hazır paketler: [`T-Sidebar-v1.2.0-Chrome.zip`](release/T-Sidebar-v1.2.0-Chrome.zip) · [`T-Sidebar-v1.2.0-Firefox.xpi`](release/T-Sidebar-v1.2.0-Firefox.xpi)
> 🧪 Kaynak paket: [`T-Sidebar-v1.2.0-Source.zip`](release/T-Sidebar-v1.2.0-Source.zip)

## Proje yapısı

- `Chrome-Unpacked/` — doğrudan yüklenebilir uzantı klasörü.
- `release/` — sürüm paketleri: Chrome zip, Firefox xpi/zip, kaynak zip.
- `manifest.json` — uzantı bildirimi, kök dizinde kalmalı.
- `src/` — panel, ayarlar, service worker, stiller ve yardımcı scriptler.
- `icons/` — uzantı ikonları.
- `index.html` — tanıtım sayfası.
- `CHANGELOG.md` — sürüm değişiklikleri.
- `docs/images/` — README ekran görüntüleri.
- `docs/design/` — logo tasarımları ve önizleme dosyaları.
- `sidepanel-sites.zip` / `sidepanel-sites/` — örnek site listesi yedeği ve açılmış hâli.

## Kullanım

- Araç çubuğundaki simgeye tıkla veya `Alt+Shift+S` tuşuna bas; panel açılır.
- Bir sayfaya ya da bağlantıya sağ tıkla → `SAYFAYI YAN PANEL'E EKLE` / `BAĞLANTIYI YAN PANEL'E EKLE`.
- Panelde `+ EKLE` açık sekmeyi kaydeder. Her satırda site logosu görünür.
- Logoya tıkla; site panel içinde açılır. `LİSTE`ye tıklayınca kayıtlı sitelere dönersin.
  Yeni tarayıcı penceresi açılmaz.
- `ARA` alanı kayıtlı sitelerde filtre yapar.
- Panel araç çubuğu: `GERİ` / `İLERİ` panelin sayfa geçmişinde gezinir,
  `YENİLE` sayfayı yeniler, `SEKME` açık sayfayı normal bir sekmede açar.
- `AYARLAR` → her site için ad, `PC` veya `MOBİL` görünüm ve klasör seçilir.
  `YENİ GİRİŞ` ile elle site eklenir. `KLASÖRLER` ile klasör oluşturulur ve düzenlenir.
- `AYARLAR` → JSON içe/dışa aktarma da oradadır.
- `AYARLAR` → `DİL` Türkçe ile İngilizce arasında geçiş yapar. Varsayılan dil Türkçedir.
  Bağlam menüsü başlıkları ve paneldeki tüm metinler bu seçimi izler.
- `PC` ve `MOBİL` ikisi de panel genişliğini doldurur; çözünürlük sınırı yoktur.
  `MOBİL` yalnızca o panel sayfasındaki tüm isteklerde, başka sunucuya giden
  bağlantılar dahil, mobil `User-Agent` kullanır.

## Gizlilik

- Site listesi, klasörler, dil ve görünüm tercihleri tarayıcının `chrome.storage.local` alanında tutulur.
- JSON dışa aktarma yalnızca sen istediğinde çalışır; otomatik yükleme yoktur.
- Favicon'lar Google favicon servisinden gelir; sitenin kendi `/favicon.ico` dosyası yedektir.
- Fontlar Google Fonts üzerinden yüklenir. Uzantı başka bir sunucuya kullanıcı verisi göndermez.

## İzinler

- `sidePanel` — panel arayüzü (Chrome/Brave). Firefox `sidebar_action` kullanır.
- `contextMenus` — sağ tıkla ekleme.
- `storage` — kayıtlı siteler, klasörler, dil ve site başına görünüm modu.
- `tabs` — açık sekmeyi ekleme, sayfayı yeni sekmede açma.
- `webNavigation` — panel içinde tıklanan bağlantıları izleme.
- `declarativeNetRequestWithHostAccess` + `<all_urls>` — açık sekmede çerçeve
  başlıklarını kaldırma, site başına mobil `User-Agent` ayarlama. Kurallar
  sekme kimliği varsa o sekmeyle sınırlıdır.
- `script-src 'self'`; Google Fonts üzerinden Space Grotesk / Space Mono / Doto izinli.

## Sınırlar

- Siteler uzantı panelinin içinde iframe olarak açılır. Çerçeveyi engelleyen
  başlıklar (`X-Frame-Options`, `Content-Security-Policy`) açık sekmede o sitenin
  istekleri için kaldırılır. CSP başlığını kaldırmak, o yanıtlardaki site
  script kısıtlarını da kaldırır.
- Çerçeve kırıcı kullanan veya gömülmeyi algılayan siteler yine de açılmayı
  reddedebilir.
- Service worker ile sunulan siteler eski çerçeve başlıklarını koruyabilir;
  o yanıtlar her zaman düzeltilmez.
- Brave yan paneli istekleri sekme kimliği taşımadığı için çerçeve başlığı
  kuralları site alan adına göre uygulanır. Panel kapanınca, pencere değişince
  veya tarayıcı açılırken kaldırılır. URL kullanıcı bilgisi içeriyorsa site
  eklenmez; favicon isteğinde yalnızca origin kullanılır.
- Üçüncü taraf çerez kuralları ve `SameSite`, panelde giriş akışlarını bozabilir.
  O sayfalarda `SEKME`yi kullan.
- Mobil görünüm, ekran genişliği ve `User-Agent` taklididir; tam DevTools cihaz
  emülasyonu değildir. Sıkı bot kontrolü olan siteler farklı davranabilir.
- `MOBİL` görünümde `target="_blank"` ve `target="_top"` normal tarayıcı
  davranışını izler. Panelden açılan ve `opener` bilgisi taşıyan yeni sekmeler,
  ana sayfa isteği dahil mobil `User-Agent` alır. `opener` yoksa UA uygulanmaz.
- `chrome.sidePanel`, Chrome/Brave 114+ sürüm ister.
- Firefox'ta panel, tarayıcının sol kenar çubuğu (`sidebar_action`) olarak açılır;
  araç çubuğu simgesi ve `Alt+Shift+S` paneli açar. Firefox 115+ gerekir.
- DNR başlık değiştirme Firefox 113+, `storage.session` Firefox 115+ üzerinde çalışır.

---

## English

T-Sidebar is a Manifest V3 extension for Chrome, Brave, and Firefox. It keeps your frequent
sites in one side panel as favicons. Click a logo and the site opens inside the
same panel. No extra window, no window-in-window. Choose `PC` or `MOBILE` view
per site. Dark / OLED theme follows the Nothing design language.

**Features:** side-panel browsing, right-click add, folders and search, panel
history controls (`BACK` / `FWD` / `RELOAD` / `TAB`), JSON import and export,
Turkish / English UI, `Alt+Shift+S` shortcut.

**Install**

Chrome / Brave / Edge:

1. Open `chrome://extensions` (or `brave://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `Chrome-Unpacked` folder in this repository.

Firefox: open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select `Chrome-Unpacked/manifest.json`. Firefox 115+ is required. The panel uses Firefox's built-in sidebar instead of `chrome.sidePanel`.

Ready packages: [`T-Sidebar-v1.2.0-Chrome.zip`](release/T-Sidebar-v1.2.0-Chrome.zip) · [`T-Sidebar-v1.2.0-Firefox.xpi`](release/T-Sidebar-v1.2.0-Firefox.xpi) · [`T-Sidebar-v1.2.0-Source.zip`](release/T-Sidebar-v1.2.0-Source.zip).

**Layout:** `Chrome-Unpacked/` is the loadable extension. `release/` holds versioned packages. `src/` holds extension code, `icons/` the icons, `docs/images/` the screenshots, and `docs/design/` the logo drafts. `CHANGELOG.md` lists releases.

**Privacy:** site list, folders, and preferences stay in `chrome.storage.local`.
Favicons come from Google's favicon service; fonts from Google Fonts. No other
data is sent to a server. See **Permissions** and **Limits** above for details.

Screenshots above show the real panel and settings UI with sample data.

Developer: [taroxzen](https://github.com/taroxzen).
