-- Jalankan SEKALI di database (mis. Neon > SQL Editor) sebelum deploy versi ini.
-- PERHATIAN: data bukti transfer & nama pengirim lama terhapus permanen.
ALTER TABLE IF EXISTS "Transaction"
  DROP COLUMN IF EXISTS "proofImageUrl",
  DROP COLUMN IF EXISTS "senderName";
