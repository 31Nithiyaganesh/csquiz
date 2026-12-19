const express = require('express');
const { studentLogin, adminRegister, adminLogin, getMe } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/student/login', studentLogin);
router.post('/admin/register', adminRegister);
router.post('/admin/login', adminLogin);
router.get('/auth/me', requireAuth, getMe);

module.exports = router;
