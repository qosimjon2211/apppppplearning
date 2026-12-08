export const LEVELS = ["Easy", "Medium", "Hard"];
export const PARAMS = { start: 50, gain: 8, loss: 5, mediumAt: 60, hardAt: 75 };

export const initial = (topics, params = PARAMS) => ({
  skill: Object.fromEntries(topics.map((t) => [t, params.start])),
  misses: {},
  quizzes: [],
  log: [],
  byLevel: {
    0: { correct: 0, total: 0 },
    1: { correct: 0, total: 0 },
    2: { correct: 0, total: 0 },
  },
  streak: 0,
  lastDate: null,
  xp: 0,
  wrongIds: [],
});

/** Ensure any newly added topics exist in state.skill and byLevel is initialized. */
export function ensureTopicSkills(state, topics, params = PARAMS) {
  const skill = { ...(state.skill || {}) };
  let changed = false;
  for (const t of topics) {
    if (typeof skill[t] !== "number") {
      skill[t] = params.start;
      changed = true;
    }
  }
  const byLevel = state.byLevel || {
    0: { correct: 0, total: 0 },
    1: { correct: 0, total: 0 },
    2: { correct: 0, total: 0 },
  };
  if (!changed && state.byLevel) return state;
  return {
    ...state,
    skill,
    byLevel,
    streak: state.streak || 0,
    lastDate: state.lastDate || null,
    xp: state.xp || 0,
    wrongIds: Array.isArray(state.wrongIds) ? state.wrongIds : [],
  };
}

export const levelFor = (s, params = PARAMS) =>
  s >= params.hardAt ? 2 : s >= params.mediumAt ? 1 : 0;

export const weakest = (state, topics) => {
  const keys = topics?.length ? topics : Object.keys(state.skill);
  return [...keys].sort(
    (a, b) =>
      (state.skill[a] ?? 50) - (state.skill[b] ?? 50) ||
      (state.misses[b] || 0) - (state.misses[a] || 0)
  )[0];
};

export const strongest = (state, topics) => {
  const keys = topics?.length ? topics : Object.keys(state.skill);
  return [...keys].sort(
    (a, b) =>
      (state.skill[b] ?? 50) - (state.skill[a] ?? 50) ||
      (state.misses[a] || 0) - (state.misses[b] || 0)
  )[0];
};

const shuffle = (a) =>
  a
    .map((v) => [Math.random(), v])
    .sort((x, y) => x[0] - y[0])
    .map((p) => p[1]);

export function buildQuiz(all, topic, level, count) {
  return shuffle(all.filter((q) => q.topic === topic))
    .sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level))
    .slice(0, count)
    .map((q) => ({ ...q, options: shuffle(q.options) }));
}

function nextStreak(prevStreak, lastDate, isoDate) {
  const day = isoDate.slice(0, 10);
  if (!lastDate) return { streak: 1, lastDate: day };
  if (lastDate === day) return { streak: Math.max(1, prevStreak || 1), lastDate: day };
  const prevMs = Date.parse(lastDate + "T00:00:00Z");
  const currMs = Date.parse(day + "T00:00:00Z");
  const diffDays = Math.round((currMs - prevMs) / 86400000);
  return {
    streak: diffDays === 1 ? (prevStreak || 0) + 1 : 1,
    lastDate: day,
  };
}

export function grade(
  state,
  quiz,
  answers,
  date = new Date().toISOString(),
  meta = {},
  params = PARAMS
) {
  const topic = quiz[0].topic;
  const before = state.skill[topic] ?? params.start;
  const correct = quiz.filter((q) => answers[q.id] === q.answer).length;
  const wrong = quiz.length - correct;
  const after = Math.max(
    0,
    Math.min(100, before + correct * params.gain - wrong * params.loss)
  );
  const misses = { ...state.misses, [topic]: (state.misses[topic] || 0) + wrong };

  const prevByLevel = state.byLevel || {
    0: { correct: 0, total: 0 },
    1: { correct: 0, total: 0 },
    2: { correct: 0, total: 0 },
  };
  const byLevel = {
    0: { ...prevByLevel[0] },
    1: { ...prevByLevel[1] },
    2: { ...prevByLevel[2] },
  };
  const wrongSet = new Set(state.wrongIds || []);
  for (const q of quiz) {
    const lvl = q.level ?? 0;
    if (!byLevel[lvl]) byLevel[lvl] = { correct: 0, total: 0 };
    byLevel[lvl].total += 1;
    if (answers[q.id] === q.answer) {
      byLevel[lvl].correct += 1;
      wrongSet.delete(q.id);
    } else {
      wrongSet.add(q.id);
    }
  }

  const { streak, lastDate } = nextStreak(state.streak, state.lastDate, date);
  const earnedXp = correct * 10 + (wrong === 0 && quiz.length > 0 ? 20 : 0);
  const xp = (state.xp || 0) + earnedXp;

  const note = `${topic}: ${correct}/${quiz.length} correct, proficiency ${before} → ${after}. Suggested difficulty ${LEVELS[levelFor(before, params)]} → ${LEVELS[levelFor(after, params)]}.`;
  const entry = {
    date,
    topic,
    correct,
    total: quiz.length,
    mode: meta.mode || "exam",
    durationSec: meta.durationSec ?? null,
    xp: earnedXp,
  };

  const next = {
    ...state,
    skill: { ...state.skill, [topic]: after },
    misses,
    quizzes: [entry, ...state.quizzes],
    log: [],
    byLevel,
    streak,
    lastDate,
    xp,
    wrongIds: Array.from(wrongSet),
  };
  next.log = [`${note} Weakest topic is now ${weakest(next)}.`, ...state.log];
  return next;
}
