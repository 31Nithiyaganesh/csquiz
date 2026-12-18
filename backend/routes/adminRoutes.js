const express = require('express');
const {
  getDashboardOverview,
  getAdminRooms,
  getRoomParticipants,
  getRoomResults,
  getSubmissionDetail,
  getLeaderboard,
  getCompetitionHistory,
} = require('../controllers/adminController');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAdmin);

router.get('/overview', getDashboardOverview);
router.get('/rooms', getAdminRooms);
router.get('/rooms/:roomId/participants', getRoomParticipants);
router.get('/results/:roomId', getRoomResults);
router.get('/submissions/:submissionId', getSubmissionDetail);
router.get('/leaderboard/:roomId', getLeaderboard);
router.get('/history', getCompetitionHistory);

module.exports = router;
