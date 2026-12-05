import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Activity,
  AlertTriangle,
  Clock,
  FileText,
  MessageSquareWarning,
  Newspaper,
  ShoppingBag,
  Users,
} from 'lucide-react';
import api from '../../services/api';
import { formatDate } from '../../utils/formatters';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingState from '../../components/LoadingState';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data?.data || null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Memuat statistik dashboard admin..." />;

  const stats = data?.stats || {};
  const charts = data?.charts || {};
  const latestSurat = data?.latestSurat || [];
  const latestEmergency = data?.latestEmergency || [];
  const latestComplaints = data?.latestComplaints || [];
  const auditLogs = data?.auditLogs || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Dashboard Pemerintahan DesaDigital</h1>
        <p className="text-sm text-slate-600 mt-1">
          Ringkasan data warga, pengajuan layanan, laporan masyarakat, dan aktivitas admin secara real-time.
        </p>
      </div>

      {/* Stat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Warga Terdaftar"
          value={stats.total_warga ?? 0}
          subtitle={`${stats.warga_aktif ?? 0} akun aktif`}
          icon={Users}
          accent="emerald"
        />
        <StatCard
          title="Pengajuan E-Surat"
          value={stats.total_surat ?? 0}
          subtitle={`${stats.surat_menunggu ?? 0} menunggu proses`}
          icon={FileText}
          accent="blue"
        />
        <StatCard
          title="Laporan Emergency"
          value={stats.total_emergency ?? 0}
          subtitle={`${stats.emergency_baru ?? 0} laporan baru`}
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Pengaduan E-Complain"
          value={stats.total_complaints ?? 0}
          subtitle={`${stats.complaints_terbuka ?? 0} belum selesai`}
          icon={MessageSquareWarning}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Produk Market UMKM"
          value={stats.total_products ?? 0}
          subtitle={`${stats.products_pending ?? 0} menunggu moderasi`}
          icon={ShoppingBag}
          accent="emerald"
        />
        <StatCard
          title="Berita & Pengumuman"
          value={stats.total_berita ?? 0}
          subtitle="Konten informasi desa"
          icon={Newspaper}
          accent="blue"
        />
        <StatCard
          title="Artikel Edukasi"
          value={stats.total_edukasi ?? 0}
          subtitle="Program & literasi warga"
          icon={Activity}
          accent="slate"
        />
      </div>

      {/* Grafik & Log Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-4">Statistik Aktivitas Layanan Desa</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.layananPerbandingan || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="nama" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="jumlah" fill="#047857" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4 text-desa-700" /> Aktivitas Admin Terbaru
          </h2>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada catatan aktivitas admin.</p>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {auditLogs.map((log) => (
                <div key={log.id} className="text-xs border-l-2 border-desa-600 pl-3 py-0.5">
                  <p className="font-semibold text-slate-800">{log.deskripsi}</p>
                  <p className="text-slate-500 mt-0.5">
                    {log.actor_nama || 'Sistem'} &bull; {formatDate(log.created_at, true)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Daftar Pengajuan, Emergency, dan Pengaduan Terbaru */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-slate-900 text-sm">Pengajuan Surat Terbaru</h2>
            <Link to="/admin/surat" className="text-xs font-semibold text-desa-700 hover:underline">Kelola</Link>
          </div>
          {latestSurat.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">Belum ada pengajuan.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {latestSurat.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{s.nama_layanan}</p>
                    <p className="text-[11px] text-slate-500 truncate">{s.pemohon_nama} &bull; {s.nomor_pengajuan}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-slate-900 text-sm">Laporan Emergency Terbaru</h2>
            <Link to="/admin/emergency" className="text-xs font-semibold text-desa-700 hover:underline">Kelola</Link>
          </div>
          {latestEmergency.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">Belum ada laporan darurat.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {latestEmergency.map((e) => (
                <div key={e.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{e.judul}</p>
                    <p className="text-[11px] text-slate-500 truncate">{e.pelapor_nama} &bull; {e.lokasi}</p>
                  </div>
                  <StatusBadge status={e.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-slate-900 text-sm">Pengaduan Terbaru</h2>
            <Link to="/admin/pengaduan" className="text-xs font-semibold text-desa-700 hover:underline">Kelola</Link>
          </div>
          {latestComplaints.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">Belum ada pengaduan.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {latestComplaints.map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{c.judul}</p>
                    <p className="text-[11px] text-slate-500 truncate">{c.pelapor_nama}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

