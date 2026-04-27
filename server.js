require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const cron = require('node-cron');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const { LowSync } = require('lowdb');
const { JSONFileSync } = require('lowdb/node');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── VERİTABANI KURULUMU ───────────────────────────────────────────────────
const dbFile = path.join(__dirname, 'data', 'letters.json');
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'));
}
const db = new LowSync(new JSONFileSync(dbFile), { letters: [], stats: { total: 0, sent: 0 } });
db.read();
if (!db.data.letters) db.data.letters = [];
if (!db.data.stats) db.data.stats = { total: 0, sent: 0 };
db.write();

// ─── E-POSTA TRANSPORTER ──────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.MAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
  tls: { rejectUnauthorized: false }
});

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ─── E-POSTA HTML ŞABLONU ─────────────────────────────────────────────────
function buildEmailHTML(letter) {
  const writtenDate = new Date(letter.writtenAt).toLocaleDateString('tr-TR', {
    day: 'numeric', month: 'long', year: 'numeric'
  });
  const escapedLetter = letter.content
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Gelecekteki "Ben"e Mektup</title>
</head>
<body style="margin:0;padding:0;background:#0D0D0D;font-family:'Georgia',serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0D0D0D;padding:40px 20px;">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

      <!-- BAŞLIK -->
      <tr>
        <td align="center" style="padding-bottom:32px;">
          <p style="font-family:'Georgia',serif;font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#8B1A1A;margin:0 0 8px;">
            #munüpsk · Munzur Üniversitesi Psikoloji Topluluğu
          </p>
          <h1 style="font-family:'Georgia',serif;font-size:32px;color:#F5EDD8;margin:0;font-weight:400;">
            Gelecekteki <em style="color:#B22222;">"Ben"</em>e
          </h1>
          <p style="font-family:'Georgia',serif;font-size:14px;color:rgba(245,237,216,0.5);margin:8px 0 0;letter-spacing:1px;">
            1 yıl önce kendin yazdı. Bugün sana ulaşıyor.
          </p>
        </td>
      </tr>

      <!-- MEKTUP KAĞIDI -->
      <tr>
        <td>
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#FAF4E6;border-radius:4px;overflow:hidden;">
            <!-- Kırmızı üst bant -->
            <tr>
              <td style="background:#8B1A1A;padding:16px 40px;">
                <p style="margin:0;font-family:'Georgia',serif;font-size:13px;color:rgba(245,237,216,0.8);letter-spacing:2px;text-transform:uppercase;">
                  📅 ${writtenDate} tarihinde yazıldı
                </p>
              </td>
            </tr>
            <!-- İçerik -->
            <tr>
              <td style="padding:40px 48px;">
                <p style="font-family:'Georgia',serif;font-size:20px;color:#3D2020;margin:0 0 24px;font-style:italic;">
                  Sevgili ${letter.name},
                </p>
                <div style="font-family:'Georgia',serif;font-size:16px;line-height:1.8;color:#1A0A0A;border-left:3px solid #B22222;padding-left:20px;margin-bottom:32px;">
                  ${escapedLetter}
                </div>
                <p style="font-family:'Georgia',serif;font-size:15px;color:#8B1A1A;font-style:italic;margin:0;">
                  — Geçmişteki sen, ${writtenDate}
                </p>
              </td>
            </tr>
            <!-- Kırmızı alt bant (zarf) -->
            <tr>
              <td style="background:#8B1A1A;padding:20px 40px;text-align:center;">
                <p style="margin:0;font-family:'Georgia',serif;font-size:13px;color:rgba(245,237,216,0.7);">
                  ♥ &nbsp; Bu mektup 1 yıl boyunca seni bekledi &nbsp; ♥
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- ALT BİLGİ -->
      <tr>
        <td align="center" style="padding-top:32px;">
          <p style="font-family:'Georgia',serif;font-size:12px;color:rgba(245,237,216,0.3);margin:0;">
            Ψ &nbsp; Munzur Üniversitesi Psikoloji Topluluğu &nbsp; Ψ
          </p>
        </td>
      </tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

// ─── API ROUTES ───────────────────────────────────────────────────────────

// Mektup kaydet
app.post('/api/mektup', async (req, res) => {
  const { name, email, content, years } = req.body;
  const deliveryYears = (years === 5) ? 5 : 1; // default 1 year

  if (!name || !email || !content) {
    return res.status(400).json({ error: 'Tüm alanları doldurun.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Geçerli bir e-posta girin.' });
  }
  if (content.trim().length < 10) {
    return res.status(400).json({ error: 'Mektup çok kısa.' });
  }
  if (content.length > 10000) {
    return res.status(400).json({ error: 'Mektup çok uzun (max 10.000 karakter).' });
  }

  const now = new Date();
  const sendAt = new Date(now);
  sendAt.setFullYear(sendAt.getFullYear() + deliveryYears);

  const letter = {
    id: uuidv4(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    content: content.trim(),
    writtenAt: now.toISOString(),
    sendAt: sendAt.toISOString(),
    sent: false
  };

  db.read();
  db.data.letters.push(letter);
  db.data.stats.total = (db.data.stats.total || 0) + 1;
  db.write();

  // Onay e-postası gönder
  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM || `"Gelecekteki Bene Mektup" <${process.env.MAIL_USER}>`,
      to: email,
      subject: '✉️ Mektubun mühürlendi — 1 yıl sonra sana gelecek',
      html: `<!DOCTYPE html>
<html lang="tr">
<head><meta charset="UTF-8"></head>
<body style="background:#0D0D0D;padding:40px 20px;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;">
        <tr><td style="background:#8B1A1A;padding:28px 40px;border-radius:4px 4px 0 0;text-align:center;">
          <h2 style="color:#FAF4E6;margin:0;font-size:22px;font-weight:400;">
            Mektubun mühürlendi, ${name}! ♥
          </h2>
        </td></tr>
        <tr><td style="background:#FAF4E6;padding:36px 40px;">
          <p style="color:#1A0A0A;font-size:16px;line-height:1.7;margin:0 0 20px;">
            Mektubun güvenle saklandı. <strong>${sendAt.toLocaleDateString('tr-TR', { day:'numeric', month:'long', year:'numeric' })}</strong> tarihinde bu e-posta adresine iletilecek.
          </p>
          <p style="color:#8B1A1A;font-size:14px;font-style:italic;margin:0;">
            O güne kadar kendinle kal. 🌹
          </p>
        </td></tr>
        <tr><td style="background:#8B1A1A;padding:16px 40px;border-radius:0 0 4px 4px;text-align:center;">
          <p style="color:rgba(245,237,216,0.6);font-size:12px;margin:0;letter-spacing:1px;">
            Ψ Munzur Üniversitesi Psikoloji Topluluğu Ψ
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
    });
  } catch (mailErr) {
    console.error('Onay e-postası gönderilemedi:', mailErr.message);
    // Mektubu yine de kaydettik, sadece onay gitmedi
  }

  const sendAtFormatted = sendAt.toLocaleDateString('tr-TR', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  res.json({
    success: true,
    message: `Mektubun mühürlendi! ${sendAtFormatted} tarihinde ${email} adresine gönderilecek.`,
    sendAt: sendAt.toISOString()
  });
});

// İstatistikler
app.get('/api/stats', (req, res) => {
  db.read();
  const total = db.data.letters.length;
  const sent = db.data.letters.filter(l => l.sent).length;
  const pending = total - sent;
  res.json({ total, sent, pending });
});

// ─── CRON: Her gün gece yarısı bekleyen mektupları kontrol et ─────────────
cron.schedule('0 9 * * *', async () => {
  console.log('[CRON] Gönderilecek mektuplar kontrol ediliyor...');
  db.read();
  const now = new Date();
  const pending = db.data.letters.filter(l => !l.sent && new Date(l.sendAt) <= now);

  console.log(`[CRON] ${pending.length} mektup gönderilecek.`);

  for (const letter of pending) {
    try {
      await transporter.sendMail({
        from: process.env.MAIL_FROM || `"Gelecekteki Bene Mektup" <${process.env.MAIL_USER}>`,
        to: letter.email,
        subject: `✉️ ${letter.name}, 1 yıl önce kendine yazdın...`,
        html: buildEmailHTML(letter)
      });

      // İşaretle
      const idx = db.data.letters.findIndex(l => l.id === letter.id);
      if (idx !== -1) {
        db.data.letters[idx].sent = true;
        db.data.letters[idx].sentAt = now.toISOString();
      }
      db.data.stats.sent = (db.data.stats.sent || 0) + 1;
      db.write();

      console.log(`[CRON] ✓ Gönderildi: ${letter.email}`);
    } catch (err) {
      console.error(`[CRON] ✗ Hata (${letter.email}):`, err.message);
    }
  }
});

// ─── SUNUCU BAŞLAT ────────────────────────────────────────────────────────
app.listen(PORT, "0.0.0.0", () => {
  console.log(`\n✉️  Gelecekteki "Ben"e Mektup sunucusu çalışıyor`);
  console.log(`   http://localhost:${PORT}\n`);
  console.log(`   Cron job: Her gün saat 09:00'da mektuplar kontrol edilecek.`);
});
