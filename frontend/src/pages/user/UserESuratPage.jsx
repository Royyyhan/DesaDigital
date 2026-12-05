import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronRight, Download, Edit3, FileText, Plus, Send } from 'lucide-react';
import api from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { useToast } from '../../contexts/ToastContext';
import LoadingState from '../../components/LoadingState';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';

export default function UserESuratPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('ajukan'); // 'ajukan' | 'riwayat'
  const [serviceTypes, setServiceTypes] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [kategoriFilter, setKategoriFilter] = useState('Semua');
  const [selectedService, setSelectedService] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [lampiranFile, setLampiranFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [detailSurat, setDetailSurat] = useState(null);
  const [editingSurat, setEditingSurat] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [typesRes, appsRes] = await Promise.all([
        api.get('/surat/types'),
        api.get('/surat?limit=50'),
      ]);
      setServiceTypes(typesRes.data?.data || []);
      setApplications(appsRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openServiceForm = (svc) => {
    setSelectedService(svc);
    setEditingSurat(null);
    const initial = {};
    (svc.form_schema || []).forEach((f) => {
      initial[f.name] = '';
    });
    setFormValues(initial);
    setLampiranFile(null);
  };

  const openEditPerbaikan = async (app) => {
    try {
      const res = await api.get(`/surat/${app.id}`);
      const full = res.data?.data;
      const svc = serviceTypes.find((s) => s.id === full.service_type_id);
      setEditingSurat(full);
      setSelectedService(svc || { id: full.service_type_id, nama_layanan: full.nama_layanan, persyaratan: full.persyaratan || [], form_schema: full.form_schema || [] });
      setFormValues(full.form_data || {});
      setLampiranFile(null);
      setDetailSurat(null);
      setTab('ajukan');
    } catch (err) {
      showToast(err.friendlyMessage || 'Gagal membuka formulir perbaikan.', 'error');
    }
  };

  const handleOpenDetail = async (id) => {
    try {
      const res = await api.get(`/surat/${id}`);
      setDetailSurat(res.data?.data || null);
    } catch (err) {
      showToast(err.friendlyMessage || 'Gagal memuat detail pengajuan.', 'error');
    }
  };

  const handleSubmitSurat = async (e) => {
    e.preventDefault();
    if (!selectedService) return;

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('service_type_id', String(selectedService.id));
      payload.append('form_data', JSON.stringify(formValues));
      if (lampiranFile) {
        payload.append('lampiran', lampiranFile);
      }

      if (editingSurat) {
        await api.put(`/surat/${editingSurat.id}`, payload);
        showToast('Perbaikan pengajuan surat berhasil dikirim.');
      } else {
        const res = await api.post('/surat', payload);
        showToast(res.data?.message || 'Pengajuan surat berhasil dikirim.');
      }

      setSelectedService(null);
      setEditingSurat(null);
      setLampiranFile(null);
      await loadData();
      setTab('riwayat');
    } catch (err) {
      showToast(err.friendlyMessage || 'Gagal mengirim pengajuan surat.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Memuat layanan E-Surat..." />;

  const categories = ['Semua', 'Surat Keterangan', 'Surat Permohonan', 'Surat Pernikahan'];
  const filteredServices =
    kategoriFilter === 'Semua'
      ? serviceTypes
      : serviceTypes.filter((s) => s.kategori === kategoriFilter);

  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Layanan E-Surat DesaDigital</h1>
          <p className="text-sm text-slate-600 mt-1">
            Ajukan 16 jenis surat resmi desa secara online sesuai SOP dan pantau progresnya.
          </p>
        </div>

        <div className="flex rounded-xl bg-white p-1 border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setTab('ajukan')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              tab === 'ajukan' ? 'bg-desa-700 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ajukan Surat
          </button>
          <button
            type="button"
            onClick={() => setTab('riwayat')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              tab === 'riwayat' ? 'bg-desa-700 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Riwayat Saya ({applications.length})
          </button>
        </div>
      </div>

      {tab === 'ajukan' && !selectedService && (
        <>
          {/* Filter Kategori SOP */}
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setKategoriFilter(cat)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  kategoriFilter === cat
                    ? 'bg-desa-700 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredServices.map((svc) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => openServiceForm(svc)}
                className="text-left bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:border-desa-400 hover:shadow-md transition-all flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-desa-50 text-desa-700 font-extrabold flex items-center justify-center shrink-0">
                    {svc.nama_layanan.replace('Surat Keterangan ', '').replace('Surat Permohonan ', '').charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-desa-700">
                      {svc.kategori}
                    </span>
                    <h2 className="font-bold text-slate-900 text-sm sm:text-base">{svc.nama_layanan}</h2>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{svc.deskripsi}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </>
      )}

      {tab === 'ajukan' && selectedService && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-desa-700">
                {editingSurat ? `Perbaikan Pengajuan ${editingSurat.nomor_pengajuan}` : selectedService.kategori}
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">{selectedService.nama_layanan}</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedService(null);
                setEditingSurat(null);
              }}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start"
            >
              Ganti Jenis Surat
            </button>
          </div>

          {/* Persyaratan */}
          <div className="my-5 rounded-2xl bg-desa-50 border border-desa-200 p-4">
            <h3 className="text-sm font-bold text-desa-900 mb-2">Persyaratan yang Perlu Disiapkan:</h3>
            <ul className="space-y-1.5 text-sm text-desa-900">
              {(selectedService.persyaratan || []).map((req, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-desa-700 shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <form onSubmit={handleSubmitSurat} className="space-y-4">
            {(selectedService.form_schema || []).map((field) => (
              <div key={field.name}>
                <label htmlFor={`field-${field.name}`} className="block text-sm font-semibold text-slate-800 mb-1">
                  {field.label} {field.required && <span className="text-rose-600">*</span>}
                </label>

                {field.type === 'textarea' ? (
                  <textarea
                    id={`field-${field.name}`}
                    rows={3}
                    required={field.required}
                    placeholder={field.placeholder || ''}
                    value={formValues[field.name] || ''}
                    onChange={(e) => setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                  />
                ) : field.type === 'select' ? (
                  <select
                    id={`field-${field.name}`}
                    required={field.required}
                    value={formValues[field.name] || ''}
                    onChange={(e) => setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm bg-white"
                  >
                    <option value="">-- Pilih {field.label} --</option>
                    {(field.options || []).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`field-${field.name}`}
                    type={field.type || 'text'}
                    required={field.required}
                    placeholder={field.placeholder || ''}
                    value={formValues[field.name] || ''}
                    onChange={(e) => setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                  />
                )}
              </div>
            ))}

            <div>
              <label htmlFor="surat-lampiran" className="block text-sm font-semibold text-slate-800 mb-1">
                Unggah Dokumen Pendukung (Opsional — PDF / JPG / PNG, maks. 10MB)
              </label>
              <input
                id="surat-lampiran"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => setLampiranFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-desa-50 file:text-desa-800 hover:file:bg-desa-100"
              />
            </div>

            <div className="pt-2 flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-desa-700 px-6 py-3 text-sm font-semibold text-white hover:bg-desa-800 disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Mengirim Pengajuan...' : editingSurat ? 'Kirim Perbaikan' : 'Kirim Pengajuan Surat'}
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'riwayat' && (
        <div>
          {applications.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Belum ada pengajuan surat"
              description="Silakan pilih jenis surat pada tab Ajukan Surat untuk membuat permohonan pertama Anda."
              action={
                <button
                  type="button"
                  onClick={() => setTab('ajukan')}
                  className="inline-flex items-center gap-2 rounded-xl bg-desa-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  <Plus className="w-4 h-4" /> Ajukan Surat Baru
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-desa-700 bg-desa-50 px-2.5 py-0.5 rounded-lg">
                        {app.nomor_pengajuan}
                      </span>
                      <StatusBadge status={app.status} />
                    </div>
                    <h3 className="font-bold text-slate-900 mt-1.5">{app.nama_layanan}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Diajukan: {formatDate(app.submitted_at, true)}
                    </p>
                    {app.catatan_admin && (
                      <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 mt-2">
                        <strong>Catatan Aparat:</strong> {app.catatan_admin}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {app.status === 'Perlu Perbaikan' && (
                      <button
                        type="button"
                        onClick={() => openEditPerbaikan(app)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 text-white px-3.5 py-2 text-xs font-semibold hover:bg-orange-700"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Perbaiki Data
                      </button>
                    )}
                    {app.document_path && (
                      <a
                        href={`${apiBase}/surat/${app.id}/files/document`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-desa-700 text-white px-3.5 py-2 text-xs font-semibold hover:bg-desa-800"
                      >
                        <Download className="w-3.5 h-3.5" /> Unduh Surat Resmi
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(app.id)}
                      className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Detail
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Detail Pengajuan */}
      <Modal
        isOpen={Boolean(detailSurat)}
        onClose={() => setDetailSurat(null)}
        title={`Detail Pengajuan ${detailSurat?.nomor_pengajuan || ''}`}
      >
        {detailSurat && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">{detailSurat.nama_layanan}</span>
              <StatusBadge status={detailSurat.status} />
            </div>

            {detailSurat.catatan_admin && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-900">
                <p className="text-xs font-bold uppercase">Catatan Aparat Desa</p>
                <p className="mt-1">{detailSurat.catatan_admin}</p>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
              {Object.entries(detailSurat.form_data || {}).map(([key, val]) => (
                <div key={key} className="px-4 py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <span className="text-xs font-semibold uppercase text-slate-500">{key.replace(/_/g, ' ')}</span>
                  <span className="font-medium text-slate-900">{String(val || '-')}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {detailSurat.lampiran_path && (
                <a
                  href={`${apiBase}/surat/${detailSurat.id}/files/lampiran`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="w-4 h-4" /> Lampiran Saya
                </a>
              )}
              {detailSurat.document_path && (
                <a
                  href={`${apiBase}/surat/${detailSurat.id}/files/document`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-desa-700 px-4 py-2 text-xs font-semibold text-white hover:bg-desa-800"
                >
                  <Download className="w-4 h-4" /> Unduh Dokumen Resmi
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

