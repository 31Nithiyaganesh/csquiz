const bcrypt = require('bcryptjs');
const { getDb, serverTimestamp } = require('../config/firebase');
const { DEPARTMENTS, YEARS } = require('../config/constants');
const { signToken } = require('../middleware/auth');

async function ensureAdminAccount() {
  const db = getDb();
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@codearena.dev').toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || 'CodeArena@Admin2026';

  const snap = await db.collection('admins').limit(1).get();
  if (snap.empty) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await db.collection('admins').doc('primary_admin').set({
      adminId: 'primary_admin',
      email: adminEmail,
      username: 'admin',
      passwordHash,
      role: 'admin',
      createdAt: serverTimestamp(),
    });
  }
}

async function studentLogin(req, res, next) {
  try {
    const { name, department, year, registerNumber } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Student Name is required' });
    }
    if (!department || !DEPARTMENTS.includes(department)) {
      return res.status(400).json({ error: 'Valid Department is required' });
    }
    if (!year || !YEARS.includes(year)) {
      return res.status(400).json({ error: 'Valid Year is required' });
    }
    if (!registerNumber || !String(registerNumber).trim()) {
      return res.status(400).json({ error: 'Register Number is required' });
    }

    const cleanStudent = {
      name: String(name).trim(),
      department,
      year,
      registerNumber: String(registerNumber).trim().toUpperCase(),
      role: 'student',
    };

    const token = signToken(cleanStudent, '12h');

    return res.json({
      token,
      student: cleanStudent,
    });
  } catch (err) {
    next(err);
  }
}

async function adminLogin(req, res, next) {
  try {
    const { identifier, email, password } = req.body || {};
    const loginId = String(identifier || email || '').trim().toLowerCase();

    if (!loginId || !password) {
      return res.status(400).json({ error: 'Admin username/email and password are required' });
    }

    await ensureAdminAccount();
    const db = getDb();
    const snap = await db.collection('admins').limit(1).get();

    if (snap.empty) {
      return res.status(401).json({ error: 'Invalid administrator credentials' });
    }

    const adminDoc = snap.docs[0].data();
    const matchesIdentity =
      loginId === String(adminDoc.email || '').toLowerCase() ||
      loginId === String(adminDoc.username || '').toLowerCase();

    if (!matchesIdentity) {
      return res.status(401).json({ error: 'Invalid administrator credentials' });
    }

    const validPassword = await bcrypt.compare(String(password), adminDoc.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid administrator credentials' });
    }

    const adminUser = {
      adminId: adminDoc.adminId || snap.docs[0].id,
      email: adminDoc.email,
      username: adminDoc.username,
      role: 'admin',
    };

    const token = signToken(adminUser, '12h');

    return res.json({
      token,
      admin: adminUser,
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res) {
  return res.json({ user: req.user });
}

module.exports = {
  ensureAdminAccount,
  studentLogin,
  adminLogin,
  getMe,
};
