import QRCode from 'qrcode';

function crc16Ccitt(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Mengubah string QRIS statis menjadi QRIS dinamis dengan nominal otomatis (Tag 54).
 */
export function buildDynamicQrisPayload(staticPayload: string, amount: number): string | null {
  const raw = staticPayload.trim();
  if (!raw.startsWith('000201')) return null;

  // Hapus Tag 63 (CRC16) di akhir payload jika ada
  const crcIdx = raw.lastIndexOf('6304');
  let body = crcIdx !== -1 ? raw.slice(0, crcIdx) : raw;

  // Ubah Point of Initiation Method dari 010211 (statis) -> 010212 (dinamis)
  body = body.replace('010211', '010212');

  // Hapus Tag 54 lama jika sudah ada
  body = body.replace(/54\d{2}\d+/, '');

  // Sisipkan Tag 54 (nominal bulat Rupiah) sebelum Tag 58 (Country Code "5802ID")
  const amountStr = String(Math.round(amount));
  const tag54 = `54${String(amountStr.length).padStart(2, '0')}${amountStr}`;

  const countryIdx = body.indexOf('5802ID');
  if (countryIdx !== -1) {
    body = body.slice(0, countryIdx) + tag54 + body.slice(countryIdx);
  } else {
    body += tag54;
  }

  const withCrcPrefix = `${body}6304`;
  return `${withCrcPrefix}${crc16Ccitt(withCrcPrefix)}`;
}

export async function generateDynamicQrisDataUrl(staticPayload: string | null | undefined, amount: number): Promise<string | null> {
  if (!staticPayload) return null;
  const dynamicStr = buildDynamicQrisPayload(staticPayload, amount);
  if (!dynamicStr) return null;
  return QRCode.toDataURL(dynamicStr, {
    width: 480,
    margin: 2,
    errorCorrectionLevel: 'M',
  });
}
