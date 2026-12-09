import nodemailer from 'nodemailer';
import { formatRupiah, formatDateTime, padCode } from './format';
import { METHOD_LABEL, type PaymentMethod } from './constants';

/* ──────────────────────────────────────────────────────────
 * Data minimal yang dibutuhkan template notifikasi
 * ────────────────────────────────────────────────────────── */
export interface NotifyTx {
  invoiceNumber: string;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  subtotal: number;
  uniqueCode: number;
  totalAmount: number;
  paymentMethod: string;
  senderName?: string | null;
  rejectionReason?: string | null;
  expiredAt: Date | string;
  items: { name: string; quantity: number; priceAtPurchase: number }[];
}

const appUrl = () => (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
const methodLabel = (m: string) => METHOD_LABEL[m as PaymentMethod] ?? m;
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ──────────────────────────────────────────────────────────
 * Channel: WhatsApp (Fonnte / Wablas) — fallback console.log
 * ────────────────────────────────────────────────────────── */
export async function sendWhatsApp(to: string, message: string): Promise<boolean> {
  const token = process.env.WA_API_TOKEN;
  if (!token) {
    console.log(`\n┌─ [WA · fallback] → ${to}\n${message.split('\n').map((l) => '│ ' + l).join('\n')}\n└─────────────\n`);
    return false;
  }
  const provider = (process.env.WA_PROVIDER ?? 'fonnte').toLowerCase();
  const url =
    process.env.WA_API_URL ?? (provider === 'fonnte' ? 'https://api.fonnte.com/send' : '');
  if (!url) {
    console.error('[WA] WA_API_URL belum diset.');
    return false;
  }
  try {
    let res: Response;
    if (provider === 'wablas') {
      res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: to, message }),
        signal: AbortSignal.timeout(10000),
      });
    } else {
      const form = new FormData();
      form.append('target', to);
      form.append('message', message);
      form.append('countryCode', '62');
      res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: token },
        body: form,
        signal: AbortSignal.timeout(10000),
      });
    }
    const text = await res.text();
    let failed = !res.ok;
    try {
      const j = JSON.parse(text);
      if (j && (j.status === false || j.status === 'false')) failed = true;
    } catch {
      /* respon non-JSON */
    }
    if (failed) {
      console.error(`[WA] gagal kirim ke ${to}: ${res.status} ${text.slice(0, 200)}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[WA] error:', e);
    return false;
  }
}

/* ──────────────────────────────────────────────────────────
 * Channel: Email (Nodemailer SMTP) — fallback console.log
 * ────────────────────────────────────────────────────────── */
let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  if (!host || !user) return null;
  transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: String(process.env.SMTP_SECURE ?? 'false') === 'true',
    auth: { user, pass: process.env.SMTP_PASS ?? '' },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  });
  return transporter;
}

export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<boolean> {
  const t = getTransporter();
  if (!t) {
    console.log(`\n┌─ [EMAIL · fallback] → ${to}\n│ Subjek: ${subject}\n${text.split('\n').map((l) => '│ ' + l).join('\n')}\n└─────────────\n`);
    return false;
  }
  try {
    await t.sendMail({
      from: process.env.EMAIL_FROM ?? process.env.SMTP_USER,
      to,
      subject,
      html,
      text,
    });
    return true;
  } catch (e) {
    console.error('[EMAIL] error:', e);
    return false;
  }
}

/* ──────────────────────────────────────────────────────────
 * Template email
 * ────────────────────────────────────────────────────────── */
function emailLayout(title: string, inner: string, cta?: { label: string; url: string }) {
  return `<!doctype html><html lang="id"><body style="margin:0;background:#f2f2f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#1d1d1f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:520px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td style="padding:24px 28px;border-bottom:1px solid #eee;font-size:13px;letter-spacing:.14em;font-weight:600">SÍENA PERFUME</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.3">${esc(title)}</h1>
${inner}
${cta ? `<p style="margin:28px 0 0"><a href="${esc(cta.url)}" style="display:inline-block;background:#1d1d1f;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:14px">${esc(cta.label)}</a></p>` : ''}
</td></tr>
<tr><td style="padding:16px 28px;background:#fafafa;font-size:12px;color:#6e6e73">Email otomatis dari SÍENA Perfume. Mohon tidak membalas email ini.</td></tr>
</table></td></tr></table></body></html>`;
}

function itemsTable(tx: NotifyTx) {
  const rows = tx.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0">${esc(i.name)} × ${i.quantity}</td><td align="right" style="padding:6px 0">${formatRupiah(i.priceAtPurchase * i.quantity)}</td></tr>`
    )
    .join('');
  return `<table role="presentation" width="100%" style="font-size:14px;border-collapse:collapse">
${rows}
<tr><td style="padding:6px 0;color:#6e6e73">Kode unik</td><td align="right" style="padding:6px 0;color:#6e6e73">${padCode(tx.uniqueCode)}</td></tr>
<tr><td style="padding:10px 0;border-top:1px solid #eee;font-weight:600">Total bayar</td><td align="right" style="padding:10px 0;border-top:1px solid #eee;font-weight:700;font-size:16px">${formatRupiah(tx.totalAmount)}</td></tr>
</table>`;
}

const itemsText = (tx: NotifyTx) =>
  tx.items.map((i) => `• ${i.name} × ${i.quantity} = ${formatRupiah(i.priceAtPurchase * i.quantity)}`).join('\n');

async function safeAll(jobs: Promise<unknown>[]) {
  await Promise.allSettled(jobs);
}

/* ──────────────────────────────────────────────────────────
 * Trigger 1 — Checkout dibuat → pembeli
 * ────────────────────────────────────────────────────────── */
export async function notifyCheckoutCreated(tx: NotifyTx): Promise<void> {
  const link = `${appUrl()}/payment/${tx.invoiceNumber}`;
  const wa =
    `Halo *${tx.customerName}*, terima kasih sudah memesan di *SÍENA Perfume* 🤍\n\n` +
    `Invoice: *${tx.invoiceNumber}*\n${itemsText(tx)}\n\n` +
    `Subtotal: ${formatRupiah(tx.subtotal)}\nKode unik: *${padCode(tx.uniqueCode)}*\n` +
    `*Total bayar: ${formatRupiah(tx.totalAmount)}*\n` +
    `Metode: ${methodLabel(tx.paymentMethod)}\n\n` +
    `⚠️ Transfer *tepat sesuai nominal di atas* (termasuk kode unik) sebelum ${formatDateTime(tx.expiredAt)} WIB.\n\n` +
    `Instruksi pembayaran & konfirmasi:\n${link}`;

  const html = emailLayout(
    'Pesanan Anda berhasil dibuat',
    `<p style="margin:0 0 16px;font-size:14px;line-height:1.6">Halo <b>${esc(tx.customerName)}</b>, terima kasih sudah memesan. Selesaikan pembayaran sebelum <b>${esc(formatDateTime(tx.expiredAt))} WIB</b>.</p>
<p style="margin:0 0 16px;font-size:13px;color:#6e6e73">Invoice <b style="color:#1d1d1f">${esc(tx.invoiceNumber)}</b> · ${esc(methodLabel(tx.paymentMethod))}</p>
${itemsTable(tx)}
<p style="margin:16px 0 0;font-size:13px;line-height:1.6;background:#fff8e6;border-radius:10px;padding:12px 14px">Transfer <b>tepat sesuai total</b> termasuk 3 digit kode unik (<b>${padCode(tx.uniqueCode)}</b>) agar pembayaran dapat diverifikasi.</p>`,
    { label: 'Buka Halaman Pembayaran', url: link }
  );
  const text = wa.replace(/\*/g, '');

  await safeAll([
    sendWhatsApp(tx.customerWhatsapp, wa),
    sendEmail(tx.customerEmail, `Tagihan ${tx.invoiceNumber} — SÍENA Perfume`, html, text),
  ]);
}

/* ──────────────────────────────────────────────────────────
 * Trigger 2 — Bukti bayar diunggah → admin
 * ────────────────────────────────────────────────────────── */
export async function notifyProofUploaded(tx: NotifyTx): Promise<void> {
  const link = `${appUrl()}/admin/dashboard?invoice=${encodeURIComponent(tx.invoiceNumber)}`;
  const adminWa = process.env.ADMIN_WHATSAPP;
  const adminMail = process.env.ADMIN_NOTIFY_EMAIL ?? process.env.ADMIN_EMAIL;

  const wa =
    `🔔 *Bukti bayar baru — perlu verifikasi*\n\n` +
    `Invoice: *${tx.invoiceNumber}*\nPembeli: ${tx.customerName}\nNama pengirim: *${tx.senderName ?? '-'}*\n` +
    `Nominal: *${formatRupiah(tx.totalAmount)}* (kode unik ${padCode(tx.uniqueCode)})\n` +
    `Metode: ${methodLabel(tx.paymentMethod)}\n\nVerifikasi di dashboard:\n${link}`;

  const html = emailLayout(
    'Bukti pembayaran baru perlu diverifikasi',
    `<table role="presentation" width="100%" style="font-size:14px;line-height:1.7">
<tr><td style="color:#6e6e73;width:130px">Invoice</td><td><b>${esc(tx.invoiceNumber)}</b></td></tr>
<tr><td style="color:#6e6e73">Pembeli</td><td>${esc(tx.customerName)}</td></tr>
<tr><td style="color:#6e6e73">Nama pengirim</td><td><b>${esc(tx.senderName ?? '-')}</b></td></tr>
<tr><td style="color:#6e6e73">Nominal</td><td><b>${formatRupiah(tx.totalAmount)}</b> (kode unik ${padCode(tx.uniqueCode)})</td></tr>
<tr><td style="color:#6e6e73">Metode</td><td>${esc(methodLabel(tx.paymentMethod))}</td></tr></table>`,
    { label: 'Buka Dashboard Verifikasi', url: link }
  );

  const jobs: Promise<unknown>[] = [];
  if (adminWa) jobs.push(sendWhatsApp(adminWa, wa));
  else console.warn('[notif] ADMIN_WHATSAPP kosong — WA admin dilewati.');
  if (adminMail) jobs.push(sendEmail(adminMail, `Verifikasi dibutuhkan: ${tx.invoiceNumber}`, html, wa.replace(/\*/g, '')));
  else console.warn('[notif] ADMIN_NOTIFY_EMAIL kosong — email admin dilewati.');
  await safeAll(jobs);
}

/* ──────────────────────────────────────────────────────────
 * Trigger 3 — Status paid / rejected → pembeli
 * ────────────────────────────────────────────────────────── */
export async function notifyStatusChanged(tx: NotifyTx, status: 'paid' | 'rejected'): Promise<void> {
  const link = `${appUrl()}/payment/${tx.invoiceNumber}`;

  if (status === 'paid') {
    const wa =
      `✅ *Pembayaran diterima — LUNAS*\n\nHalo *${tx.customerName}*, pembayaran Anda sudah kami konfirmasi.\n\n` +
      `*E-Receipt ${tx.invoiceNumber}*\n${itemsText(tx)}\nKode unik: ${padCode(tx.uniqueCode)}\n*Total dibayar: ${formatRupiah(tx.totalAmount)}*\n\n` +
      `Pesanan Anda akan segera kami proses. Terima kasih sudah memilih SÍENA Perfume 🤍\n${link}`;
    const html = emailLayout(
      'Pembayaran diterima — Lunas ✅',
      `<p style="margin:0 0 16px;font-size:14px;line-height:1.6">Halo <b>${esc(tx.customerName)}</b>, pembayaran Anda sudah kami konfirmasi. Berikut e-receipt Anda.</p>
<p style="margin:0 0 12px;font-size:13px;color:#6e6e73">Invoice <b style="color:#1d1d1f">${esc(tx.invoiceNumber)}</b> · ${esc(methodLabel(tx.paymentMethod))}</p>
${itemsTable(tx)}
<p style="margin:16px 0 0;font-size:13px;line-height:1.6">Pesanan Anda akan segera kami proses. Terima kasih sudah memilih SÍENA Perfume.</p>`,
      { label: 'Lihat Invoice', url: link }
    );
    await safeAll([
      sendWhatsApp(tx.customerWhatsapp, wa),
      sendEmail(tx.customerEmail, `E-Receipt Lunas ${tx.invoiceNumber} — SÍENA Perfume`, html, wa.replace(/\*/g, '')),
    ]);
    return;
  }

  const reason = tx.rejectionReason ?? 'Pembayaran tidak dapat diverifikasi.';
  const wa =
    `❌ *Pembayaran ditolak*\n\nHalo *${tx.customerName}*, mohon maaf, pembayaran untuk invoice *${tx.invoiceNumber}* belum dapat kami terima.\n\n` +
    `Alasan: *${reason}*\n\nStok pesanan telah dikembalikan. Jika Anda sudah mentransfer, silakan hubungi kami dengan menyertakan nomor invoice, atau buat pesanan baru di ${appUrl()}`;
  const html = emailLayout(
    'Pembayaran belum dapat diterima',
    `<p style="margin:0 0 16px;font-size:14px;line-height:1.6">Halo <b>${esc(tx.customerName)}</b>, mohon maaf, pembayaran untuk invoice <b>${esc(tx.invoiceNumber)}</b> belum dapat kami terima.</p>
<p style="margin:0 0 16px;font-size:14px;line-height:1.6;background:#fff0f0;border-radius:10px;padding:12px 14px"><b>Alasan:</b> ${esc(reason)}</p>
<p style="margin:0;font-size:13px;line-height:1.6">Stok pesanan telah dikembalikan. Jika Anda sudah mentransfer, silakan hubungi kami dengan menyertakan nomor invoice, atau buat pesanan baru.</p>`,
    { label: 'Kembali ke Toko', url: appUrl() }
  );
  await safeAll([
    sendWhatsApp(tx.customerWhatsapp, wa),
    sendEmail(tx.customerEmail, `Pembayaran ditolak ${tx.invoiceNumber} — SÍENA Perfume`, html, wa.replace(/\*/g, '')),
  ]);
}
