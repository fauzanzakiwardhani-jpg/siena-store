'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatRupiah } from '@/lib/format';

export type ProductItem = {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
};

export default function ProductsManager({ initialProducts }: { initialProducts: ProductItem[] }) {
  const router = useRouter();
  const [products, setProducts] = useState<ProductItem[]>(initialProducts);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName('');
    setDescription('');
    setPrice('');
    setStock('');
    setImageUrl('');
  }

  function startEdit(p: ProductItem) {
    setError(null);
    setSuccess(null);
    setEditingId(p.id);
    setName(p.name);
    setDescription(p.description);
    setPrice(String(p.price));
    setStock(String(p.stock));
    setImageUrl(p.imageUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const payload = {
        name,
        description,
        price: Number(price),
        stock: Number(stock),
        imageUrl,
      };

      const url = editingId ? `/api/admin/products/${editingId}` : '/api/admin/products';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Gagal menyimpan produk.');
      }

      if (editingId) {
        setProducts((prev) => prev.map((item) => (item.id === editingId ? data.product : item)));
        setSuccess('Produk berhasil diperbarui.');
      } else {
        setProducts((prev) => [data.product, ...prev]);
        setSuccess('Produk baru berhasil ditambahkan.');
      }

      resetForm();
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number, productName: string) {
    if (!confirm(`Hapus produk "${productName}"?`)) return;
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Gagal menghapus produk.');
      }
      setProducts((prev) => prev.filter((item) => item.id !== id));
      if (editingId === id) resetForm();
      setSuccess('Produk berhasil dihapus.');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Gagal menghapus produk.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Form Tambah / Edit Produk */}
      <form onSubmit={handleSubmit} className="card space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold tracking-tight">
            {editingId ? `Edit Produk #${editingId}` : 'Tambah Produk Baru'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="btn-ghost !px-3 !py-1.5 text-xs">
              Batal Edit
            </button>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="p-name">Nama Produk *</label>
            <input
              id="p-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Siena Eau de Parfum 50ml"
              className="input"
            />
          </div>

          <div>
            <label className="label" htmlFor="p-image">URL Gambar *</label>
            <input
              id="p-image"
              type="text"
              required
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://... atau /images/produk.jpg"
              className="input"
            />
          </div>

          <div>
            <label className="label" htmlFor="p-price">Harga (Rp) *</label>
            <input
              id="p-price"
              type="number"
              min={0}
              step={1}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="150000"
              className="input"
            />
          </div>

          <div>
            <label className="label" htmlFor="p-stock">Stok *</label>
            <input
              id="p-stock"
              type="number"
              min={0}
              step={1}
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="25"
              className="input"
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="p-desc">Deskripsi</label>
          <textarea
            id="p-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Deskripsi aroma, ukuran, atau detail produk..."
            className="input"
          />
        </div>

        <div>
          <button type="submit" disabled={loading} className="btn">
            {loading ? 'Menyimpan…' : editingId ? 'Simpan Perubahan' : 'Tambah Produk'}
          </button>
        </div>
      </form>

      {/* Daftar Produk */}
      <section className="card p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold tracking-tight">Daftar Produk ({products.length})</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-mute">
              <tr>
                <th className="px-3 py-2 font-medium">Produk</th>
                <th className="px-3 py-2 font-medium">Harga</th>
                <th className="px-3 py-2 font-medium">Stok</th>
                <th className="px-3 py-2 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[.06]">
              {products.map((p) => (
                <tr key={p.id} className="transition hover:bg-black/[.03]">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-12 w-12 rounded-xl border border-black/10 object-cover"
                      />
                      <div>
                        <div className="font-medium text-ink">{p.name}</div>
                        {p.description && (
                          <div className="line-clamp-1 max-w-md text-xs text-mute">
                            {p.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 font-medium tabular-nums">
                    {formatRupiah(p.price)}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        p.stock > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {p.stock > 0 ? `${p.stock} tersedia` : 'Habis'}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="btn-ghost !px-3 !py-1.5 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id, p.name)}
                        className="btn-danger !px-3 !py-1.5 text-xs"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-10 text-center text-mute">
                    Belum ada produk. Tambahkan produk pertama Anda menggunakan form di atas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
