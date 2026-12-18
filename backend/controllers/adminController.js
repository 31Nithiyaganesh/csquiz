const { getDb, serverTimestamp } = require('../config/firebase');
const { ROOM_STATUSES } = require('../config/constants');
const { toIsoString, sortLeaderboard, assignRanks } = require('../utils/quizUtils');
const { broadcastRoomEvent } = require('../services/realtimeService');

async function buildRoomLeaderboard(db, roomId) {
  const [pSnap, sSnap] = await Promise.all([
    db.collection('participants').where('roomId', '==', roomId).get(),
    db.collection('submissions').where('roomId', '==', roomId).get(),
  ]);

  const participantsMap = new Map();
  pSnap.docs.forEach((doc) => {
    const p = doc.data();
    participantsMap.set(p.participantId || doc.id, p);
  });

  const submissionsMap = new Map();
  sSnap.docs.forEach((doc) => {
    const s = doc.data();
    submissionsMap.set(s.participantId, s);
  });

  const submittedEntries = [];
  const pendingEntries = [];

  for (const [pId, p] of participantsMap.entries()) {
    const sub = submissionsMap.get(pId);
    if (sub && sub.status === 'submitted') {
      submittedEntries.push({
        submissionId: sub.submissionId,
        participantId: pId,
        studentName: p.name,
        registerNumber: p.registerNumber,
        department: p.department,
        year: p.year,
        totalQuestions: sub.totalQuestions,
        correctCount: sub.correctCount,
        incorrectCount: sub.incorrectCount,
        unansweredCount: sub.unansweredCount,
        score: sub.score,
        completionTime: sub.completionTime,
        submittedAt: toIsoString(sub.submittedAt),
        submissionStatus: 'Submitted',
      });
    } else {
      pendingEntries.push({
        submissionId: sub ? sub.submissionId : null,
        participantId: pId,
        studentName: p.name,
        registerNumber: p.registerNumber,
        department: p.department,
        year: p.year,
        totalQuestions: sub ? sub.totalQuestions : 0,
        correctCount: 0,
        incorrectCount: 0,
        unansweredCount: sub ? sub.totalQuestions : 0,
        score: 0,
        completionTime: null,
        submittedAt: null,
        submissionStatus: sub && sub.status === 'in_progress' ? 'In Progress' : 'Joined',
      });
    }
  }

  const rankedSubmitted = assignRanks(sortLeaderboard(submittedEntries));
  const combined = [...rankedSubmitted, ...pendingEntries.map((e) => ({ ...e, rank: '-' }))];
  const podium = rankedSubmitted.slice(0, 3);

  return {
    rankedSubmitted,
    allEntries: combined,
    podium,
    totalParticipants: participantsMap.size,
    completedParticipants: submittedEntries.length,
  };
}

async function getDashboardOverview(req, res, next) {
  try {
    const db = getDb();
    const [qSnap, rSnap, pSnap, sSnap] = await Promise.all([
      db.collection('questions').get(),
      db.collection('rooms').get(),
      db.collection('participants').get(),
      db.collection('submissions').get(),
    ]);

    const rooms = rSnap.docs.map((d) => ({
      ...d.data(),
      createdAt: toIsoString(d.data().createdAt),
      startedAt: toIsoString(d.data().startedAt),
      completedAt: toIsoString(d.data().completedAt),
    }));

    const activeRooms = rooms.filter((r) => r.status === ROOM_STATUSES.ACTIVE || r.status === ROOM_STATUSES.WAITING);
    const completedRooms = rooms.filter((r) => r.status === ROOM_STATUSES.COMPLETED || r.status === ROOM_STATUSES.CLOSED);

    const recentCompetitions = [...rooms]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 5);

    const submittedSubs = sSnap.docs
      .map((d) => ({
        ...d.data(),
        submittedAt: toIsoString(d.data().submittedAt),
      }))
      .filter((s) => s.status === 'submitted')
      .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));

    const recentSubmissions = submittedSubs.slice(0, 8).map((s) => ({
      submissionId: s.submissionId,
      studentName: s.participantName,
      registerNumber: s.registerNumber,
      competitionName: s.competitionName,
      roomCode: s.roomCode,
      score: s.score,
      totalQuestions: s.totalQuestions,
      completionTime: s.completionTime,
      submittedAt: s.submittedAt,
    }));

    const latestWinners = [];
    for (const room of completedRooms.slice(0, 3)) {
      const { podium } = await buildRoomLeaderboard(db, room.roomId);
      if (podium.length > 0) {
        latestWinners.push({
          roomId: room.roomId,
          competitionName: room.competitionName,
          roomCode: room.roomCode,
          winner: podium[0],
        });
      }
    }

    return res.json({
      stats: {
        totalQuestions: qSnap.size,
        totalCompetitions: rooms.length,
        activeRooms: activeRooms.length,
        totalParticipants: pSnap.size,
        completedCompetitions: completedRooms.length,
      },
      recentCompetitions,
      recentSubmissions,
      latestWinners,
    });
  } catch (err) {
    next(err);
  }
}

async function getAdminRooms(req, res, next) {
  try {
    const db = getDb();
    const [rSnap, pSnap, sSnap] = await Promise.all([
      db.collection('rooms').get(),
      db.collection('participants').get(),
      db.collection('submissions').get(),
    ]);

    const pCountByRoom = new Map();
    pSnap.docs.forEach((d) => {
      const rId = d.data().roomId;
      pCountByRoom.set(rId, (pCountByRoom.get(rId) || 0) + 1);
    });

    const cCountByRoom = new Map();
    sSnap.docs.forEach((d) => {
      const s = d.data();
      if (s.status === 'submitted') {
        cCountByRoom.set(s.roomId, (cCountByRoom.get(s.roomId) || 0) + 1);
      }
    });

    const rooms = rSnap.docs
      .map((doc) => {
        const d = doc.data();
        return {
          ...d,
          roomId: d.roomId || doc.id,
          participantCount: pCountByRoom.get(d.roomId || doc.id) || 0,
          completedCount: cCountByRoom.get(d.roomId || doc.id) || 0,
          createdAt: toIsoString(d.createdAt),
          startedAt: toIsoString(d.startedAt),
          completedAt: toIsoString(d.completedAt),
        };
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    return res.json({ rooms });
  } catch (err) {
    next(err);
  }
}

async function getRoomParticipants(req, res, next) {
  try {
    const db = getDb();
    const { roomId } = req.params;
    const { allEntries, totalParticipants, completedParticipants } = await buildRoomLeaderboard(db, roomId);
    return res.json({
      participants: allEntries,
      totalParticipants,
      completedParticipants,
    });
  } catch (err) {
    next(err);
  }
}

async function updateRoomStatus(req, res, next, targetStatus) {
  try {
    const db = getDb();
    const { roomCode } = req.params;
    const snap = await db.collection('rooms').where('roomCode', '==', roomCode.toUpperCase()).limit(1).get();
    if (snap.empty) {
      return res.status(404).json({ error: 'Room not found' });
    }

    const doc = snap.docs[0];
    const room = doc.data();
    const updateData = { status: targetStatus };

    if (targetStatus === ROOM_STATUSES.ACTIVE) {
      updateData.startedAt = room.startedAt || serverTimestamp();
    } else if (targetStatus === ROOM_STATUSES.COMPLETED || targetStatus === ROOM_STATUSES.CLOSED) {
      updateData.completedAt = room.completedAt || serverTimestamp();
    }

    await db.collection('rooms').doc(doc.id).update(updateData);

    const updatedSnap = await db.collection('rooms').doc(doc.id).get();
    const updatedRoom = updatedSnap.data();

    broadcastRoomEvent(room.roomCode, `room_${targetStatus.toLowerCase()}`, {
      status: targetStatus,
      startedAt: toIsoString(updatedRoom.startedAt),
      completedAt: toIsoString(updatedRoom.completedAt),
    });

    return res.json({
      room: {
        ...updatedRoom,
        createdAt: toIsoString(updatedRoom.createdAt),
        startedAt: toIsoString(updatedRoom.startedAt),
        completedAt: toIsoString(updatedRoom.completedAt),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getRoomResults(req, res, next) {
  try {
    const db = getDb();
    const { roomId } = req.params;
    const roomSnap = await db.collection('rooms').doc(roomId).get();
    if (!roomSnap.exists) {
      return res.status(404).json({ error: 'Competition room not found' });
    }

    const room = roomSnap.data();
    const leaderboard = await buildRoomLeaderboard(db, roomId);

    return res.json({
      room: {
        ...room,
        createdAt: toIsoString(room.createdAt),
        startedAt: toIsoString(room.startedAt),
        completedAt: toIsoString(room.completedAt),
      },
      results: leaderboard.allEntries.map((r) => ({
        ...r,
        competitionName: room.competitionName,
        roomCode: room.roomCode,
      })),
      podium: leaderboard.podium,
      totalParticipants: leaderboard.totalParticipants,
      completedParticipants: leaderboard.completedParticipants,
    });
  } catch (err) {
    next(err);
  }
}

async function getSubmissionDetail(req, res, next) {
  try {
    const db = getDb();
    const { submissionId } = req.params;
    const subSnap = await db.collection('submissions').doc(submissionId).get();
    if (!subSnap.exists) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    const sub = subSnap.data();
    const qIds = sub.questionIds || [];
    const qSnap = await db.collection('questions').get();
    const qMap = new Map();
    qSnap.docs.forEach((d) => {
      const q = d.data();
      qMap.set(q.questionId || d.id, q);
    });

    const studentQMap = new Map();
    (sub.studentQuestions || []).forEach((sq) => {
      studentQMap.set(sq.questionId, sq);
    });

    const analysis = qIds.map((qId, idx) => {
      const origQ = qMap.get(qId);
      const studentQ = studentQMap.get(qId);
      const mapping = (sub.optionMappings && sub.optionMappings[qId]) || {};
      const chosenDisplay = (sub.selectedAnswers && sub.selectedAnswers[qId]) || null;
      const chosenOriginal = chosenDisplay ? mapping[chosenDisplay] || chosenDisplay : null;
      const correctOriginal = (sub.correctAnswers && sub.correctAnswers[qId]) || origQ?.correctAnswer;

      let status = 'unanswered';
      let marks = 0;
      if (chosenOriginal) {
        if (chosenOriginal === correctOriginal) {
          status = 'correct';
          marks = 1;
        } else {
          status = 'incorrect';
        }
      }

      const options = origQ?.options || {};
      return {
        index: idx + 1,
        questionId: qId,
        questionText: origQ?.questionText || studentQ?.questionText || 'Question deleted',
        category: origQ?.category || studentQ?.category || '',
        difficulty: origQ?.difficulty || studentQ?.difficulty || '',
        options,
        selectedAnswerKey: chosenOriginal,
        selectedAnswerText: chosenOriginal ? options[chosenOriginal] || null : null,
        correctAnswerKey: correctOriginal,
        correctAnswerText: correctOriginal ? options[correctOriginal] || null : null,
        status,
        marks,
        explanation: origQ?.explanation || '',
      };
    });

    return res.json({
      submission: {
        submissionId: sub.submissionId,
        participantName: sub.participantName,
        registerNumber: sub.registerNumber,
        department: sub.department,
        year: sub.year,
        competitionName: sub.competitionName,
        roomCode: sub.roomCode,
        score: sub.score,
        correctCount: sub.correctCount,
        incorrectCount: sub.incorrectCount,
        unansweredCount: sub.unansweredCount,
        totalQuestions: sub.totalQuestions,
        completionTime: sub.completionTime,
        submittedAt: toIsoString(sub.submittedAt),
        status: sub.status,
      },
      analysis,
    });
  } catch (err) {
    next(err);
  }
}

async function getLeaderboard(req, res, next) {
  try {
    const db = getDb();
    const { roomId } = req.params;
    const roomSnap = await db.collection('rooms').doc(roomId).get();
    if (!roomSnap.exists) {
      return res.status(404).json({ error: 'Room not found' });
    }
    const room = roomSnap.data();
    const leaderboard = await buildRoomLeaderboard(db, roomId);
    return res.json({
      room: {
        ...room,
        createdAt: toIsoString(room.createdAt),
        startedAt: toIsoString(room.startedAt),
        completedAt: toIsoString(room.completedAt),
      },
      podium: leaderboard.podium,
      leaderboard: leaderboard.rankedSubmitted,
      allEntries: leaderboard.allEntries,
    });
  } catch (err) {
    next(err);
  }
}

async function getCompetitionHistory(req, res, next) {
  try {
    const db = getDb();
    const { search = '', date = '' } = req.query;
    const rSnap = await db.collection('rooms').get();

    let rooms = rSnap.docs
      .map((d) => ({
        ...d.data(),
        roomId: d.data().roomId || d.id,
        createdAt: toIsoString(d.data().createdAt),
        startedAt: toIsoString(d.data().startedAt),
        completedAt: toIsoString(d.data().completedAt),
      }))
      .filter(
        (r) =>
          r.status === ROOM_STATUSES.COMPLETED ||
          r.status === ROOM_STATUSES.CLOSED
      );

    if (search.trim()) {
      const term = search.trim().toLowerCase();
      rooms = rooms.filter(
        (r) =>
          (r.competitionName || '').toLowerCase().includes(term) ||
          (r.roomCode || '').toLowerCase().includes(term)
      );
    }

    if (date.trim()) {
      rooms = rooms.filter((r) => (r.createdAt || '').startsWith(date.trim()));
    }

    rooms.sort((a, b) => (b.completedAt || b.createdAt || '').localeCompare(a.completedAt || a.createdAt || ''));

    const history = await Promise.all(
      rooms.map(async (room) => {
        const lb = await buildRoomLeaderboard(db, room.roomId);
        return {
          ...room,
          participantCount: lb.totalParticipants,
          completedCount: lb.completedParticipants,
          winner: lb.podium[0] || null,
          secondPlace: lb.podium[1] || null,
          thirdPlace: lb.podium[2] || null,
        };
      })
    );

    return res.json({ history });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboardOverview,
  getAdminRooms,
  getRoomParticipants,
  updateRoomStatus,
  getRoomResults,
  getSubmissionDetail,
  getLeaderboard,
  getCompetitionHistory,
};
