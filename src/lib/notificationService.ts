import nodemailer from 'nodemailer';
import { formatRupiah, formatDateTime, padCode } from './format';
import { METHOD_LABEL, type PaymentMethod } from './constants';

/** Penerima email notifikasi pesanan. Bisa diganti lewat env ADMIN_NOTIFY_EMAIL. */
const DEFAULT_ADMIN_EMAIL = 'sienaperfume@gmail.com';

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
  rejectionReason?: string | null;
  status: string;
  shippingCost: number;
  province: string;
  city: string;
  shippingAddress: string;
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
  // Cukup isi SMTP_PASS (sandi aplikasi Gmail); sisanya sudah punya nilai bawaan.
  // Google menampilkan sandi aplikasi dengan spasi; buang spasinya.
  const pass = process.env.SMTP_PASS?.replace(/\s/g, '');
  if (!pass) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465,
    auth: { user: process.env.SMTP_USER || DEFAULT_ADMIN_EMAIL, pass },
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
      from: process.env.EMAIL_FROM || process.env.SMTP_USER || DEFAULT_ADMIN_EMAIL,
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
${tx.shippingCost > 0 ? `<tr><td style="padding:6px 0">Ongkos kirim</td><td align="right" style="padding:6px 0">${formatRupiah(tx.shippingCost)}</td></tr>` : ''}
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

  // Luar Jawa: ongkir belum dihitung, jadi pembeli belum boleh diminta transfer
  if (tx.status === 'waiting_shipping') {
    const msg =
      `Halo *${tx.customerName}*, pesanan Anda di *SÍENA Perfume* sudah kami terima 🤍\n\n` +
      `Invoice: *${tx.invoiceNumber}*\n${itemsText(tx)}\n\n` +
      `Ongkos kirim sedang kami hitung. *Mohon jangan transfer dulu*, total tagihan akan kami kirim menyusul.\n${link}`;
    const body = emailLayout(
      'Pesanan diterima, ongkir sedang dihitung',
      `<p style="margin:0;font-size:14px;line-height:1.6">Halo <b>${esc(tx.customerName)}</b>, pesanan <b>${esc(tx.invoiceNumber)}</b> sudah kami terima. <b>Mohon jangan transfer dulu</b>, total tagihan beserta ongkos kirim akan kami kirim menyusul.</p>`,
      { label: 'Lihat Pesanan', url: link }
    );
    await safeAll([
      sendWhatsApp(tx.customerWhatsapp, msg),
      sendEmail(tx.customerEmail, `Pesanan diterima ${tx.invoiceNumber} — SÍENA Perfume`, body, msg.replace(/\*/g, '')),
    ]);
    return;
  }

  const wa =
    `Halo *${tx.customerName}*, terima kasih sudah memesan di *SÍENA Perfume* 🤍\n\n` +
    `Invoice: *${tx.invoiceNumber}*\n${itemsText(tx)}\n\n` +
    `Subtotal: ${formatRupiah(tx.subtotal)}\n` +
    (tx.shippingCost > 0 ? `Ongkos kirim: ${formatRupiah(tx.shippingCost)}\n` : '') +
    `Kode unik: *${padCode(tx.uniqueCode)}*\n` +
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
 * Trigger 2 — Pesanan baru / pembeli sudah bayar → admin
 * ────────────────────────────────────────────────────────── */
async function sendToAdmin(tx: NotifyTx, subject: string, title: string): Promise<void> {
  const link = `${appUrl()}/admin/transactions?invoice=${encodeURIComponent(tx.invoiceNumber)}`;
  const adminWa = process.env.ADMIN_WHATSAPP;
  const adminMail = process.env.ADMIN_NOTIFY_EMAIL || DEFAULT_ADMIN_EMAIL;
  const unshipped = tx.status === 'waiting_shipping';
  const address = [tx.shippingAddress, tx.city, tx.province].filter(Boolean).join(', ');
  const total = `${formatRupiah(tx.totalAmount)}${unshipped ? ' + ongkir (belum dihitung)' : ''}`;

  const wa =
    `🔔 *${title}*\n\n` +
    `Invoice: *${tx.invoiceNumber}*\nPembeli: ${tx.customerName}\n` +
    `WhatsApp: ${tx.customerWhatsapp}\nEmail: ${tx.customerEmail}\nAlamat: ${address}\n\n` +
    `${itemsText(tx)}\n\n` +
    `Total: *${total}* (kode unik ${padCode(tx.uniqueCode)})\n` +
    `Metode: ${methodLabel(tx.paymentMethod)}\n\nBuka di admin:\n${link}`;

  const row = (label: string, value: string) =>
    `<tr><td valign="top" style="color:#6e6e73;width:90px">${label}</td><td>${esc(value)}</td></tr>`;
  const html = emailLayout(
    title,
    `<table role="presentation" width="100%" style="font-size:14px;line-height:1.7;margin-bottom:16px">
${row('Invoice', tx.invoiceNumber)}${row('Pembeli', tx.customerName)}${row('WhatsApp', tx.customerWhatsapp)}${row('Email', tx.customerEmail)}${row('Alamat', address)}${row('Metode', methodLabel(tx.paymentMethod))}
</table>
${itemsTable(tx)}
${unshipped ? '<p style="margin:16px 0 0;font-size:13px"><b>Ongkos kirim belum dihitung.</b></p>' : ''}`,
    { label: 'Buka Pesanan', url: link }
  );

  const jobs: Promise<unknown>[] = [sendEmail(adminMail, subject, html, wa.replace(/\*/g, ''))];
  if (adminWa) jobs.push(sendWhatsApp(adminWa, wa));
  await safeAll(jobs);
}

export async function notifyAdminNewOrder(tx: NotifyTx): Promise<void> {
  await sendToAdmin(tx, `Pesanan baru ${tx.invoiceNumber} — ${formatRupiah(tx.totalAmount)}`, 'Pesanan baru masuk');
}

export async function notifyAdminPaymentClaim(tx: NotifyTx): Promise<void> {
  await sendToAdmin(tx, `Verifikasi dibutuhkan: ${tx.invoiceNumber}`, 'Pembeli sudah bayar, cek mutasi');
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

/** Kirim email percobaan ke admin dan kembalikan penyebabnya bila gagal. */
export async function sendTestEmail(): Promise<{ ok: boolean; message: string }> {
  const to = process.env.ADMIN_NOTIFY_EMAIL || DEFAULT_ADMIN_EMAIL;
  const t = getTransporter();
  if (!t) return { ok: false, message: 'SMTP_PASS belum diisi di Vercel (atau belum redeploy).' };
  try {
    await t.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER || DEFAULT_ADMIN_EMAIL,
      to,
      subject: 'Tes notifikasi SÍENA',
      text: 'Email notifikasi pesanan sudah berfungsi.',
    });
    return { ok: true, message: `Terkirim ke ${to}. Cek juga folder Spam dan Semua Email.` };
  } catch (e: any) {
    return { ok: false, message: `Gagal (${e?.code ?? 'error'}): ${String(e?.message ?? e).slice(0, 200)}` };
  }
}
