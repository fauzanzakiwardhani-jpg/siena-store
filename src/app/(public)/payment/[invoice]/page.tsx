import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { releaseExpiredTransactions } from '@/lib/transactions';
import { formatDateTime, formatRupiah, padCode } from '@/lib/format';
import { generateDynamicQrisDataUrl } from '@/lib/qris';
import {
  METHOD_LABEL,
  SHIPPING_STATUS_LABEL,
  getCourierTrackingUrl,
  type PaymentMethod,
  type ShippingStatus,
  type TxStatus,
} from '@/lib/constants';
import SaveOrder from '@/components/SaveOrder';
import Countdown from '@/components/Countdown';
import CopyButton from '@/components/CopyButton';
import ConfirmForm from '@/components/ConfirmForm';
import CancelOrderButton from '@/components/CancelOrderButton';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Pembayaran & Lacak Pesanan', robots: { index: false, follow: false } };

function StatusBanner({ tone, title, children }: { tone: 'amber' | 'green' | 'red' | 'gray'; title: string; children: React.ReactNode }) {
  const map = {
    amber: 'bg-amber-50 text-amber-900 border-amber-200',
    green: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    red: 'bg-red-50 text-red-900 border-red-200',
    gray: 'bg-black/[.04] text-ink border-black/10',
  } as const;
  return (
    <div className={`rounded-3xl border p-6 ${map[tone]}`}>
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="mt-1.5 text-sm leading-relaxed opacity-90">{children}</div>
    </div>
  );
}

const TRACK_STEPS: { key: ShippingStatus; label: string }[] = [
  { key: 'packed', label: 'Sedang Dikemas' },
  { key: 'shipped', label: 'Dalam Pengiriman' },
  { key: 'delivered', label: 'Paket Diterima' },
];

export default async function PaymentPage({ params }: { params: { invoice: string } }) {
  await releaseExpiredTransactions();

  const trx = await prisma.transaction.findUnique({
    where: { invoiceNumber: params.invoice },
    include: { items: { include: { product: true } } },
  });
  if (!trx) notFound();

  const setting = await prisma.paymentSetting.findUnique({ where: { id: 1 } });
  const status = trx.status as TxStatus;
  const method = trx.paymentMethod as PaymentMethod;
  const shipStatus = (trx.shippingStatus || 'unshipped') as ShippingStatus;

  // Generate QRIS dinamis dengan nominal otomatis jika qrisPayload tersedia
  const dynamicQrisUrl =
    status === 'pending' && method === 'qris'
      ? await generateDynamicQrisDataUrl(setting?.qrisPayload, trx.totalAmount)
      : null;
  const activeQrisImg = dynamicQrisUrl || setting?.qrisImageUrl || null;

  const totalStr = new Intl.NumberFormat('id-ID').format(trx.totalAmount);
  const head = totalStr.slice(0, -3);
  const tail = totalStr.slice(-3);
  const code = padCode(trx.uniqueCode);
  const isCancelledByUser = trx.rejectionReason === 'Dibatalkan oleh pembeli';

  const currentStepIdx =
    shipStatus === 'delivered' ? 2 : shipStatus === 'shipped' ? 1 : shipStatus === 'packed' ? 0 : -1;

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-5 py-10 sm:px-8">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-mute hover:text-ink" data-testid="back-home-button">← Kembali ke Beranda</Link>
      <Link href="/orders" className="ml-4 inline-flex min-h-11 items-center text-sm font-medium underline">Pesanan Saya</Link>
      <SaveOrder invoice={trx.invoiceNumber} />
      <div className="text-center">
        <p className="text-sm text-mute">Nomor Invoice</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight">{trx.invoiceNumber}</h1>
        <p className="mt-1 text-sm text-mute">Atas nama {trx.customerName} · {METHOD_LABEL[method]}</p>
      </div>

      {status === 'waiting_shipping' && (
        <>
          <StatusBanner tone="amber" title="Menunggu Perhitungan Ongkos Kirim 📦">
            Pesanan Anda untuk pengiriman ke <b>{trx.city}, {trx.province}</b> sudah kami terima. Admin sedang menghitung ongkos kirim terbaik ke alamat Anda dan akan segera mengirimkan total tagihan resmi lewat WhatsApp & halaman ini.
          </StatusBanner>
          <CancelOrderButton invoice={trx.invoiceNumber} />
        </>
      )}

      {status === 'paid' && (
        <>
          <StatusBanner tone="green" title="Pembayaran diterima — Lunas ✅">
            Terima kasih! Pembayaran Anda telah dikonfirmasi. Pantau status pengemasan dan nomor resi pengiriman Anda secara transparan di bawah ini.
          </StatusBanner>

          <section className="card space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-wider text-mute">Status Pengiriman</p>
                <h2 className="mt-0.5 text-lg font-semibold tracking-tight">
                  {SHIPPING_STATUS_LABEL[shipStatus] ?? 'Menunggu Pengemasan'}
                </h2>
              </div>
              {trx.courier && (
                <span className="rounded-full bg-ink px-3 py-1 text-xs font-medium text-white">
                  {trx.courier}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {TRACK_STEPS.map((step, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <div
                    key={step.key}
                    className={`rounded-2xl border p-3 text-center text-xs transition ${
                      done
                        ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-950'
                        : 'border-black/10 bg-black/[.02] text-mute'
                    }`}
                  >
                    <span className="block text-[10px] opacity-70">0{idx + 1}</span>
                    <span className="mt-0.5 block">{step.label}</span>
                  </div>
                );
              })}
            </div>

            {trx.trackingNumber ? (
              <div className="rounded-2xl border border-black/10 bg-black/[.03] p-4">
                <p className="text-xs text-mute">Nomor Resi ({trx.courier})</p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xl font-semibold tracking-wide text-ink">
                    {trx.trackingNumber}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <CopyButton value={trx.trackingNumber} label="Salin Resi" />
                    <a
                      href={getCourierTrackingUrl(trx.courier, trx.trackingNumber)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn !py-2 text-xs"
                    >
                      Lacak Paket ↗
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <p className="rounded-2xl bg-black/[.03] px-4 py-3 text-sm text-mute">
                Nomor resi akan segera muncul di sini setelah paket diserahkan ke pihak ekspedisi.
              </p>
            )}
          </section>
        </>
      )}

      {status === 'waiting_verification' && (
        <StatusBanner tone="amber" title="Menunggu verifikasi">
          Konfirmasi pembayaran Anda sudah kami terima dan sedang diperiksa. Kami akan mengabari lewat WhatsApp dan email setelah selesai.
        </StatusBanner>
      )}
      {status === 'rejected' && (
        <StatusBanner tone="red" title="Pembayaran ditolak">
          Alasan: <b>{trx.rejectionReason ?? '-'}</b>. Stok telah dikembalikan. Silakan hubungi kami atau{' '}
          <Link href="/" className="underline">buat pesanan baru</Link>.
        </StatusBanner>
      )}
      {status === 'expired' && (
        <StatusBanner tone="gray" title={isCancelledByUser ? 'Pesanan dibatalkan' : 'Waktu pembayaran habis'}>
          {isCancelledByUser
            ? 'Pesanan ini telah Anda batalkan dan stok produk sudah dikembalikan.'
            : 'Pesanan ini kedaluwarsa dan stok telah dikembalikan.'}{' '}
          Silakan <Link href="/" className="underline">buat pesanan baru</Link>.
        </StatusBanner>
      )}

      {status === 'pending' && (
        <>
          <div className="grid gap-3 sm:grid-cols-3" data-testid="payment-perks">
            {[['01 / Pembayaran', 'QRIS atau transfer bank'], ['02 / Batas waktu', 'Selesaikan dalam 60 menit'], ['03 / Konfirmasi', 'WhatsApp & email']].map(([label, value]) => <div key={label} className="card p-4"><p className="text-[10px] uppercase tracking-[.12em] text-mute">{label}</p><p className="mt-2 text-sm font-semibold">{value}</p></div>)}
          </div>
          <section className="card p-6 text-center">
            <p className="text-sm text-mute">Selesaikan pembayaran dalam</p>
            <Countdown expiredAt={trx.expiredAt.toISOString()} />
            <p className="mt-1 text-xs text-mute">Batas: {formatDateTime(trx.expiredAt)} WIB</p>

            <div className="mt-6 border-t border-black/[.08] pt-6">
              <p className="text-sm text-mute">Total yang harus dibayar</p>
              <div className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">
                Rp {head}
                <mark className="rounded-lg bg-amber-200 px-1.5 text-ink">{tail}</mark>
              </div>
              <p className="mt-2 text-sm text-mute">
                Termasuk kode unik <b className="text-ink">{code}</b>. Transfer <b className="text-ink">tepat sesuai nominal</b> ini.
              </p>
              {trx.shippingNote && (
                <p className="mx-auto mt-3 max-w-md rounded-xl bg-black/[.04] px-4 py-2.5 text-xs text-ink">
                  <b>Catatan Tagihan / Pengiriman:</b> {trx.shippingNote}
                </p>
              )}
              <div className="mt-4"><CopyButton value={String(trx.totalAmount)} label="Salin Nominal" /></div>
            </div>
          </section>

          <section className="card p-6">
            {method === 'qris' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold tracking-tight">Bayar dengan QRIS</h2>
                  {dynamicQrisUrl && (
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
                      Nominal Otomatis Terisi ✓
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-mute">
                  {dynamicQrisUrl
                    ? `Scan dengan aplikasi bank / e-wallet apa pun — nominal ${formatRupiah(trx.totalAmount)} akan muncul otomatis.`
                    : 'Scan dengan aplikasi bank / e-wallet apa pun, lalu masukkan nominal di atas secara manual.'}
                </p>
                {activeQrisImg ? (
                  <div className="mt-4 text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={activeQrisImg} alt="QRIS toko" className="mx-auto max-h-[520px] w-full max-w-sm rounded-2xl border border-black/10 object-contain" />
                    <a href={activeQrisImg} download={`qris-${trx.invoiceNumber}.png`} className="btn-ghost mt-4">Download Gambar QRIS</a>
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">QRIS belum tersedia. Silakan hubungi penjual.</p>
                )}
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold tracking-tight">Transfer Bank</h2>
                {setting ? (
                  <dl className="mt-4 space-y-4 text-sm">
                    <div><dt className="text-mute">Nama Bank</dt><dd className="mt-0.5 text-lg font-semibold">{setting.bankName}</dd></div>
                    <div>
                      <dt className="text-mute">Nomor Rekening</dt>
                      <dd className="mt-0.5 flex flex-wrap items-center gap-3">
                        <span className="text-2xl font-semibold tracking-wide tabular-nums">{setting.accountNumber}</span>
                        <CopyButton value={setting.accountNumber.replace(/\D/g, '')} label="Salin Rekening" />
                      </dd>
                    </div>
                    <div><dt className="text-mute">Nama Pemilik Rekening</dt><dd className="mt-0.5 text-lg font-semibold">{setting.accountHolder}</dd></div>
                  </dl>
                ) : (
                  <p className="mt-4 text-sm text-mute">Data rekening belum tersedia.</p>
                )}
              </>
            )}
          </section>

          <ConfirmForm invoice={trx.invoiceNumber} />
          <CancelOrderButton invoice={trx.invoiceNumber} />
        </>
      )}

      <section className="card p-6">
        <h2 className="text-lg font-semibold tracking-tight">Rincian pesanan & pengiriman</h2>
        {trx.shippingAddress && (
          <div className="mt-3 rounded-2xl bg-black/[.03] p-4 text-sm">
            <p className="font-medium">{trx.customerName} ({trx.customerWhatsapp})</p>
            <p className="mt-1 text-mute">{trx.shippingAddress}, {trx.city}, {trx.province}</p>
            {trx.shippingNote && <p className="mt-1.5 text-xs font-medium text-ink">Keterangan: {trx.shippingNote}</p>}
          </div>
        )}
        <ul className="mt-4 space-y-2 text-sm">
          {trx.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span>{i.product.name} × {i.quantity}</span>
              <span className="tabular-nums">{formatRupiah(i.priceAtPurchase * i.quantity)}</span>
            </li>
          ))}
          <li className="flex justify-between text-mute">
            <span>Ongkos kirim</span>
            <span className="tabular-nums">
              {status === 'waiting_shipping' ? 'Menunggu perhitungan' : trx.shippingCost === 0 ? 'Gratis' : formatRupiah(trx.shippingCost)}
            </span>
          </li>
          <li className="flex justify-between text-mute"><span>Kode unik</span><span className="tabular-nums">{code}</span></li>
          <li className="flex justify-between border-t border-black/10 pt-3 text-base font-semibold">
            <span>Total</span>
            <span className="tabular-nums">
              {status === 'waiting_shipping' ? `${formatRupiah(trx.totalAmount)} + Ongkir` : formatRupiah(trx.totalAmount)}
            </span>
          </li>
        </ul>
      </section>

      <p className="text-center text-xs text-mute">Simpan nomor invoice Anda. Halaman ini dapat dibuka kembali kapan saja.</p>
    </div>
  );
}
