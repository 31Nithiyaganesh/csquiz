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

async function adminRegister(req, res, next) {
  try {
    const { name, username, email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanUsername = String(username || name || '').trim().toLowerCase();
    const displayName = String(name || username || cleanEmail).trim();

    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Admin Email / ID and Password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    await ensureAdminAccount();
    const db = getDb();
    const snap = await db.collection('admins').get();

    const duplicate = snap.docs.find((d) => {
      const a = d.data();
      return (
        String(a.email || '').toLowerCase() === cleanEmail ||
        (cleanUsername && String(a.username || '').toLowerCase() === cleanUsername)
      );
    });

    if (duplicate) {
      return res.status(409).json({ error: 'An admin account with this Email or Username already exists' });
    }

    const adminId = `admin_${Date.now()}`;
    const passwordHash = await bcrypt.hash(String(password), 10);
    const adminDoc = {
      adminId,
      name: displayName,
      email: cleanEmail,
      username: cleanUsername || cleanEmail,
      passwordHash,
      role: 'admin',
      createdAt: serverTimestamp(),
    };

    await db.collection('admins').doc(adminId).set(adminDoc);

    const adminUser = {
      adminId,
      name: adminDoc.name,
      email: adminDoc.email,
      username: adminDoc.username,
      role: 'admin',
    };

    const token = signToken(adminUser, '12h');
    return res.status(201).json({ token, admin: adminUser });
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
    const snap = await db.collection('admins').get();

    if (snap.empty) {
      return res.status(401).json({ error: 'Invalid administrator credentials' });
    }

    const matchedDoc = snap.docs.find((d) => {
      const a = d.data();
      return (
        loginId === String(a.email || '').toLowerCase() ||
        loginId === String(a.username || '').toLowerCase() ||
        loginId === String(a.name || '').toLowerCase()
      );
    });

    if (!matchedDoc) {
      return res.status(401).json({ error: 'Invalid administrator credentials' });
    }

    const adminDoc = matchedDoc.data();
    const validPassword = await bcrypt.compare(String(password), adminDoc.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid administrator credentials' });
    }

    const adminUser = {
      adminId: adminDoc.adminId || matchedDoc.id,
      name: adminDoc.name || adminDoc.username || 'Admin',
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
  adminRegister,
  adminLogin,
  getMe,
};
