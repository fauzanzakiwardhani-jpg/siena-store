import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ⚠️ Harga & stok di bawah hanyalah contoh. Ubah sesuai harga asli,
// lalu jalankan ulang `npm run db:seed` (atau edit lewat `npm run db:studio`).
const PRODUCTS = [
  {
    id: 1,
    name: 'SÍENA Presence',
    description: 'Leave Your Presence Behind — Fresh, clean, citrus, amber woody. Eau de Parfum 50 ml.',
    price: 99000,
    stock: 50,
    imageUrl: '/products/presence.webp',
  },
  {
    id: 2,
    name: 'SÍENA Impression',
    description: 'Make Every Moment Memorable — Fruity, sweet, warm, woody. Eau de Parfum 50 ml.',
    price: 99000,
    stock: 50,
    imageUrl: '/products/impression.webp',
  },
  {
    id: 3,
    name: 'SÍENA Love Touch',
    description: 'A Love That Lingers — Floral, sweet, soft, musky, sensual. Eau de Parfum 50 ml.',
    price: 99000,
    stock: 50,
    imageUrl: '/products/love-touch.webp',
  },
  {
    id: 4,
    name: 'SÍENA Blue Lagoon',
    description: 'A Fresh Escape, Beyond The Ordinary — Fresh, fruity, citrus, aquatic. Eau de Parfum 50 ml.',
    price: 99000,
    stock: 50,
    imageUrl: '/products/blue-lagoon.webp',
  },
];

async function main() {
  for (const p of PRODUCTS) {
    // `update: {}` → seed ulang tidak menimpa harga/stok yang sudah Anda ubah
    await prisma.product.upsert({ where: { id: p.id }, update: {}, create: p });
  }

  // ⚠️ Data rekening di bawah adalah PLACEHOLDER. Ganti lewat /admin/settings.
  await prisma.paymentSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      bankName: 'BCA',
      accountNumber: '0000000000',
      accountHolder: 'NAMA PEMILIK REKENING',
      qrisImageUrl: '/uploads/qris/default-qris.jpeg',
    },
  });

  console.log('✔ Seed selesai: 4 produk SÍENA + pengaturan pembayaran awal.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
