const crypto = require('crypto');

function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateRoomCode() {
  const digits = crypto.randomInt(10000, 99999);
  return `CA${digits}`;
}

function toIsoString(val) {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (typeof val.toDate === 'function') return val.toDate().toISOString();
  if (val instanceof Date) return val.toISOString();
  if (val._seconds !== undefined) return new Date(val._seconds * 1000).toISOString();
  return String(val);
}

function sortLeaderboard(entries) {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const ta = typeof a.completionTime === 'number' ? a.completionTime : Number.MAX_SAFE_INTEGER;
    const tb = typeof b.completionTime === 'number' ? b.completionTime : Number.MAX_SAFE_INTEGER;
    if (ta !== tb) return ta - tb;
    const sa = toIsoString(a.submittedAt) || '';
    const sb = toIsoString(b.submittedAt) || '';
    return sa.localeCompare(sb);
  });
}

function assignRanks(sortedEntries) {
  return sortedEntries.map((entry, idx) => {
    if (idx === 0) return { ...entry, rank: 1 };
    const prev = sortedEntries[idx - 1];
    const sameScore = entry.score === prev.score;
    const sameTime = entry.completionTime === prev.completionTime;
    return {
      ...entry,
      rank: sameScore && sameTime ? undefined : idx + 1,
    };
  }).reduce((acc, item, idx) => {
    if (item.rank === undefined && idx > 0) {
      item.rank = acc[idx - 1].rank;
    }
    acc.push(item);
    return acc;
  }, []);
}

module.exports = {
  shuffleArray,
  generateRoomCode,
  toIsoString,
  sortLeaderboard,
  assignRanks,
};
