const fs = require('fs');
const { pool } = require('../config/database');
const { suratCreateSchema, suratStatusSchema } = require('../validators/schemas');
const { successResponse, errorResponse, parsePagination } = require('../utils/apiResponse');
const { safeJsonParse } = require('../utils/slugify');
const { recordAuditLog } = require('../utils/auditLogger');
const { toPrivateUploadPath, resolvePrivateFile } = require('../middlewares/upload');

function formatServiceType(row) {
  return {
    ...row,
    persyaratan: safeJsonParse(row.persyaratan, []),
    form_schema: safeJsonParse(row.form_schema, []),
  };
}

function formatSuratRow(row) {
  return {
    ...row,
    form_data: safeJsonParse(row.form_data, {}),
    persyaratan: row.persyaratan ? safeJsonParse(row.persyaratan, []) : undefined,
    form_schema: row.form_schema ? safeJsonParse(row.form_schema, []) : undefined,
  };
}

async function generateNomorPengajuan() {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `SRT-${ym}-`;
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS cnt FROM surat_applications WHERE nomor_pengajuan LIKE ?`,
    [`${prefix}%`]
  );
  const seq = String(rows[0].cnt + 1).padStart(4, '0');
  const randomTail = Math.floor(100 + Math.random() * 900);
  return `${prefix}${seq}-${randomTail}`;
}

async function listServiceTypes(req, res, next) {
  try {
    const kategori = (req.query.kategori || '').trim();
    const conditions = ['is_active = 1'];
    const params = [];

    if (kategori) {
      conditions.push('kategori = ?');
      params.push(kategori);
    }

    const [rows] = await pool.execute(
      `SELECT * FROM service_types WHERE ${conditions.join(' AND ')} ORDER BY id ASC`,
      params
    );

    return successResponse(res, {
      message: 'Daftar jenis layanan E-Surat berhasil diambil.',
      data: rows.map(formatServiceType),
    });
  } catch (err) {
    next(err);
  }
}

async function listUserSurat(req, res, next) {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const status = (req.query.status || '').trim();

    const conditions = ['sa.user_id = ?'];
    const params = [req.user.id];

    if (status) {
      conditions.push('sa.status = ?');
      params.push(status);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total FROM surat_applications sa ${whereClause}`,
      params
    );
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT sa.*, st.nama_layanan, st.kategori AS kategori_layanan, st.kode_layanan,
              proc.nama AS processed_by_nama
       FROM surat_applications sa
       JOIN service_types st ON st.id = sa.service_type_id
       LEFT JOIN users proc ON proc.id = sa.processed_by
       ${whereClause}
       ORDER BY sa.submitted_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return successResponse(res, {
      message: 'Riwayat pengajuan surat Anda berhasil diambil.',
      data: rows.map(formatSuratRow),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getSuratDetail(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.execute(
      `SELECT sa.*, st.nama_layanan, st.kategori AS kategori_layanan, st.persyaratan, st.form_schema,
              u.nik AS pemohon_nik, u.nama AS pemohon_nama, u.no_hp AS pemohon_no_hp, u.alamat AS pemohon_alamat,
              proc.nama AS processed_by_nama
       FROM surat_applications sa
       JOIN service_types st ON st.id = sa.service_type_id
       JOIN users u ON u.id = sa.user_id
       LEFT JOIN users proc ON proc.id = sa.processed_by
       WHERE sa.id = ? LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return errorResponse(res, { statusCode: 404, message: 'Pengajuan surat tidak ditemukan.' });
    }

    const surat = rows[0];
    if (req.user.role !== 'admin' && surat.user_id !== req.user.id) {
      return errorResponse(res, { statusCode: 403, message: 'Anda tidak berhak mengakses pengajuan surat ini.' });
    }

    return successResponse(res, {
      message: 'Detail pengajuan surat berhasil diambil.',
      data: formatSuratRow(surat),
    });
  } catch (err) {
    next(err);
  }
}

async function createSurat(req, res, next) {
  try {
    const parsed = suratCreateSchema.parse(req.body);
    const formData = typeof parsed.form_data === 'string'
      ? safeJsonParse(parsed.form_data, null)
      : parsed.form_data;

    if (!formData || typeof formData !== 'object' || Array.isArray(formData)) {
      return errorResponse(res, { statusCode: 400, message: 'Format data formulir surat tidak valid.' });
    }

    const [serviceRows] = await pool.execute(
      'SELECT * FROM service_types WHERE id = ? AND is_active = 1 LIMIT 1',
      [parsed.service_type_id]
    );
    if (serviceRows.length === 0) {
      return errorResponse(res, { statusCode: 404, message: 'Jenis layanan surat tidak ditemukan atau tidak aktif.' });
    }

    const serviceType = formatServiceType(serviceRows[0]);
    for (const field of serviceType.form_schema) {
      if (field.required) {
        const val = formData[field.name];
        if (val === undefined || val === null || String(val).trim() === '') {
          return errorResponse(res, {
            statusCode: 400,
            message: `Kolom "${field.label}" wajib diisi.`,
          });
        }
      }
    }

    const nomorPengajuan = await generateNomorPengajuan();
    const lampiranPath = req.file ? toPrivateUploadPath(req.file, 'surat_lampiran') : null;

    const [result] = await pool.execute(
      `INSERT INTO surat_applications (nomor_pengajuan, user_id, service_type_id, form_data, lampiran_path, status)
       VALUES (?, ?, ?, ?, ?, 'Diajukan')`,
      [nomorPengajuan, req.user.id, serviceType.id, JSON.stringify(formData), lampiranPath]
    );

    const [createdRows] = await pool.execute(
      `SELECT sa.*, st.nama_layanan, st.kategori AS kategori_layanan
       FROM surat_applications sa
       JOIN service_types st ON st.id = sa.service_type_id
       WHERE sa.id = ? LIMIT 1`,
      [result.insertId]
    );

    return successResponse(res, {
      statusCode: 201,
      message: `Pengajuan surat berhasil dikirim dengan nomor ${nomorPengajuan}.`,
      data: formatSuratRow(createdRows[0]),
    });
  } catch (err) {
    next(err);
  }
}

async function updateSuratByUser(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [existingRows] = await pool.execute(
      'SELECT * FROM surat_applications WHERE id = ? LIMIT 1',
      [id]
    );
    if (existingRows.length === 0) {
      return errorResponse(res, { statusCode: 404, message: 'Pengajuan surat tidak ditemukan.' });
    }

    const existing = existingRows[0];
    if (existing.user_id !== req.user.id) {
      return errorResponse(res, { statusCode: 403, message: 'Anda tidak berhak mengubah pengajuan surat ini.' });
    }

    if (!['Diajukan', 'Perlu Perbaikan'].includes(existing.status)) {
      return errorResponse(res, {
        statusCode: 400,
        message: `Pengajuan dengan status "${existing.status}" tidak dapat diubah lagi oleh pemohon.`,
      });
    }

    const rawFormData = req.body.form_data;
    const formData = typeof rawFormData === 'string'
      ? safeJsonParse(rawFormData, null)
      : rawFormData;

    if (!formData || typeof formData !== 'object') {
      return errorResponse(res, { statusCode: 400, message: 'Data formulir perbaikan wajib diisi.' });
    }

    const newLampiran = req.file ? toPrivateUploadPath(req.file, 'surat_lampiran') : existing.lampiran_path;
    const nextStatus = existing.status === 'Perlu Perbaikan' ? 'Diajukan' : existing.status;

    await pool.execute(
      `UPDATE surat_applications
       SET form_data = ?, lampiran_path = ?, status = ?
       WHERE id = ?`,
      [JSON.stringify(formData), newLampiran, nextStatus, id]
    );

    const [updated] = await pool.execute(
      `SELECT sa.*, st.nama_layanan, st.kategori AS kategori_layanan
       FROM surat_applications sa
       JOIN service_types st ON st.id = sa.service_type_id
       WHERE sa.id = ? LIMIT 1`,
      [id]
    );

    return successResponse(res, {
      message: 'Pengajuan surat berhasil diperbarui.',
      data: formatSuratRow(updated[0]),
    });
  } catch (err) {
    next(err);
  }
}

async function adminListSurat(req, res, next) {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const status = (req.query.status || '').trim();
    const serviceTypeId = req.query.service_type_id ? Number(req.query.service_type_id) : null;
    const search = (req.query.search || '').trim();

    const conditions = [];
    const params = [];

    if (status) {
      conditions.push('sa.status = ?');
      params.push(status);
    }
    if (serviceTypeId) {
      conditions.push('sa.service_type_id = ?');
      params.push(serviceTypeId);
    }
    if (search) {
      conditions.push('(sa.nomor_pengajuan LIKE ? OR u.nama LIKE ? OR u.nik LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM surat_applications sa
       JOIN users u ON u.id = sa.user_id
       ${whereClause}`,
      params
    );
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT sa.*, st.nama_layanan, st.kategori AS kategori_layanan,
              u.nama AS pemohon_nama, u.nik AS pemohon_nik, u.no_hp AS pemohon_no_hp,
              proc.nama AS processed_by_nama
       FROM surat_applications sa
       JOIN service_types st ON st.id = sa.service_type_id
       JOIN users u ON u.id = sa.user_id
       LEFT JOIN users proc ON proc.id = sa.processed_by
       ${whereClause}
       ORDER BY sa.submitted_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return successResponse(res, {
      message: 'Daftar pengajuan E-Surat berhasil diambil.',
      data: rows.map(formatSuratRow),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function adminUpdateSuratStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const parsed = suratStatusSchema.parse(req.body);

    const [existingRows] = await pool.execute(
      'SELECT id, nomor_pengajuan, status FROM surat_applications WHERE id = ? LIMIT 1',
      [id]
    );
    if (existingRows.length === 0) {
      return errorResponse(res, { statusCode: 404, message: 'Pengajuan surat tidak ditemukan.' });
    }

    if (parsed.status === 'Ditolak' && (!parsed.catatan_admin || parsed.catatan_admin.length < 3)) {
      return errorResponse(res, {
        statusCode: 400,
        message: 'Alasan penolakan pada catatan admin wajib diisi saat menolak pengajuan.',
      });
    }

    await pool.execute(
      `UPDATE surat_applications
       SET status = ?, catatan_admin = ?, processed_by = ?
       WHERE id = ?`,
      [parsed.status, parsed.catatan_admin || null, req.user.id, id]
    );

    await recordAuditLog({
      userId: req.user.id,
      aktivitas: 'UPDATE_SURAT_STATUS',
      tabelTerkait: 'surat_applications',
      recordId: id,
      deskripsi: `Admin mengubah status surat ${existingRows[0].nomor_pengajuan} dari "${existingRows[0].status}" menjadi "${parsed.status}".`,
    });

    const [updated] = await pool.execute(
      `SELECT sa.*, st.nama_layanan, st.kategori AS kategori_layanan,
              u.nama AS pemohon_nama, u.nik AS pemohon_nik, proc.nama AS processed_by_nama
       FROM surat_applications sa
       JOIN service_types st ON st.id = sa.service_type_id
       JOIN users u ON u.id = sa.user_id
       LEFT JOIN users proc ON proc.id = sa.processed_by
       WHERE sa.id = ? LIMIT 1`,
      [id]
    );

    return successResponse(res, {
      message: `Status pengajuan berhasil diperbarui menjadi ${parsed.status}.`,
      data: formatSuratRow(updated[0]),
    });
  } catch (err) {
    next(err);
  }
}

async function adminUploadSuratDocument(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!req.file) {
      return errorResponse(res, { statusCode: 400, message: 'File dokumen hasil layanan wajib diunggah.' });
    }

    const [existingRows] = await pool.execute(
      'SELECT id, nomor_pengajuan, status FROM surat_applications WHERE id = ? LIMIT 1',
      [id]
    );
    if (existingRows.length === 0) {
      return errorResponse(res, { statusCode: 404, message: 'Pengajuan surat tidak ditemukan.' });
    }

    const docPath = toPrivateUploadPath(req.file, 'surat_hasil');
    const nextStatus = req.body.mark_completed === 'false' ? existingRows[0].status : 'Selesai';

    await pool.execute(
      `UPDATE surat_applications
       SET document_path = ?, status = ?, processed_by = ?
       WHERE id = ?`,
      [docPath, nextStatus, req.user.id, id]
    );

    await recordAuditLog({
      userId: req.user.id,
      aktivitas: 'UPLOAD_SURAT_DOCUMENT',
      tabelTerkait: 'surat_applications',
      recordId: id,
      deskripsi: `Admin mengunggah dokumen hasil layanan untuk pengajuan ${existingRows[0].nomor_pengajuan}.`,
    });

    return successResponse(res, {
      message: 'Dokumen hasil layanan berhasil diunggah.',
      data: { id, document_path: docPath, status: nextStatus },
    });
  } catch (err) {
    next(err);
  }
}

async function downloadSuratFile(req, res, next) {
  try {
    const id = Number(req.params.id);
    const kind = req.params.kind; // 'lampiran' | 'document'
    const [rows] = await pool.execute(
      'SELECT id, user_id, lampiran_path, document_path, nomor_pengajuan FROM surat_applications WHERE id = ? LIMIT 1',
      [id]
    );
    if (rows.length === 0) {
      return errorResponse(res, { statusCode: 404, message: 'Pengajuan surat tidak ditemukan.' });
    }

    const surat = rows[0];
    if (req.user.role !== 'admin' && surat.user_id !== req.user.id) {
      return errorResponse(res, { statusCode: 403, message: 'Anda tidak berhak mengunduh dokumen ini.' });
    }

    const storedPath = kind === 'lampiran' ? surat.lampiran_path : surat.document_path;
    const fullPath = resolvePrivateFile(storedPath);
    if (!fullPath || !fs.existsSync(fullPath)) {
      return errorResponse(res, { statusCode: 404, message: 'File dokumen tidak tersedia.' });
    }

    return res.download(fullPath);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listServiceTypes,
  listUserSurat,
  getSuratDetail,
  createSurat,
  updateSuratByUser,
  adminListSurat,
  adminUpdateSuratStatus,
  adminUploadSuratDocument,
  downloadSuratFile,
};

