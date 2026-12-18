const express = require('express');
const {
  createRoom,
  getRoomByCode,
  joinRoom,
  getQuizForStudent,
  saveProgress,
  submitQuiz,
  streamRoomEvents,
} = require('../controllers/roomController');
const { updateRoomStatus } = require('../controllers/adminController');
const { ROOM_STATUSES } = require('../config/constants');
const { requireAdmin, requireStudent } = require('../middleware/auth');

const router = express.Router();

router.post('/', requireAdmin, createRoom);
router.get('/:roomCode', getRoomByCode);
router.get('/:roomCode/events', streamRoomEvents);
router.post('/:roomCode/join', requireStudent, joinRoom);
router.get('/:roomCode/quiz', requireStudent, getQuizForStudent);
router.post('/:roomCode/progress', requireStudent, saveProgress);
router.post('/:roomCode/submit', requireStudent, submitQuiz);

router.post('/:roomCode/start', requireAdmin, (req, res, next) =>
  updateRoomStatus(req, res, next, ROOM_STATUSES.ACTIVE)
);
router.post('/:roomCode/close', requireAdmin, (req, res, next) =>
  updateRoomStatus(req, res, next, ROOM_STATUSES.CLOSED)
);
router.post('/:roomCode/complete', requireAdmin, (req, res, next) =>
  updateRoomStatus(req, res, next, ROOM_STATUSES.COMPLETED)
);

module.exports = router;
