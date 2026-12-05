import { useEffect, useState } from 'react';
import { Download, Eye, Search, Upload } from 'lucide-react';
import api from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { useToast } from '../../contexts/ToastContext';
import LoadingState from '../../components/LoadingState';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import Modal from '../../components/Modal';

const STATUS_OPTIONS = ['Diajukan', 'Sedang Ditinjau', 'Perlu Perbaikan', 'Disetujui', 'Ditolak', 'Selesai'];

export default function AdminSuratPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [serviceTypes, setServiceTypes] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [detail, setDetail] = useState(null);
  const [newStatus, setNewStatus] = useState('Sedang Ditinjau');
  const [catatanAdmin, setCatatanAdmin] = useState('');
  const [docFile, setDocFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/surat/types').then((res) => setServiceTypes(res.data?.data || []));
  }, []);

  const loadSurat = (p = page, st = statusFilter, tp = typeFilter, q = search) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(p), limit: '10' });
    if (st) params.set('status', st);
    if (tp) params.set('service_type_id', tp);
    if (q.trim()) params.set('search', q.trim());

    api
      .get(`/admin/surat?${params.toString()}`)
      .then((res) => {
        setRows(res.data?.data || []);
        setMeta(res.data?.meta || { page: 1, totalPages: 1 });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSurat(page, statusFilter, typeFilter, search);
  }, [page, statusFilter, typeFilter]);

  const openDetail = async (id) => {
    try {
      const res = await api.get(`/surat/${id}`);
      const d = res.data?.data;
      setDetail(d);
      setNewStatus(d.status);
      setCatatanAdmin(d.catatan_admin || '');
      setDocFile(null);
    } catch (err) {
      showToast(err.friendlyMessage || 'Gagal membuka detail surat.', 'error');
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);
    try {
      await api.patch(`/admin/surat/${detail.id}/status`, {
        status: newStatus,
        catatan_admin: catatanAdmin,
      });
      showToast('Status pengajuan surat berhasil diperbarui.');
      await openDetail(detail.id);
      loadSurat(page, statusFilter, typeFilter, search);
    } catch (err) {
      showToast(err.friendlyMessage || 'Gagal memperbarui status.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!detail || !docFile) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('document', docFile);
      await api.post(`/admin/surat/${detail.id}/document`, fd);
      showToast('Dokumen hasil surat berhasil diunggah & status diset Selesai.');
      await openDetail(detail.id);
      loadSurat(page, statusFilter, typeFilter, search);
    } catch (err) {
      showToast(err.friendlyMessage || 'Gagal mengunggah dokumen.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Manajemen E-Surat</h1>
        <p className="text-sm text-slate-600 mt-1">
          Verifikasi kelengkapan pengajuan surat warga, perbarui status, dan unggah dokumen hasil resmi.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row gap-3 justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadSurat(1, statusFilter, typeFilter, search);
          }}
          className="flex gap-2 flex-1"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor pengajuan, nama, atau NIK..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <button type="submit" className="rounded-xl bg-desa-700 px-4 py-2 text-sm font-semibold text-white">
            Cari
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter jenis surat"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm max-w-[220px]"
          >
            <option value="">Semua Jenis Surat</option>
            {serviceTypes.map((st) => (
              <option key={st.id} value={st.id}>{st.nama_layanan}</option>
            ))}
          </select>

          <select
            aria-label="Filter status surat"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Semua Status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
        {loading ? (
          <LoadingState />
        ) : (
          <>
            <div tabIndex={0} role="region" aria-label="Tabel pengajuan E-Surat" className="table-scroll-region">
              <table className="text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Nomor</th>
                    <th className="px-4 py-3 font-semibold">Pemohon</th>
                    <th className="px-4 py-3 font-semibold">Jenis Layanan</th>
                    <th className="px-4 py-3 font-semibold">Tanggal</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Diproses Oleh</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        Belum ada pengajuan surat.
                      </td>
                    </tr>
                  ) : (
                    rows.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs font-bold text-desa-700">{r.nomor_pengajuan}</td>
                        <th className="px-4 py-3">
                          <span className="block font-semibold text-slate-900">{r.pemohon_nama}</span>
                          <span className="block text-xs text-slate-500 font-mono">{r.pemohon_nik}</span>
                        </th>
                        <td className="px-4 py-3 text-slate-700">{r.nama_layanan}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{formatDate(r.submitted_at, true)}</td>
                        <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                        <td className="px-4 py-3 text-xs text-slate-600">{r.processed_by_nama || '-'}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openDetail(r.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-desa-50 text-desa-800 hover:bg-desa-100 px-3 py-1.5 text-xs font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" /> Proses
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Modal Proses Surat */}
      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={`Proses Surat ${detail?.nomor_pengajuan || ''}`}
        maxWidth="max-w-3xl"
      >
        {detail && (
          <div className="space-y-6 text-sm">
            {/* Identitas Pemohon */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-slate-500">Pemohon</p>
                <p className="font-bold text-slate-900">{detail.pemohon_nama}</p>
                <p className="text-xs font-mono text-slate-600">NIK: {detail.pemohon_nik}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Kontak &amp; Status Saat Ini</p>
                <p className="text-xs text-slate-700">HP: {detail.pemohon_no_hp}</p>
                <div className="mt-1"><StatusBadge status={detail.status} /></div>
              </div>
              <div className="sm:col-span-2 text-xs text-slate-600">
                Terakhir diperbarui: {formatDate(detail.updated_at, true)} oleh{' '}
                <strong>{detail.processed_by_nama || 'Belum diproses'}</strong>
              </div>
            </div>

            {/* Data Formulir */}
            <div>
              <h2 className="font-bold text-slate-900 mb-2">Data Formulir ({detail.nama_layanan})</h2>
              <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                {Object.entries(detail.form_data || {}).map(([k, v]) => (
                  <div key={k} className="px-4 py-2 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-xs font-semibold uppercase text-slate-500">{k.replace(/_/g, ' ')}</span>
                    <span className="font-medium text-slate-900">{String(v || '-')}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* File Lampiran / Hasil */}
            <div className="flex flex-wrap gap-3">
              {detail.lampiran_path && (
                <a
                  href={`${apiBase}/surat/${detail.id}/files/lampiran`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="w-4 h-4" /> Unduh Lampiran Pemohon
                </a>
              )}
              {detail.document_path && (
                <a
                  href={`${apiBase}/surat/${detail.id}/files/document`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-desa-50 text-desa-800 border border-desa-200 px-3.5 py-2 text-xs font-semibold"
                >
                  <Download className="w-4 h-4" /> Dokumen Hasil Saat Ini
                </a>
              )}
            </div>

            {/* Form Update Status */}
            <form onSubmit={handleUpdateStatus} className="rounded-2xl border border-slate-200 p-4 space-y-3">
              <h3 className="font-bold text-slate-900">Perbarui Status &amp; Catatan Aparat</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="adm-s-status" className="block text-xs font-semibold text-slate-700 mb-1">Status Pengajuan</label>
                  <select
                    id="adm-s-status"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="adm-s-catatan" className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan / Alasan Penolakan / Permintaan Perbaikan
                </label>
                <textarea
                  id="adm-s-catatan"
                  rows={2}
                  value={catatanAdmin}
                  onChange={(e) => setCatatanAdmin(e.target.value)}
                  placeholder="Tuliskan catatan untuk warga..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-desa-700 hover:bg-desa-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Status Pengajuan'}
              </button>
            </form>

            {/* Form Unggah Dokumen Hasil Layanan */}
            <form onSubmit={handleUploadDoc} className="rounded-2xl border border-desa-200 bg-desa-50/50 p-4 space-y-3">
              <h3 className="font-bold text-desa-900">Unggah Dokumen Hasil Pelayanan (PDF/Gambar)</h3>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:font-semibold file:bg-desa-700 file:text-white"
              />
              <button
                type="submit"
                disabled={!docFile || saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" /> Unggah &amp; Tandai Selesai
              </button>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}

