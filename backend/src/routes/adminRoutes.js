const express = require('express');
const { authenticate, requireRole } = require('../middlewares/auth');
const {
  uploadPostImage,
  uploadSuratHasil,
  uploadGalleryImage,
  uploadVillageAssets,
} = require('../middlewares/upload');

const dashboardController = require('../controllers/dashboardController');
const userController = require('../controllers/userController');
const suratController = require('../controllers/suratController');
const emergencyController = require('../controllers/emergencyController');
const complaintController = require('../controllers/complaintController');
const marketController = require('../controllers/marketController');
const postController = require('../controllers/postController');
const demografiController = require('../controllers/demografiController');
const keuanganController = require('../controllers/keuanganController');
const villageController = require('../controllers/villageController');

const router = express.Router();

// Seluruh route /api/admin/* wajib login dan memiliki role admin
router.use(authenticate, requireRole('admin'));

// Dashboard
router.get('/dashboard', dashboardController.getAdminDashboard);

// Manajemen Warga
router.get('/users', userController.listUsers);
router.get('/users/:id', userController.getUserDetail);
router.put('/users/:id', userController.updateUserByAdmin);
router.patch('/users/:id/status', userController.updateUserStatus);

// Manajemen E-Surat
router.get('/surat', suratController.adminListSurat);
router.patch('/surat/:id/status', suratController.adminUpdateSuratStatus);
router.post('/surat/:id/document', uploadSuratHasil.single('document'), suratController.adminUploadSuratDocument);

// Manajemen Emergency
router.get('/emergency', emergencyController.adminListEmergency);
router.patch('/emergency/:id/status', emergencyController.adminUpdateEmergencyStatus);

// Manajemen Pengaduan
router.get('/complaints', complaintController.adminListComplaints);
router.patch('/complaints/:id/status', complaintController.adminUpdateComplaintStatus);

// Manajemen Market
router.get('/products', marketController.adminListProducts);
router.patch('/products/:id/status', marketController.adminUpdateProductStatus);

// Manajemen Berita & Edukasi
router.get('/posts', postController.adminListPosts);
router.post('/posts', uploadPostImage.single('gambar'), postController.adminCreatePost);
router.put('/posts/:id', uploadPostImage.single('gambar'), postController.adminUpdatePost);
router.delete('/posts/:id', postController.adminDeletePost);

// Manajemen Demografi
router.get('/demografi', demografiController.adminListDemografi);
router.post('/demografi', demografiController.adminCreateDemografi);
router.put('/demografi/:id', demografiController.adminUpdateDemografi);
router.delete('/demografi/:id', demografiController.adminDeleteDemografi);

// Manajemen Keuangan
router.get('/keuangan', keuanganController.adminListKeuangan);
router.post('/keuangan', keuanganController.adminCreateKeuangan);
router.put('/keuangan/:id', keuanganController.adminUpdateKeuangan);
router.delete('/keuangan/:id', keuanganController.adminDeleteKeuangan);

// Profil Desa & Galeri
router.put(
  '/profil-desa',
  uploadVillageAssets.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'banner', maxCount: 1 },
  ]),
  villageController.adminUpdateProfilDesa
);
router.post('/gallery', uploadGalleryImage.single('gambar'), villageController.adminCreateGallery);
router.delete('/gallery/:id', villageController.adminDeleteGallery);

module.exports = router;

