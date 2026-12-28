# SÍENA Perfume — Toko Online (Next.js 14 + Prisma + SQLite)

Katalog, checkout, pembayaran manual (QRIS / transfer rekening pribadi), verifikasi admin, dan notifikasi WhatsApp + Email dalam satu proyek.

## Menjalankan (development)

```bash
npm install          # otomatis menjalankan `prisma generate`
npm run db:setup     # membuat prisma/dev.db + mengisi 4 produk & pengaturan awal
npm run dev          # http://localhost:3000
```

Perlu Node.js 20+. File `.env` sudah siap untuk lokal.

| Halaman | URL |
|---|---|
| Katalog | `/` |
| Detail produk | `/product/[id]` |
| Checkout | `/checkout` |
| Pembayaran | `/payment/INV-YYYYMMDD-XXXX` |
| Login admin | `/admin/login` |
| Dashboard / Pengaturan | `/admin/dashboard` · `/admin/settings` |

Login dev: `admin@siena.local` / `siena-admin-123` (ubah di `.env`).

Tanpa `WA_API_TOKEN` / `SMTP_*`, semua notifikasi dicetak rapi ke terminal (`console.log`) — cocok untuk uji alur.

## ⚠️ Sebelum dipakai sungguhan

1. **Rekening bank** di seed hanyalah placeholder → ganti di `/admin/settings` (QRIS sudah diisi dari gambar yang Anda berikan).
2. **Harga & stok** di `prisma/seed.ts` adalah contoh (Rp 99.000 / 50 pcs). Sesuaikan lalu `npm run db:studio`, atau ubah seed dan jalankan ulang setelah menghapus `prisma/dev.db`.
3. Ganti `ADMIN_PASSWORD` dan `SESSION_SECRET` (`openssl rand -hex 32`), set `APP_URL` ke domain asli, isi `ADMIN_WHATSAPP` & `ADMIN_NOTIFY_EMAIL`.

## Struktur

```
prisma/            schema.prisma, seed.ts, dev.db (dibuat saat setup)
public/uploads/    proofs/ (bukti transfer, nama UUID) · qris/
src/middleware.ts  lapisan 1: proteksi /admin/* & /api/admin/*
src/lib/
  adminAuth.ts     lapisan 2: validasi ulang sesi di tiap handler/halaman admin
  session.ts       token sesi HMAC-SHA256 (HttpOnly cookie `admin_session`, 8 jam)
  transactions.ts  releaseExpiredTransactions(), kode unik, nomor invoice
  notificationService.ts  WhatsApp (Fonnte/Wablas) + Nodemailer, fallback console
  upload.ts        validasi JPG/PNG/WEBP (ekstensi + magic bytes), maks 2MB, nama UUID
src/app/
  (public)/        layout bersih tanpa link admin · / · product/[id] · cart · checkout · payment/[invoice]
  (admin)/admin/   layout dengan navigasi + Logout · login · dashboard · settings
  api/             checkout · payment/[invoice]/confirm · admin/{login,logout,transactions,export,settings}
  uploads/[...path]  melayani file upload baru saat mode production
```

## Alur belanja pelanggan

`/` (katalog, tombol "+ Tambah ke Keranjang" + toast) → `/cart` (kelola keranjang) → `/checkout` (data pembeli & metode bayar) → `/payment/[invoice]`.

- Keranjang global di `src/context/CartContext.tsx` (`useCart`: `items`, `addToCart`, `updateQuantity`, `removeFromCart`, `clearCart`, `totalItems`, `subtotal`), disimpan di `localStorage` (`siena-cart-v2`) sebagai `{ productId, name, price, imageUrl, stock, quantity }`.
- Saat dimuat, isi keranjang disinkronkan dengan katalog server (harga/stok terbaru; produk yang habis/dihapus dibuang). Server tetap menghitung ulang harga saat checkout.
- Jumlah per produk dibatasi sisa stok dan maksimal 10 (sama dengan validasi `/api/checkout`).
- `/checkout` otomatis diarahkan ke `/cart` bila keranjang kosong; keranjang dikosongkan setelah pesanan berhasil.
- Gaya mengikuti pedoman Apple Design: header translusen (solid bila `prefers-reduced-transparency`), umpan balik instan saat ditekan, animasi dihormati `prefers-reduced-motion`.

## Catatan desain

- **Harga tidak dipercaya dari klien**: `/api/checkout` hanya menerima `productId` + `quantity`, harga dihitung ulang dari DB; stok dikurangi atomik di `prisma.$transaction`.
- **Kode unik** 001–999 dipilih acak dari kode yang tidak dipakai transaksi `pending`/`waiting_verification`. Total pendapatan di dashboard = jumlah `totalAmount` transaksi `paid` (termasuk kode unik).
- **Nomor invoice** memakai 4 karakter acak (bukan urut) supaya halaman pembayaran orang lain tidak mudah ditebak.
- **Stok** dikembalikan saat transaksi kedaluwarsa (60 menit) atau ditolak admin; keduanya idempotent (update bersyarat status).
- Transaksi `waiting_verification` tidak kedaluwarsa otomatis.
- Rate limit in-memory untuk login/checkout/konfirmasi (ganti Redis bila multi-instance).
- Bukti transfer disimpan di `public/uploads/proofs` sesuai spesifikasi: bisa diakses siapa pun yang tahu URL UUID-nya. Untuk produksi, pertimbangkan storage privat.

## Pindah ke PostgreSQL/MySQL

Ubah `provider` di `schema.prisma` + `DATABASE_URL`, lalu `npx prisma migrate dev`. Skema tidak memakai fitur khusus SQLite.

## Perintah

`npm run dev` · `build` · `start` · `db:push` · `db:seed` · `db:setup` · `db:studio` · `typecheck`

## Dashboard admin (baru)

| Halaman | URL |
|---|---|
| Dashboard (ringkasan, grafik, transaksi terakhir) | `/admin/dashboard` |
| Transaksi (verifikasi, ongkir, resi, export CSV) | `/admin/transactions` |
| Produk · Pengaturan | `/admin/products` · `/admin/settings` |

- Filter periode: **Hari Ini / 7 Hari / 1 Bulan / 3 Bulan / 1 Tahun**. Pendapatan = pesanan **Lunas** menurut tanggal bayar (WIB), sudah termasuk ongkir.
- Notifikasi pesanan baru: lonceng di pojok kanan atas (polling 15 detik), banner + bunyi singkat saat pesanan masuk, dan jumlah di judul tab.
- Etalase menampilkan "Terjual N" per produk (jumlah unit dari pesanan Lunas; disembunyikan jika 0).
