const crypto = require('crypto');
const { getDb, serverTimestamp } = require('../config/firebase');
const { CATEGORIES, DIFFICULTIES } = require('../config/constants');
const { toIsoString } = require('../utils/quizUtils');

async function getQuestions(req, res, next) {
  try {
    const db = getDb();
    const { search = '', category = '', difficulty = '' } = req.query;

    const snap = await db.collection('questions').get();
    let questions = snap.docs.map((doc) => {
      const d = doc.data();
      return {
        ...d,
        questionId: d.questionId || doc.id,
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      };
    });

    if (category && category !== 'All') {
      questions = questions.filter((q) => q.category === category);
    }
    if (difficulty && difficulty !== 'All') {
      questions = questions.filter((q) => q.difficulty === difficulty);
    }
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      questions = questions.filter(
        (q) =>
          (q.questionText || '').toLowerCase().includes(term) ||
          (q.category || '').toLowerCase().includes(term)
      );
    }

    questions.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    return res.json({ questions, total: questions.length });
  } catch (err) {
    next(err);
  }
}

function validateQuestionPayload(body) {
  const { questionText, category, difficulty, options, correctAnswer } = body || {};

  if (!questionText || !String(questionText).trim()) {
    return 'Question text is required';
  }
  if (!category || !CATEGORIES.includes(category)) {
    return 'Valid programming category is required';
  }
  if (!difficulty || !DIFFICULTIES.includes(difficulty)) {
    return 'Valid difficulty level is required';
  }
  if (!options || !options.A || !options.B || !options.C || !options.D) {
    return 'All four options (A, B, C, D) are required';
  }
  if (!['A', 'B', 'C', 'D'].includes(correctAnswer)) {
    return 'Correct answer must be A, B, C, or D';
  }
  return null;
}

async function createQuestion(req, res, next) {
  try {
    const validationError = validateQuestionPayload(req.body);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const db = getDb();
    const questionId = crypto.randomUUID();
    const { questionText, category, difficulty, options, correctAnswer, explanation = '' } = req.body;

    const docData = {
      questionId,
      questionText: String(questionText).trim(),
      category,
      difficulty,
      options: {
        A: String(options.A).trim(),
        B: String(options.B).trim(),
        C: String(options.C).trim(),
        D: String(options.D).trim(),
      },
      correctAnswer,
      explanation: String(explanation || '').trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await db.collection('questions').doc(questionId).set(docData);

    return res.status(201).json({
      question: {
        ...docData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateQuestion(req, res, next) {
  try {
    const { id } = req.params;
    const validationError = validateQuestionPayload(req.body);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const db = getDb();
    const ref = db.collection('questions').doc(id);
    const existing = await ref.get();
    if (!existing.exists) {
      return res.status(404).json({ error: 'Question not found' });
    }

    const { questionText, category, difficulty, options, correctAnswer, explanation = '' } = req.body;
    const updateData = {
      questionText: String(questionText).trim(),
      category,
      difficulty,
      options: {
        A: String(options.A).trim(),
        B: String(options.B).trim(),
        C: String(options.C).trim(),
        D: String(options.D).trim(),
      },
      correctAnswer,
      explanation: String(explanation || '').trim(),
      updatedAt: serverTimestamp(),
    };

    await ref.update(updateData);
    const updatedSnap = await ref.get();
    const updated = updatedSnap.data();

    return res.json({
      question: {
        ...updated,
        createdAt: toIsoString(updated.createdAt),
        updatedAt: toIsoString(updated.updatedAt),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteQuestion(req, res, next) {
  try {
    const { id } = req.params;
    const db = getDb();
    const ref = db.collection('questions').doc(id);
    const existing = await ref.get();
    if (!existing.exists) {
      return res.status(404).json({ error: 'Question not found' });
    }

    await ref.delete();
    return res.json({ message: 'Question deleted successfully', questionId: id });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};
