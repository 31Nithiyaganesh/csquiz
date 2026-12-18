const { app } = require('../backend/server');
const { initFirebase } = require('../backend/config/firebase');
const { ensureAdminAccount } = require('../backend/controllers/authController');

let initialized = false;
let initPromise = null;

async function ensureInitialized() {
  if (initialized) return;
  if (!initPromise) {
    initPromise = (async () => {
      initFirebase();
      await ensureAdminAccount();
      initialized = true;
    })();
  }
  await initPromise;
}

module.exports = async (req, res) => {
  await ensureInitialized();
  return app(req, res);
};
