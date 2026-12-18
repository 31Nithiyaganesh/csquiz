require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { initFirebase, isFirebaseConfigured } = require('./config/firebase');
const { ensureAdminAccount } = require('./controllers/authController');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const questionRoutes = require('./routes/questionRoutes');
const roomRoutes = require('./routes/roomRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'CodeArena API',
    firebase: isFirebaseConfigured(),
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api', authRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

app.use(errorHandler);

async function startServer() {
  initFirebase();
  await ensureAdminAccount();

  app.listen(PORT, () => {
    console.log(`[CodeArena] Backend server running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[CodeArena] Startup error:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
