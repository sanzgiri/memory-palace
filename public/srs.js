// srs.js — Spaced Repetition (simplified SM-2)
// ----------------------------------------------
// Grades:
//   0 = Again  (forgot completely)
//   1 = Hard   (recalled with serious effort)
//   2 = Good   (recalled correctly)
//   3 = Easy   (effortless)
//
// Each memory item carries:
//   intervalDays, easeFactor, repetitions, dueDate (ISO), lastReviewedAt (ISO)

export const GRADE = Object.freeze({
  AGAIN: 0,
  HARD: 1,
  GOOD: 2,
  EASY: 3,
});

export function newSrsState(now = new Date()) {
  return {
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    dueDate: isoDate(now),
    lastReviewedAt: null,
  };
}

export function updateSrs(state, grade, now = new Date()) {
  let { intervalDays, easeFactor, repetitions } = state;

  if (grade === GRADE.AGAIN) {
    repetitions = 0;
    intervalDays = 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else {
    repetitions += 1;
    const diff = grade === GRADE.HARD ? -0.15 : grade === GRADE.GOOD ? 0 : 0.15;
    easeFactor = Math.max(1.3, easeFactor + diff);

    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 3;
    else intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
  }

  const due = new Date(now);
  due.setDate(due.getDate() + intervalDays);

  return {
    intervalDays,
    easeFactor,
    repetitions,
    dueDate: isoDate(due),
    lastReviewedAt: now.toISOString(),
  };
}

export function isDue(state, now = new Date()) {
  if (!state || !state.dueDate) return true;
  return state.dueDate <= isoDate(now);
}

export function daysUntilDue(state, now = new Date()) {
  if (!state || !state.dueDate) return 0;
  const due = new Date(state.dueDate + 'T00:00:00');
  const today = new Date(isoDate(now) + 'T00:00:00');
  return Math.round((due - today) / 86400000);
}

function isoDate(d) {
  return d.toISOString().slice(0, 10);
}
