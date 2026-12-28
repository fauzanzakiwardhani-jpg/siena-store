import { STATUS_LABEL, type TxStatus } from '@/lib/constants';

const TONE: Record<TxStatus, string> = {
  waiting_shipping: 'bg-purple-100 text-purple-900',
  pending: 'bg-sky-100 text-sky-800',
  waiting_verification: 'bg-amber-100 text-amber-900',
  paid: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
  expired: 'bg-zinc-200 text-zinc-700',
};

export default function StatusBadge({ status }: { status: TxStatus }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${TONE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
