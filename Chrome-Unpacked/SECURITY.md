# Güvenlik Politikası / Security Policy

## Desteklenen sürümler / Supported versions

| Sürüm / Version | Destek / Supported |
| --- | --- |
| 1.2.x | Evet / Yes |
| 1.1.x | Evet / Yes |
| 1.0.x | Evet / Yes |
| 1.0 öncesi / Before 1.0 | Hayır / No |

## Güvenlik açığı bildirme / Reporting a vulnerability

Güvenlik açığını herkese açık `Issue` olarak paylaşma. **Do not open a public issue.**

Depo **Security → Report a vulnerability** (özel bildirim / private vulnerability reporting) üzerinden bildirim gönder. Açıklamada şunları ekle:

- Etkilenen sürüm ve tarayıcı / affected version and browser
- Yeniden üretme adımları / reproduction steps
- Olası etki / potential impact

İlk yanıt hedefi 7 gün. Doğrulanmış açıklar için düzeltme ve sürüm yayınlanır.
We aim to acknowledge reports within 7 days. Confirmed issues get a fix and a release.

## Güvenlik modeli / Security model

- Veriler `chrome.storage.local` alanında, cihazda tutulur. / Site list, folders and preferences stay in local extension storage.
- Favicon istekleri Google favicon servisine, fontlar Google Fonts'a gider. Google'a yalnızca sitenin origin'i gönderilir; path, query ve URL kullanıcı bilgisi gönderilmez. / Favicons come from Google's favicon service and fonts from Google Fonts. Only the site origin is sent to Google; path, query and URL credentials are never sent. No other user data is sent to a server.
- Sayfa içeriği CSP ile sınırlıdır: `script-src 'self'`. / Extension pages use a restrictive CSP (`script-src 'self'`).
- `<all_urls>` izni, panelde açılan siteler için yalnızca başlık düzenleme ve mobil `User-Agent` ayarında kullanılır. Sekme kimliği varsa kurallar o sekmeyle sınırlıdır. / `<all_urls>` is used only for header modification and per-site mobile `User-Agent` overrides. Rules are scoped to the tab when a tab id is available.
- Brave yan paneli istekleri sekme kimliği taşımadığı için alan adı temelli kurallar yalnızca panel açıkken tutulur; panel kapanınca, pencere değişince veya tarayıcı açılırken silinir. / Brave side-panel requests carry no tab id, so domain-based rules stay active only while the panel is open and are removed on close, window change or browser startup.

## Kapsam dışı / Out of scope

- Sitelerin `X-Frame-Options` / CSP başlıklarını kaldırma, panel içi gömme için tasarım gereğidir ve sekme kimliği varsa aktif sekmeyle sınırlıdır.
- Gömmeyi reddeden siteler ve üçüncü taraf çerez kısıtları bilinen tarayıcı sınırlarıdır.
- Kullanıcının elle yüklediği kötü amaçlı uzantılar veya zararlı siteler bu projenin kapsamı dışındadır.
