const crypto = require('crypto');
const { getDb, serverTimestamp } = require('../config/firebase');
const { ROOM_STATUSES } = require('../config/constants');
const { shuffleArray, generateRoomCode, toIsoString } = require('../utils/quizUtils');
const { addSubscriber, broadcastRoomEvent } = require('../services/realtimeService');

async function getMatchingQuestions(db, categories, difficulty) {
  const snap = await db.collection('questions').get();
  let questions = snap.docs.map((doc) => ({
    ...doc.data(),
    questionId: doc.data().questionId || doc.id,
  }));

  if (Array.isArray(categories) && categories.length > 0 && !categories.includes('All')) {
    questions = questions.filter((q) => categories.includes(q.category));
  }
  if (difficulty && difficulty !== 'All') {
    questions = questions.filter((q) => q.difficulty === difficulty);
  }
  return questions;
}

async function createRoom(req, res, next) {
  try {
    const {
      competitionName,
      description = '',
      categories = ['All'],
      difficulty = 'All',
      totalQuestions,
      duration,
      maxParticipants = null,
      lateJoinAllowed = false,
      startImmediately = false,
    } = req.body || {};

    if (!competitionName || !String(competitionName).trim()) {
      return res.status(400).json({ error: 'Competition Name is required' });
    }

    const numQuestions = Number(totalQuestions);
    const numDuration = Number(duration);
    if (!Number.isInteger(numQuestions) || numQuestions < 1 || numQuestions > 200) {
      return res.status(400).json({ error: 'Number of Questions must be between 1 and 200' });
    }
    if (!Number.isFinite(numDuration) || numDuration < 1 || numDuration > 300) {
      return res.status(400).json({ error: 'Duration must be between 1 and 300 minutes' });
    }

    const parsedMax =
      maxParticipants !== null && maxParticipants !== '' && maxParticipants !== undefined
        ? Number(maxParticipants)
        : null;
    if (parsedMax !== null && (!Number.isInteger(parsedMax) || parsedMax < 1)) {
      return res.status(400).json({ error: 'Maximum Participants must be a positive integer' });
    }

    const db = getDb();
    const normalizedCategories =
      Array.isArray(categories) && categories.length > 0 ? categories : ['All'];
    const matching = await getMatchingQuestions(db, normalizedCategories, difficulty);

    if (matching.length < numQuestions) {
      return res.status(400).json({
        error: `Only ${matching.length} matching questions available in the question bank, but ${numQuestions} requested.`,
      });
    }

    // Generate unique roomCode
    let roomCode = generateRoomCode();
    for (let i = 0; i < 10; i += 1) {
      const existing = await db.collection('rooms').where('roomCode', '==', roomCode).limit(1).get();
      if (existing.empty) break;
      roomCode = generateRoomCode();
    }

    const roomId = crypto.randomUUID();
    const status = startImmediately ? ROOM_STATUSES.ACTIVE : ROOM_STATUSES.WAITING;
    const roomData = {
      roomId,
      roomCode,
      competitionName: String(competitionName).trim(),
      description: String(description || '').trim(),
      categories: normalizedCategories,
      difficulty,
      totalQuestions: numQuestions,
      duration: numDuration,
      maxParticipants: parsedMax,
      lateJoinAllowed: Boolean(lateJoinAllowed),
      status,
      createdAt: serverTimestamp(),
      startedAt: startImmediately ? serverTimestamp() : null,
      completedAt: null,
      createdBy: req.user.adminId || req.user.email,
    };

    await db.collection('rooms').doc(roomId).set(roomData);

    return res.status(201).json({
      room: {
        ...roomData,
        createdAt: new Date().toISOString(),
        startedAt: startImmediately ? new Date().toISOString() : null,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function findRoomByCode(db, roomCode) {
  const code = String(roomCode || '').trim().toUpperCase();
  if (!code) return null;
  const snap = await db.collection('rooms').where('roomCode', '==', code).limit(1).get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return { id: doc.id, ...doc.data() };
}

function sanitizeRoomForStudent(room, participantCount = 0) {
  return {
    roomId: room.roomId || room.id,
    roomCode: room.roomCode,
    competitionName: room.competitionName,
    description: room.description || '',
    categories: room.categories,
    difficulty: room.difficulty,
    totalQuestions: room.totalQuestions,
    duration: room.duration,
    maxParticipants: room.maxParticipants,
    lateJoinAllowed: Boolean(room.lateJoinAllowed),
    status: room.status,
    startedAt: toIsoString(room.startedAt),
    createdAt: toIsoString(room.createdAt),
    participantCount,
  };
}

async function getRoomByCode(req, res, next) {
  try {
    const db = getDb();
    const room = await findRoomByCode(db, req.params.roomCode);
    if (!room) {
      return res.status(404).json({ error: 'Invalid room code. Competition room not found.' });
    }

    const pSnap = await db.collection('participants').where('roomId', '==', room.roomId).get();
    return res.json({
      room: sanitizeRoomForStudent(room, pSnap.size),
    });
  } catch (err) {
    next(err);
  }
}

async function joinRoom(req, res, next) {
  try {
    const db = getDb();
    const room = await findRoomByCode(db, req.params.roomCode);
    if (!room) {
      return res.status(404).json({ error: 'Invalid room code. Please check and try again.' });
    }

    if (room.status === ROOM_STATUSES.CLOSED || room.status === ROOM_STATUSES.COMPLETED) {
      return res.status(403).json({ error: `This competition is ${room.status.toLowerCase()} and no longer accepting participants.` });
    }

    const regNo = String(req.user.registerNumber || '').trim().toUpperCase();
    const pSnap = await db.collection('participants').where('roomId', '==', room.roomId).get();
    const existingParticipantDoc = pSnap.docs.find(
      (d) => String(d.data().registerNumber || '').toUpperCase() === regNo
    );

    if (existingParticipantDoc) {
      const existingParticipant = existingParticipantDoc.data();
      const subId = `${room.roomId}_${existingParticipant.participantId}`;
      const subSnap = await db.collection('submissions').doc(subId).get();
      const alreadySubmitted = subSnap.exists && subSnap.data().status === 'submitted';

      return res.json({
        participant: existingParticipant,
        room: sanitizeRoomForStudent(room, pSnap.size),
        alreadySubmitted,
        resumed: true,
      });
    }

    if (room.status === ROOM_STATUSES.ACTIVE && !room.lateJoinAllowed) {
      return res.status(403).json({
        error: 'This competition has already started and late joining is disabled.',
      });
    }

    if (room.maxParticipants && pSnap.size >= room.maxParticipants) {
      return res.status(403).json({
        error: 'This competition room has reached its maximum participant limit.',
      });
    }

    const participantId = crypto.randomUUID();
    const participantData = {
      participantId,
      name: req.user.name,
      department: req.user.department,
      year: req.user.year,
      registerNumber: regNo,
      roomId: room.roomId,
      roomCode: room.roomCode,
      joinedAt: serverTimestamp(),
    };

    await db.collection('participants').doc(participantId).set(participantData);
    broadcastRoomEvent(room.roomCode, 'participant_joined', {
      participantCount: pSnap.size + 1,
      participant: {
        participantId,
        name: participantData.name,
        department: participantData.department,
        year: participantData.year,
        registerNumber: participantData.registerNumber,
      },
    });

    return res.status(201).json({
      participant: {
        ...participantData,
        joinedAt: new Date().toISOString(),
      },
      room: sanitizeRoomForStudent(room, pSnap.size + 1),
      alreadySubmitted: false,
      resumed: false,
    });
  } catch (err) {
    next(err);
  }
}

async function getQuizForStudent(req, res, next) {
  try {
    const db = getDb();
    const room = await findRoomByCode(db, req.params.roomCode);
    if (!room) {
      return res.status(404).json({ error: 'Competition room not found' });
    }

    const regNo = String(req.user.registerNumber || '').trim().toUpperCase();
    const pSnap = await db.collection('participants').where('roomId', '==', room.roomId).get();
    const pDoc = pSnap.docs.find(
      (d) => String(d.data().registerNumber || '').toUpperCase() === regNo
    );

    if (!pDoc) {
      return res.status(403).json({ error: 'You must join the room before starting the quiz' });
    }

    const participant = pDoc.data();
    const subId = `${room.roomId}_${participant.participantId}`;
    const subRef = db.collection('submissions').doc(subId);
    const existingSub = await subRef.get();

    if (existingSub.exists) {
      const subData = existingSub.data();
      if (subData.status === 'submitted') {
        return res.json({
          alreadySubmitted: true,
          submittedAt: toIsoString(subData.submittedAt),
          room: sanitizeRoomForStudent(room, pSnap.size),
        });
      }

      if (room.status === ROOM_STATUSES.WAITING) {
        return res.status(409).json({ error: 'Competition has not started yet', status: room.status });
      }

      return res.json({
        alreadySubmitted: false,
        room: sanitizeRoomForStudent(room, pSnap.size),
        questions: subData.studentQuestions || [],
        selectedAnswers: subData.selectedAnswers || {},
        currentIndex: subData.currentIndex || 0,
        startedAt: toIsoString(subData.startedAt),
      });
    }

    if (room.status !== ROOM_STATUSES.ACTIVE) {
      return res.status(409).json({
        error: `Competition is currently ${room.status}.`,
        status: room.status,
      });
    }

    const pool = await getMatchingQuestions(db, room.categories, room.difficulty);
    if (pool.length < room.totalQuestions) {
      return res.status(500).json({ error: 'Not enough questions in the bank to generate quiz.' });
    }

    const selectedQuestions = shuffleArray(pool).slice(0, room.totalQuestions);
    const optionKeys = ['A', 'B', 'C', 'D'];

    const studentQuestions = [];
    const optionMappings = {};
    const correctAnswers = {};
    const questionIds = [];

    for (const q of selectedQuestions) {
      const shuffledOriginalKeys = shuffleArray(optionKeys);
      const randomizedOptions = {};
      const mapping = {};

      optionKeys.forEach((displayKey, idx) => {
        const origKey = shuffledOriginalKeys[idx];
        randomizedOptions[displayKey] = q.options[origKey];
        mapping[displayKey] = origKey;
      });

      questionIds.push(q.questionId);
      optionMappings[q.questionId] = mapping;
      correctAnswers[q.questionId] = q.correctAnswer;

      // IMPORTANT: Never include correctAnswer or explanation in studentQuestions!
      studentQuestions.push({
        questionId: q.questionId,
        questionText: q.questionText,
        category: q.category,
        difficulty: q.difficulty,
        options: randomizedOptions,
      });
    }

    const nowIso = new Date().toISOString();
    const sessionDoc = {
      submissionId: subId,
      participantId: participant.participantId,
      participantName: participant.name,
      registerNumber: participant.registerNumber,
      department: participant.department,
      year: participant.year,
      roomId: room.roomId,
      roomCode: room.roomCode,
      competitionName: room.competitionName,
      questionIds,
      studentQuestions,
      optionMappings,
      correctAnswers,
      selectedAnswers: {},
      currentIndex: 0,
      score: 0,
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: room.totalQuestions,
      totalQuestions: room.totalQuestions,
      completionTime: null,
      startedAt: nowIso,
      submittedAt: null,
      status: 'in_progress',
    };

    await subRef.set(sessionDoc);

    return res.json({
      alreadySubmitted: false,
      room: sanitizeRoomForStudent(room, pSnap.size),
      questions: studentQuestions,
      selectedAnswers: {},
      currentIndex: 0,
      startedAt: nowIso,
    });
  } catch (err) {
    next(err);
  }
}

async function saveProgress(req, res, next) {
  try {
    const db = getDb();
    const room = await findRoomByCode(db, req.params.roomCode);
    if (!room) {
      return res.status(404).json({ error: 'Competition room not found' });
    }

    const regNo = String(req.user.registerNumber || '').trim().toUpperCase();
    const pSnap = await db.collection('participants').where('roomId', '==', room.roomId).get();
    const pDoc = pSnap.docs.find(
      (d) => String(d.data().registerNumber || '').toUpperCase() === regNo
    );
    if (!pDoc) {
      return res.status(403).json({ error: 'Participant not found in room' });
    }

    const subId = `${room.roomId}_${pDoc.data().participantId}`;
    const subRef = db.collection('submissions').doc(subId);
    const subSnap = await subRef.get();

    if (!subSnap.exists) {
      return res.status(404).json({ error: 'Quiz session not found' });
    }
    if (subSnap.data().status === 'submitted') {
      return res.status(409).json({ error: 'Quiz already submitted' });
    }

    const { selectedAnswers, currentIndex } = req.body || {};
    const updatePayload = {};
    if (selectedAnswers && typeof selectedAnswers === 'object') {
      updatePayload.selectedAnswers = selectedAnswers;
    }
    if (typeof currentIndex === 'number' && currentIndex >= 0) {
      updatePayload.currentIndex = currentIndex;
    }

    if (Object.keys(updatePayload).length > 0) {
      await subRef.update(updatePayload);
    }

    return res.json({ saved: true });
  } catch (err) {
    next(err);
  }
}

async function submitQuiz(req, res, next) {
  try {
    const db = getDb();
    const room = await findRoomByCode(db, req.params.roomCode);
    if (!room) {
      return res.status(404).json({ error: 'Competition room not found' });
    }

    const regNo = String(req.user.registerNumber || '').trim().toUpperCase();
    const pSnap = await db.collection('participants').where('roomId', '==', room.roomId).get();
    const pDoc = pSnap.docs.find(
      (d) => String(d.data().registerNumber || '').toUpperCase() === regNo
    );

    if (!pDoc) {
      return res.status(403).json({ error: 'Participant not found in room' });
    }

    const participant = pDoc.data();
    const subId = `${room.roomId}_${participant.participantId}`;
    const subRef = db.collection('submissions').doc(subId);
    const incomingAnswers = (req.body && req.body.selectedAnswers) || {};

    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(subRef);
      if (!snap.exists) {
        const err = new Error('Quiz session not found');
        err.statusCode = 404;
        throw err;
      }

      const sub = snap.data();
      if (sub.status === 'submitted') {
        const err = new Error('Quiz has already been submitted. Multiple submissions are not allowed.');
        err.statusCode = 409;
        throw err;
      }

      const finalSelected = { ...(sub.selectedAnswers || {}), ...incomingAnswers };
      const questionIds = sub.questionIds || [];
      const optionMappings = sub.optionMappings || {};
      const correctAnswers = sub.correctAnswers || {};

      let correctCount = 0;
      let incorrectCount = 0;
      let unansweredCount = 0;
      const mappedSelectedOriginalKeys = {};

      for (const qId of questionIds) {
        const chosenDisplayKey = finalSelected[qId];
        if (!chosenDisplayKey || !['A', 'B', 'C', 'D'].includes(chosenDisplayKey)) {
          unansweredCount += 1;
          mappedSelectedOriginalKeys[qId] = null;
        } else {
          const mapping = optionMappings[qId] || {};
          const originalKey = mapping[chosenDisplayKey] || chosenDisplayKey;
          mappedSelectedOriginalKeys[qId] = originalKey;
          if (originalKey === correctAnswers[qId]) {
            correctCount += 1;
          } else {
            incorrectCount += 1;
          }
        }
      }

      const score = correctCount;
      const nowMs = Date.now();
      const startIso = toIsoString(sub.startedAt) || toIsoString(room.startedAt);
      const startMs = startIso ? new Date(startIso).getTime() : nowMs;
      const rawSeconds = Math.max(1, Math.round((nowMs - startMs) / 1000));
      const maxSeconds = (room.duration || 60) * 60;
      const completionTime = Math.min(rawSeconds, maxSeconds);
      const submittedAtIso = new Date(nowMs).toISOString();

      await tx.update(subRef, {
        selectedAnswers: finalSelected,
        mappedSelectedOriginalKeys,
        score,
        correctCount,
        incorrectCount,
        unansweredCount,
        completionTime,
        submittedAt: submittedAtIso,
        status: 'submitted',
      });

      return {
        submittedAt: submittedAtIso,
        totalQuestions: questionIds.length,
        completionTime,
      };
    });

    broadcastRoomEvent(room.roomCode, 'submission_received', {
      participantId: participant.participantId,
      participantName: participant.name,
    });

    // Do NOT expose score or correct answers to the student while competition is active
    return res.json({
      message: 'Quiz submitted successfully',
      submittedAt: result.submittedAt,
      totalQuestions: result.totalQuestions,
    });
  } catch (err) {
    next(err);
  }
}

function streamRoomEvents(req, res) {
  const { roomCode } = req.params;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ roomCode: roomCode.toUpperCase() })}\n\n`);
  addSubscriber(roomCode, res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
  });
}

module.exports = {
  createRoom,
  getRoomByCode,
  joinRoom,
  getQuizForStudent,
  saveProgress,
  submitQuiz,
  streamRoomEvents,
  findRoomByCode,
};
