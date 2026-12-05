import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Newspaper, Search } from 'lucide-react';
import api, { resolveAssetUrl } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';

export default function BeritaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [kategori, setKategori] = useState(searchParams.get('kategori') || '');
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const currentPage = Number(searchParams.get('page') || 1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    params.set('page', String(currentPage));
    params.set('limit', '9');
    if (kategori) params.set('kategori', kategori);
    else params.set('kategori', '');
    if (searchParams.get('search')) params.set('search', searchParams.get('search'));

    api
      .get(`/posts?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        const items = (res.data?.data || []).filter((p) =>
          kategori ? p.kategori === kategori : p.kategori === 'berita' || p.kategori === 'pengumuman'
        );
        setPosts(items);
        setMeta(res.data?.meta || { page: 1, totalPages: 1 });
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [kategori, currentPage, searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (searchInput.trim()) next.set('search', searchInput.trim());
    else next.delete('search');
    next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-desa-700 inline-flex items-center gap-1.5">
          <Newspaper className="w-4 h-4" /> Portal Informasi Desa
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">Berita &amp; Pengumuman Desa</h1>
        <p className="text-sm text-slate-600 mt-1">Informasi kegiatan pemerintahan, pembangunan, dan pengumuman resmi untuk warga.</p>
      </div>

      {/* Filter & Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-8 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { value: '', label: 'Semua Berita & Pengumuman' },
            { value: 'berita', label: 'Berita Desa' },
            { value: 'pengumuman', label: 'Pengumuman' },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setKategori(tab.value);
                setSearchParams({ ...(tab.value ? { kategori: tab.value } : {}), page: '1' });
              }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                kategori === tab.value
                  ? 'bg-desa-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <search>
          <form onSubmit={handleSearch} className="flex gap-2">
            <label htmlFor="berita-search" className="sr-only">Cari berita</label>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="berita-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari judul berita..."
                className="w-full md:w-64 rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="rounded-xl bg-desa-700 px-4 py-2 text-sm font-semibold text-white hover:bg-desa-800">
              Cari
            </button>
          </form>
        </search>
      </div>

      {loading ? (
        <LoadingState message="Memuat berita desa..." />
      ) : posts.length === 0 ? (
        <EmptyState title="Berita tidak ditemukan" description="Coba ubah kata kunci pencarian atau kategori berita." />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link
                key={post.id}
                to={`/artikel/${post.slug}`}
                className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
              >
                <img
                  src={resolveAssetUrl(post.gambar || '/uploads/public/berita-default.svg')}
                  alt={post.judul}
                  className="w-full h-48 object-cover"
                />
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-desa-50 text-desa-700 font-semibold uppercase">
                      {post.kategori}
                    </span>
                    <span>{formatDate(post.published_at || post.created_at)}</span>
                  </div>
                  <h2 className="font-bold text-slate-900 group-hover:text-desa-700 text-lg line-clamp-2">{post.judul}</h2>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-3 flex-1">{post.ringkasan}</p>
                </div>
              </Link>
            ))}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={(p) => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(p));
              setSearchParams(next);
            }}
          />
        </>
      )}
    </div>
  );
}

