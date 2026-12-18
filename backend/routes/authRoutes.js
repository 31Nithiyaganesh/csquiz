const express = require('express');
const { studentLogin, adminLogin, getMe } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/student/login', studentLogin);
router.post('/admin/login', adminLogin);
router.get('/auth/me', requireAuth, getMe);

module.exports = router;
