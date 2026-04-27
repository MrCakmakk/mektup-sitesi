# ✉️ Gelecekteki "Ben"e Mektup

**Munzur Üniversitesi Psikoloji Topluluğu** etkinlik sitesi.

Kullanıcılar kendilerine mektup yazar → 1 yıl sonra otomatik olarak e-postalarına gönderilir.

---

## 🚀 Kurulum

### 1. Dosyaları indir ve bağımlılıkları kur

```bash
npm install
```

### 2. E-posta ayarlarını yap

`.env.example` dosyasını kopyala ve düzenle:

```bash
cp .env.example .env
```

`.env` dosyasını aç ve doldur:

```
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=senin@gmail.com
MAIL_PASS=uygulama_sifren
MAIL_FROM=Gelecekteki "Ben"e Mektup <senin@gmail.com>
PORT=3000
```

### 3. Gmail için Uygulama Şifresi oluştur

1. Google Hesabı → **Güvenlik** → **2 Adımlı Doğrulama**'yı aç
2. **Uygulama şifreleri** → "Mail" seç → Şifreyi kopyala
3. `MAIL_PASS` olarak yapıştır (normal Gmail şifren değil!)

### 4. Sunucuyu başlat

```bash
node server.js
```

Tarayıcıda aç: **http://localhost:3000**

---

## 📋 Özellikler

- ✅ Mektup yazma ve kaydetme (JSON dosyasında saklanır)
- ✅ Onay e-postası anında gönderilir
- ✅ Her gün saat **09:00**'da bekleyen mektuplar kontrol edilir
- ✅ 1 yıl dolduğunda otomatik e-posta gönderilir
- ✅ Ziyaretçi istatistiği (kaç mektup yazıldı)
- ✅ Mobil uyumlu tasarım

---

## 🌐 Yayına Alma (Ücretsiz Seçenekler)

### Railway.app (Önerilen)
1. https://railway.app adresine git
2. GitHub'a yükle → Railway'de "Deploy from GitHub"
3. Environment variables'a `.env` içeriğini ekle
4. Ücretsiz 500 saat/ay

### Render.com
1. https://render.com → New Web Service
2. GitHub repo bağla
3. Start command: `node server.js`
4. Environment variables ekle

### Heroku
```bash
heroku create
heroku config:set MAIL_USER=... MAIL_PASS=...
git push heroku main
```

---

## 📁 Dosya Yapısı

```
mektup-sitesi/
├── server.js          ← Express sunucusu + cron job
├── public/
│   └── index.html     ← Frontend (tüm tasarım burada)
├── data/
│   └── letters.json   ← Mektuplar burada saklanır (otomatik oluşur)
├── .env               ← E-posta ayarların (gizli tut!)
├── .env.example       ← Örnek ayar dosyası
└── package.json
```

---

## ⚠️ Notlar

- `data/letters.json` dosyasını **yedekle** — tüm mektuplar burada
- Sunucu kapanırsa cron job da durur — sürekli çalışan bir hosting gerekli
- `data/` klasörünü `.gitignore`'a ekle (gizlilik için)
