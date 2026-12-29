'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatRupiah } from '@/lib/format';
import { cropTo4x5 } from '@/lib/cropImage';
import { MAX_PRODUCT_IMAGES } from '@/lib/productImages';
import { emptyScentFields, toScentFields, type ScentFields } from '@/lib/scentCopy';

const SCENT_INPUTS: { key: keyof ScentFields; label: string; placeholder: string; long?: boolean }[] = [
  { key: 'scentVibe', label: 'Karakter Aroma', placeholder: 'Fresh • Fruity • Citrus' },
  { key: 'topNotes', label: 'Top Notes (pisahkan dengan koma)', placeholder: 'Black Currant, Orange, Mint' },
  { key: 'middleNotes', label: 'Middle Notes (pisahkan dengan koma)', placeholder: 'Apricot, Basil, Rose' },
  { key: 'baseNotes', label: 'Base Notes (pisahkan dengan koma)', placeholder: 'Fig, Amberwood' },
  { key: 'performance', label: 'Konsentrasi & Ketahanan', placeholder: 'Concentration: Eau de Parfum · Longevity: 6–8 Hours' },
  { key: 'closing', label: 'Kalimat Penutup', placeholder: 'Cerita singkat tentang parfum ini...', long: true },
];

export type ProductItem = {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  images: string[];
} & ScentFields;

export default function ProductsManager({ initialProducts }: { initialProducts: ProductItem[] }) {
  const router = useRouter();
  const [products, setProducts] = useState<ProductItem[]>(initialProducts);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [scent, setScent] = useState<ScentFields>(emptyScentFields);
  const [processing, setProcessing] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName('');
    setDescription('');
    setPrice('');
    setStock('');
    setImages([]);
    setUrlInput('');
    setScent(emptyScentFields());
  }

  function startEdit(p: ProductItem) {
    setError(null);
    setSuccess(null);
    setEditingId(p.id);
    setName(p.name);
    setDescription(p.description);
    setPrice(String(p.price));
    setStock(String(p.stock));
    setScent(toScentFields(p));
    // produk lama belum punya daftar slide: pakai foto sampulnya
    setImages(p.images.length ? p.images : [p.imageUrl]);
    setUrlInput('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function addFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const room = MAX_PRODUCT_IMAGES - images.length;
    setError(files.length > room ? `Maksimal ${MAX_PRODUCT_IMAGES} foto. Sisanya tidak ditambahkan.` : null);
    setProcessing(true);
    try {
      for (const file of files.slice(0, room)) {
        const out = await cropTo4x5(file);
        setImages((prev) => [...prev, out].slice(0, MAX_PRODUCT_IMAGES));
      }
    } catch (err: any) {
      setError(err.message || 'Gagal memproses gambar.');
    } finally {
      setProcessing(false);
    }
  }

  function addUrl() {
    const url = urlInput.trim();
    if (!url) return;
    if (!/^(https?:\/\/|\/)/.test(url)) return setError('URL gambar harus diawali https:// atau /');
    setError(null);
    setImages((prev) => [...prev, url].slice(0, MAX_PRODUCT_IMAGES));
    setUrlInput('');
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function moveLeft(index: number) {
    setImages((prev) => {
      const next = [...prev];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (images.length === 0) return setError('Tambahkan minimal 1 foto produk.');
    setLoading(true);

    try {
      const payload = {
        name,
        description,
        price: Number(price),
        stock: Number(stock),
        images,
        ...scent,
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

        <fieldset className="space-y-3">
          <legend className="label">Komposisi Aroma (opsional)</legend>
          <p className="text-xs text-mute">Tampil di halaman produk pada bagian “Notes that linger”.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {SCENT_INPUTS.map(({ key, label, placeholder, long }) => {
              const props = {
                id: `p-${key}`,
                value: scent[key],
                placeholder,
                maxLength: 600,
                className: 'input',
                onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                  const { value } = e.target;
                  setScent((prev) => ({ ...prev, [key]: value }));
                },
              };
              return (
                <div key={key} className={long ? 'sm:col-span-2' : undefined}>
                  <label className="label" htmlFor={props.id}>{label}</label>
                  {long ? <textarea rows={3} {...props} /> : <input type="text" {...props} />}
                </div>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="label">
            Foto Produk * ({images.length}/{MAX_PRODUCT_IMAGES})
          </legend>
          <p className="text-xs text-mute">
            Foto otomatis dipotong di tengah ke rasio 4:5. Foto pertama menjadi sampul.
          </p>

          <div className="grid max-w-md grid-cols-3 gap-3">
            {images.map((src, i) => (
              <div key={`${i}-${src.slice(-24)}`} className="space-y-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Slide ${i + 1}`} className="aspect-[4/5] w-full rounded-xl border border-black/10 object-cover" />
                <p className="text-center text-xs text-mute">{i === 0 ? 'Sampul' : `Slide ${i + 1}`}</p>
                <div className="flex justify-center gap-3 text-xs">
                  {i > 0 && (
                    <button type="button" onClick={() => moveLeft(i)} aria-label={`Geser slide ${i + 1} ke kiri`} className="py-1 font-medium">
                      ← Geser
                    </button>
                  )}
                  <button type="button" onClick={() => removeImage(i)} aria-label={`Hapus slide ${i + 1}`} className="py-1 font-medium text-red-700">
                    Hapus
                  </button>
                </div>
              </div>
            ))}

            {images.length < MAX_PRODUCT_IMAGES && (
              <label className="grid aspect-[4/5] cursor-pointer place-items-center rounded-xl border border-dashed border-black/30 text-center text-xs font-medium focus-within:ring-2 focus-within:ring-black/40">
                {processing ? 'Memproses…' : '+ Unggah foto'}
                <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={addFiles} disabled={processing} className="sr-only" />
              </label>
            )}
          </div>

          {images.length < MAX_PRODUCT_IMAGES && (
            <div className="flex max-w-md gap-2">
              <input
                type="text"
                aria-label="URL gambar"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addUrl();
                  }
                }}
                placeholder="Atau tempel URL: https://..."
                className="input"
              />
              <button type="button" onClick={addUrl} className="btn-ghost">Tambah</button>
            </div>
          )}
        </fieldset>

        <div>
          <button type="submit" disabled={loading || processing} className="btn">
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
                        className="aspect-[4/5] w-12 flex-none rounded-lg border border-black/10 object-cover"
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
