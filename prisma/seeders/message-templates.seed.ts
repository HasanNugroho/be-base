export const messageTemplates = [
  // OTP Verification Templates
  {
    type: 'otp_verification',
    channel: 'whatsapp',
    subject: null,
    content: `Halo {{name}},

Kode OTP Anda adalah: *{{code}}*

Kode ini berlaku selama {{expiry}} menit.
Jangan bagikan kode ini kepada siapapun.

Terima kasih,
LaundryNotez`,
    variables: ['name', 'code', 'expiry'],
    is_active: true,
  },
  {
    type: 'otp_verification',
    channel: 'email',
    subject: 'Kode Verifikasi OTP - LaundryNotez',
    content: `<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #4CAF50;">Verifikasi Akun Anda</h2>
    <p>Halo <strong>{{name}}</strong>,</p>
    <p>Terima kasih telah mendaftar di LaundryNotez. Gunakan kode OTP berikut untuk memverifikasi akun Anda:</p>
    <div style="background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
      {{code}}
    </div>
    <p>Kode ini berlaku selama <strong>{{expiry}} menit</strong>.</p>
    <p style="color: #d32f2f;">⚠️ Jangan bagikan kode ini kepada siapapun, termasuk tim LaundryNotez.</p>
    <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
    <p style="font-size: 12px; color: #777;">
      Jika Anda tidak melakukan pendaftaran, abaikan email ini.
    </p>
  </div>
</body>
</html>`,
    variables: ['name', 'code', 'expiry'],
    is_active: true,
  },
  {
    type: 'otp_verification',
    channel: 'sms',
    subject: null,
    content: 'Kode OTP LaundryNotez: {{code}}. Berlaku {{expiry}} menit. Jangan bagikan kode ini.',
    variables: ['code', 'expiry'],
    is_active: true,
  },

  // Welcome Templates
  {
    type: 'welcome',
    channel: 'whatsapp',
    subject: null,
    content: `Selamat datang di LaundryNotez, {{name}}! 🎉

Terima kasih telah bergabung dengan kami. Akun Anda telah berhasil diverifikasi.

Nikmati kemudahan layanan laundry profesional dengan LaundryNotez.

Salam hangat,
Tim LaundryNotez`,
    variables: ['name'],
    is_active: true,
  },
  {
    type: 'welcome',
    channel: 'email',
    subject: 'Selamat Datang di LaundryNotez! 🎉',
    content: `<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #4CAF50;">Selamat Datang, {{name}}! 🎉</h2>
    <p>Terima kasih telah bergabung dengan <strong>LaundryNotez</strong>.</p>
    <p>Akun Anda telah berhasil diverifikasi dan siap digunakan.</p>
    <div style="background-color: #f9f9f9; padding: 20px; border-left: 4px solid #4CAF50; margin: 20px 0;">
      <h3 style="margin-top: 0;">Apa yang bisa Anda lakukan?</h3>
      <ul>
        <li>Temukan layanan laundry terdekat</li>
        <li>Pesan layanan dengan mudah</li>
        <li>Lacak status pesanan Anda</li>
        <li>Dapatkan promo menarik</li>
      </ul>
    </div>
    <p>Jika ada pertanyaan, jangan ragu untuk menghubungi kami.</p>
    <p>Salam hangat,<br><strong>Tim LaundryNotez</strong></p>
  </div>
</body>
</html>`,
    variables: ['name'],
    is_active: true,
  },

  // Password Reset Templates
  {
    type: 'password_reset',
    channel: 'whatsapp',
    subject: null,
    content: `Halo {{name}},

Kami menerima permintaan untuk mereset password akun Anda.

Kode OTP reset password: *{{code}}*

Kode ini berlaku selama {{expiry}} jam.

Jika Anda tidak melakukan permintaan ini, abaikan pesan ini.

LaundryNotez`,
    variables: ['name', 'code', 'expiry'],
    is_active: true,
  },
  {
    type: 'password_reset',
    channel: 'email',
    subject: 'Reset Password - LaundryNotez',
    content: `<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #4CAF50;">Reset Password</h2>
    <p>Halo <strong>{{name}}</strong>,</p>
    <p>Kami menerima permintaan untuk mereset password akun Anda.</p>
    <p>Gunakan kode OTP berikut untuk mereset password:</p>
    <div style="background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 20px 0;">
      {{code}}
    </div>
    <p>Kode ini berlaku selama <strong>{{expiry}} jam</strong>.</p>
    <p style="color: #d32f2f;">⚠️ Jika Anda tidak melakukan permintaan ini, abaikan email ini dan password Anda tetap aman.</p>
    <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
    <p style="font-size: 12px; color: #777;">
      Email ini dikirim secara otomatis, mohon tidak membalas.
    </p>
  </div>
</body>
</html>`,
    variables: ['name', 'code', 'expiry'],
    is_active: true,
  },

  // Phone Change Verification Templates
  {
    type: 'phone_change_verification',
    channel: 'whatsapp',
    subject: null,
    content: `Halo {{name}},

Kami menerima permintaan untuk mengganti nomor HP Anda ke: *{{new_phone}}*

Kode OTP verifikasi: *{{code}}*

Kode ini berlaku selama {{expiry}} menit.

Jika Anda tidak melakukan permintaan ini, abaikan pesan ini.

LaundryNotez`,
    variables: ['name', 'new_phone', 'code', 'expiry'],
    is_active: true,
  },
  {
    type: 'phone_change_verification',
    channel: 'email',
    subject: 'Verifikasi Perubahan Nomor HP - LaundryNotez',
    content: `<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #4CAF50;">Verifikasi Perubahan Nomor HP</h2>
    <p>Halo <strong>{{name}}</strong>,</p>
    <p>Kami menerima permintaan untuk mengganti nomor HP Anda ke:</p>
    <div style="background-color: #f9f9f9; padding: 15px; text-align: center; margin: 20px 0;">
      <strong>{{new_phone}}</strong>
    </div>
    <p>Gunakan kode OTP berikut untuk memverifikasi perubahan:</p>
    <div style="background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 20px 0;">
      {{code}}
    </div>
    <p>Kode ini berlaku selama <strong>{{expiry}} menit</strong>.</p>
    <p style="color: #d32f2f;">⚠️ Jika Anda tidak melakukan permintaan ini, abaikan email ini dan nomor HP Anda tetap aman.</p>
    <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
    <p style="font-size: 12px; color: #777;">
      Email ini dikirim secara otomatis, mohon tidak membalas.
    </p>
  </div>
</body>
</html>`,
    variables: ['name', 'new_phone', 'code', 'expiry'],
    is_active: true,
  },
  {
    type: 'phone_change_verification',
    channel: 'sms',
    subject: null,
    content: 'LaundryNotez: Kode verifikasi ganti nomor HP ke {{new_phone}}: {{code}}. Berlaku {{expiry}} menit.',
    variables: ['new_phone', 'code', 'expiry'],
    is_active: true,
  },

  // Merchant Approved Templates
  {
    type: 'merchant_approved',
    channel: 'whatsapp',
    subject: null,
    content: `Selamat {{name}}! 🎉

Pengajuan merchant Anda telah *DISETUJUI*.

Nama Bisnis: {{business_name}}
Tanggal Persetujuan: {{approved_at}}

Anda sekarang dapat mulai mengelola layanan laundry Anda di platform LaundryNotez.

Terima kasih,
Tim LaundryNotez`,
    variables: ['name', 'business_name', 'approved_at'],
    is_active: true,
  },
  {
    type: 'merchant_approved',
    channel: 'email',
    subject: 'Pengajuan Merchant Disetujui - LaundryNotez',
    content: `<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #4CAF50;">Selamat! Pengajuan Anda Disetujui 🎉</h2>
    <p>Halo <strong>{{name}}</strong>,</p>
    <p>Kami dengan senang hati memberitahukan bahwa pengajuan merchant Anda telah <strong style="color: #4CAF50;">DISETUJUI</strong>.</p>
    <div style="background-color: #f9f9f9; padding: 20px; border-left: 4px solid #4CAF50; margin: 20px 0;">
      <p><strong>Nama Bisnis:</strong> {{business_name}}</p>
      <p><strong>Tanggal Persetujuan:</strong> {{approved_at}}</p>
    </div>
    <p>Anda sekarang dapat mulai mengelola layanan laundry Anda di platform LaundryNotez.</p>
    <p>Salam sukses,<br><strong>Tim LaundryNotez</strong></p>
  </div>
</body>
</html>`,
    variables: ['name', 'business_name', 'approved_at'],
    is_active: true,
  },

  // Merchant Rejected Templates
  {
    type: 'merchant_rejected',
    channel: 'whatsapp',
    subject: null,
    content: `Halo {{name}},

Mohon maaf, pengajuan merchant Anda untuk *{{business_name}}* tidak dapat kami setujui saat ini.

Alasan: {{reason}}

Anda dapat mengajukan kembali setelah melengkapi persyaratan yang diperlukan.

Terima kasih,
Tim LaundryNotez`,
    variables: ['name', 'business_name', 'reason'],
    is_active: true,
  },
  {
    type: 'merchant_rejected',
    channel: 'email',
    subject: 'Pengajuan Merchant - LaundryNotez',
    content: `<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #FF9800;">Pemberitahuan Pengajuan Merchant</h2>
    <p>Halo <strong>{{name}}</strong>,</p>
    <p>Terima kasih atas minat Anda untuk bergabung sebagai merchant di LaundryNotez.</p>
    <p>Mohon maaf, pengajuan merchant Anda untuk <strong>{{business_name}}</strong> tidak dapat kami setujui saat ini.</p>
    <div style="background-color: #fff3e0; padding: 20px; border-left: 4px solid #FF9800; margin: 20px 0;">
      <p><strong>Alasan:</strong></p>
      <p>{{reason}}</p>
    </div>
    <p>Anda dapat mengajukan kembali setelah melengkapi persyaratan yang diperlukan.</p>
    <p>Jika ada pertanyaan, silakan hubungi tim support kami.</p>
    <p>Terima kasih,<br><strong>Tim LaundryNotez</strong></p>
  </div>
</body>
</html>`,
    variables: ['name', 'business_name', 'reason'],
    is_active: true,
  },
];
