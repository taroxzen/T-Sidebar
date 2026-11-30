# Değişiklik kaydı / Changelog

## 1.2.0

- YouTube ve benzeri sitelerde başlık kaldırma kuralı iframe yüklenmeden önce uygulanıyor.
- Brave tespiti eklendi; diğer tarayıcılarda kurallar sekme kimliğiyle sınırlı.
- Panel gizlenince, pencere değişince veya tarayıcı açılırken geçici DNR kuralları temizleniyor.
- iframe izinleri daraltıldı; kamera, mikrofon, konum ve clipboard-write kaldırıldı.
- YouTube oynatma uyumluluğu için `encrypted-media`, `picture-in-picture`, `autoplay` ve `allowfullscreen` eklendi.
- Favicon isteğinde yalnızca site origin'i gönderiliyor; URL kullanıcı bilgisi reddediliyor.
- DNR kuralları artık yalnızca güvenilir uzantı mesajlarıyla kuruluyor.
- İçe aktarılan site ve klasör kimlikleri doğrulanıyor.
- Güvenlik ve izin dokümanları güncellendi.

## 1.1.0

- Brave yan panelinde YouTube ve benzeri sitelerin açılmaması düzeltildi.
- Çerçeve başlığı kaldırma kuralları sekme kimliğine bağlı olmadan çalışıyor.
- `X-Frame-Options`, CSP ve report-only CSP başlıkları birlikte kaldırılıyor.
- `www` ve kök alan adları için yönlendirme uyumluluğu eklendi.
- Mobil görünüm User-Agent kuralı Brave yan panelinde de uygulanıyor.
- Panel kapanınca geçici DNR kuralları temizleniyor.

## 1.0.0

- İlk kararlı sürüm.
- Chrome, Brave ve Firefox için yan panel uzantısı.
- Klasörler, arama, site başına `PC` / `MOBİL` görünüm.
- Panel içi gezinme: `GERİ`, `İLERİ`, `YENİLE`, `SEKME`.
- JSON içe / dışa aktarma.
- Türkçe / İngilizce arayüz, koyu ve OLED tema.
- `Alt+Shift+S` kısayolu.
- `Chrome-Unpacked/` ve sürüm paketleri eklendi.
