import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  FileText,
  Megaphone,
  MessageSquareWarning,
  Percent,
  ShoppingBag,
  UserCheck,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { formatDate } from '../../utils/formatters';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingState from '../../components/LoadingState';

export default function UserDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/user/dashboard')
      .then((res) => setData(res.data?.data || null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Memuat ringkasan dashboard warga..." />;

  const summary = data?.summary || {};
  const latestSurat = data?.latestSurat || [];
  const announcements = data?.announcements || [];

  const quickActions = [
    { label: 'Ajukan E-Surat', to: '/user/e-surat', icon: FileText, bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { label: 'Lapor Emergency', to: '/user/emergency', icon: AlertTriangle, bg: 'bg-rose-50 text-rose-700 border-rose-200' },
    { label: 'Buat E-Complain', to: '/user/e-complain', icon: MessageSquareWarning, bg: 'bg-amber-50 text-amber-700 border-amber-200' },
    { label: 'Market UMKM', to: '/user/market', icon: ShoppingBag, bg: 'bg-blue-50 text-blue-700 border-blue-200' },
    { label: 'Info E-Pajak', to: '/user/e-pajak', icon: Percent, bg: 'bg-slate-100 text-slate-700 border-slate-200' },
    { label: 'Demografi & APBDes', to: '/user/statistik', icon: BarChart3, bg: 'bg-teal-50 text-teal-700 border-teal-200' },
  ];

  return (
    <div className="space-y-6">
      {/* Banner Sambutan Warga */}
      <section className="rounded-3xl bg-gradient-to-r from-desa-800 to-desa-700 text-white p-6 sm:p-8 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-desa-200">Selamat Datang di DesaDigital</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">Hai, {user?.nama}</h1>
            <p className="text-sm text-desa-100 mt-1.5">
              NIK: <span className="font-mono font-semibold">{user?.nik}</span> &bull; No. HP: {user?.no_hp}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-4 py-2.5 text-sm font-semibold backdrop-blur-sm self-start">
            <UserCheck className="w-4 h-4 text-desa-200" />
            Akun Warga Aktif
          </div>
        </div>
      </section>

      {/* Statistik Ringkas Warga */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Pengajuan E-Surat"
          value={summary.total_surat ?? 0}
          subtitle={`${summary.surat_proses ?? 0} dalam proses`}
          icon={FileText}
          accent="emerald"
        />
        <StatCard
          title="Laporan Emergency"
          value={summary.total_emergency ?? 0}
          subtitle={`${summary.emergency_aktif ?? 0} aktif ditangani`}
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Pengaduan E-Complain"
          value={summary.total_complaints ?? 0}
          subtitle={`${summary.complaints_aktif ?? 0} menunggu tanggapan`}
          icon={MessageSquareWarning}
          accent="amber"
        />
        <StatCard
          title="Produk Market Saya"
          value={summary.total_products ?? 0}
          subtitle="Etalase UMKM DesaDigital"
          icon={ShoppingBag}
          accent="blue"
        />
      </div>

      {/* Akses Cepat Layanan */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 mb-4">Akses Cepat Layanan Desa</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.to}
                to={act.to}
                className={`rounded-2xl border p-4 flex flex-col items-center text-center gap-2 hover:shadow-sm transition-all ${act.bg}`}
              >
                <Icon className="w-6 h-6" />
                <span className="text-xs font-bold leading-tight">{act.label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Pengajuan Surat Terbaru */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Pengajuan Surat Terbaru</h2>
            <Link to="/user/e-surat" className="text-xs font-semibold text-desa-700 hover:underline inline-flex items-center gap-1">
              Lihat Semua <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {latestSurat.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">Anda belum memiliki pengajuan surat.</p>
          ) : (
            <div className="space-y-3">
              {latestSurat.map((s) => (
                <div key={s.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{s.nama_layanan}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="font-mono">{s.nomor_pengajuan}</span> &bull; {formatDate(s.submitted_at)}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Pengumuman & Informasi Desa */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-desa-700" /> Pengumuman &amp; Kabar Desa
            </h2>
            <Link to="/berita" className="text-xs font-semibold text-desa-700 hover:underline inline-flex items-center gap-1">
              Portal Berita <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {announcements.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">Belum ada pengumuman terbaru.</p>
          ) : (
            <div className="space-y-3">
              {announcements.map((a) => (
                <Link
                  key={a.id}
                  to={`/artikel/${a.slug}`}
                  className="block rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 hover:border-desa-300 transition-colors"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                    <span className="font-bold uppercase text-desa-700">{a.kategori}</span>
                    <span>{formatDate(a.published_at)}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 line-clamp-1">{a.judul}</p>
                  <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{a.ringkasan}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

