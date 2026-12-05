const { pool } = require('../config/database');
const { successResponse } = require('../utils/apiResponse');

async function getUserDashboard(req, res, next) {
  try {
    const userId = req.user.id;

    const [[suratStats]] = await pool.execute(
      `SELECT
         COUNT(*) AS total_surat,
         SUM(CASE WHEN status IN ('Diajukan', 'Sedang Ditinjau', 'Perlu Perbaikan') THEN 1 ELSE 0 END) AS surat_proses,
         SUM(CASE WHEN status IN ('Disetujui', 'Selesai') THEN 1 ELSE 0 END) AS surat_selesai
       FROM surat_applications WHERE user_id = ?`,
      [userId]
    );

    const [[emergencyStats]] = await pool.execute(
      `SELECT COUNT(*) AS total_emergency,
              SUM(CASE WHEN status IN ('Baru', 'Diproses') THEN 1 ELSE 0 END) AS emergency_aktif
       FROM emergency_reports WHERE user_id = ?`,
      [userId]
    );

    const [[complaintStats]] = await pool.execute(
      `SELECT COUNT(*) AS total_complaints,
              SUM(CASE WHEN status IN ('Baru', 'Sedang Diproses') THEN 1 ELSE 0 END) AS complaints_aktif
       FROM complaints WHERE user_id = ?`,
      [userId]
    );

    const [[productStats]] = await pool.execute(
      `SELECT COUNT(*) AS total_products FROM products WHERE created_by = ?`,
      [userId]
    );

    const [latestSurat] = await pool.execute(
      `SELECT sa.id, sa.nomor_pengajuan, sa.status, sa.submitted_at, st.nama_layanan, st.kategori
       FROM surat_applications sa
       JOIN service_types st ON st.id = sa.service_type_id
       WHERE sa.user_id = ?
       ORDER BY sa.submitted_at DESC LIMIT 5`,
      [userId]
    );

    const [announcements] = await pool.execute(
      `SELECT id, kategori, judul, slug, ringkasan, gambar, published_at
       FROM posts
       WHERE status = 'published' AND kategori IN ('pengumuman', 'berita')
       ORDER BY COALESCE(published_at, created_at) DESC
       LIMIT 4`
    );

    return successResponse(res, {
      message: 'Ringkasan dashboard warga berhasil diambil.',
      data: {
        summary: {
          total_surat: Number(suratStats.total_surat || 0),
          surat_proses: Number(suratStats.surat_proses || 0),
          surat_selesai: Number(suratStats.surat_selesai || 0),
          total_emergency: Number(emergencyStats.total_emergency || 0),
          emergency_aktif: Number(emergencyStats.emergency_aktif || 0),
          total_complaints: Number(complaintStats.total_complaints || 0),
          complaints_aktif: Number(complaintStats.complaints_aktif || 0),
          total_products: Number(productStats.total_products || 0),
        },
        latestSurat,
        announcements,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getAdminDashboard(_req, res, next) {
  try {
    const [[userStats]] = await pool.execute(
      `SELECT
         SUM(CASE WHEN role = 'user' THEN 1 ELSE 0 END) AS total_warga,
         SUM(CASE WHEN role = 'user' AND status = 'active' THEN 1 ELSE 0 END) AS warga_aktif
       FROM users`
    );

    const [[suratStats]] = await pool.execute(
      `SELECT
         COUNT(*) AS total_surat,
         SUM(CASE WHEN status IN ('Diajukan', 'Sedang Ditinjau') THEN 1 ELSE 0 END) AS surat_menunggu
       FROM surat_applications`
    );

    const [[emergencyStats]] = await pool.execute(
      `SELECT COUNT(*) AS total_emergency,
              SUM(CASE WHEN status = 'Baru' THEN 1 ELSE 0 END) AS emergency_baru
       FROM emergency_reports`
    );

    const [[complaintStats]] = await pool.execute(
      `SELECT COUNT(*) AS total_complaints,
              SUM(CASE WHEN status IN ('Baru', 'Sedang Diproses') THEN 1 ELSE 0 END) AS complaints_terbuka
       FROM complaints`
    );

    const [[productStats]] = await pool.execute(
      `SELECT COUNT(*) AS total_products,
              SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS products_pending
       FROM products`
    );

    const [[postStats]] = await pool.execute(
      `SELECT COUNT(*) AS total_posts,
              SUM(CASE WHEN kategori = 'berita' THEN 1 ELSE 0 END) AS total_berita,
              SUM(CASE WHEN kategori = 'edukasi' THEN 1 ELSE 0 END) AS total_edukasi
       FROM posts`
    );

    const [latestSurat] = await pool.execute(
      `SELECT sa.id, sa.nomor_pengajuan, sa.status, sa.submitted_at, st.nama_layanan, u.nama AS pemohon_nama
       FROM surat_applications sa
       JOIN service_types st ON st.id = sa.service_type_id
       JOIN users u ON u.id = sa.user_id
       ORDER BY sa.submitted_at DESC LIMIT 5`
    );

    const [latestEmergency] = await pool.execute(
      `SELECT er.id, er.judul, er.jenis_kejadian, er.lokasi, er.status, er.created_at, u.nama AS pelapor_nama
       FROM emergency_reports er
       JOIN users u ON u.id = er.user_id
       ORDER BY er.created_at DESC LIMIT 5`
    );

    const [latestComplaints] = await pool.execute(
      `SELECT c.id, c.judul, c.status, c.created_at, u.nama AS pelapor_nama
       FROM complaints c
       JOIN users u ON u.id = c.user_id
       ORDER BY c.created_at DESC LIMIT 5`
    );

    const [auditLogs] = await pool.execute(
      `SELECT al.*, u.nama AS actor_nama
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ORDER BY al.created_at DESC LIMIT 8`
    );

    const [suratByStatus] = await pool.execute(
      `SELECT status, COUNT(*) AS jumlah FROM surat_applications GROUP BY status`
    );

    return successResponse(res, {
      message: 'Statistik dashboard admin berhasil diambil.',
      data: {
        stats: {
          total_warga: Number(userStats.total_warga || 0),
          warga_aktif: Number(userStats.warga_aktif || 0),
          total_surat: Number(suratStats.total_surat || 0),
          surat_menunggu: Number(suratStats.surat_menunggu || 0),
          total_emergency: Number(emergencyStats.total_emergency || 0),
          emergency_baru: Number(emergencyStats.emergency_baru || 0),
          total_complaints: Number(complaintStats.total_complaints || 0),
          complaints_terbuka: Number(complaintStats.complaints_terbuka || 0),
          total_products: Number(productStats.total_products || 0),
          products_pending: Number(productStats.products_pending || 0),
          total_posts: Number(postStats.total_posts || 0),
          total_berita: Number(postStats.total_berita || 0),
          total_edukasi: Number(postStats.total_edukasi || 0),
        },
        charts: {
          suratByStatus,
          layananPerbandingan: [
            { nama: 'E-Surat', jumlah: Number(suratStats.total_surat || 0) },
            { nama: 'Emergency', jumlah: Number(emergencyStats.total_emergency || 0) },
            { nama: 'E-Complain', jumlah: Number(complaintStats.total_complaints || 0) },
            { nama: 'Market UMKM', jumlah: Number(productStats.total_products || 0) },
          ],
        },
        latestSurat,
        latestEmergency,
        latestComplaints,
        auditLogs,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getUserDashboard,
  getAdminDashboard,
};

