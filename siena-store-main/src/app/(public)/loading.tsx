export default function Loading() {
  return (
    <div role="status" aria-label="Memuat halaman" className="page-loading mx-auto w-full max-w-6xl space-y-4 p-6">
      <div className="skeleton h-9 w-48" />
      <div className="skeleton h-40" />
      <div className="skeleton h-40" />
    </div>
  );
}
