const express = require('express');
const demografiController = require('../controllers/demografiController');
const keuanganController = require('../controllers/keuanganController');
const villageController = require('../controllers/villageController');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, requireRole } = require('../middlewares/auth');

const router = express.Router();

router.get('/demografi', demografiController.getPublicDemografi);
router.get('/keuangan', keuanganController.getPublicKeuangan);
router.get('/profil-desa', villageController.getPublicProfilDesa);
router.get('/gallery', villageController.listGallery);
router.get('/user/dashboard', authenticate, requireRole('user', 'admin'), dashboardController.getUserDashboard);

module.exports = router;

