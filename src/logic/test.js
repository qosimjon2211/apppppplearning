import assert from "node:assert";
import {
  initial,
  buildQuiz,
  grade,
  levelFor,
  weakest,
  strongest,
  ensureTopicSkills,
} from "./adapt.js";
import { questions, topics } from "../data/questions.js";

const s = initial(topics);
const quiz = buildQuiz(questions, "CSS", 1, 4);
assert.equal(quiz.length, 4);

const good = grade(
  s,
  quiz,
  Object.fromEntries(quiz.map((q) => [q.id, q.answer])),
  "2026-12-08T10:00:00.000Z"
);
assert.equal(good.skill.CSS, 82);
assert.equal(levelFor(82), 2);
assert.equal(strongest(good), "CSS");
assert.equal(good.streak, 1);
assert.equal(good.xp, 60); // 4*10 + 20 perfect bonus

// Consecutive day increments streak
const nextDay = grade(
  good,
  quiz,
  Object.fromEntries(quiz.map((q) => [q.id, q.answer])),
  "2026-12-09T10:00:00.000Z"
);
assert.equal(nextDay.streak, 2);

const bad = grade(s, quiz, {}, "2026-12-08T10:00:00.000Z");
assert.equal(bad.skill.CSS, 30);
assert.equal(levelFor(30), 0);
assert.equal(weakest(bad), "CSS");
assert.equal(bad.wrongIds.length, 4);

// New topic initialization
const expanded = ensureTopicSkills(bad, [...topics, "Python"]);
assert.equal(expanded.skill.Python, 50);

// Custom admin params
const customParams = { start: 40, gain: 10, loss: 10, mediumAt: 55, hardAt: 80 };
const customQuiz = grade(
  initial(["HTML"], customParams),
  buildQuiz(questions, "HTML", 0, 2),
  {},
  "2026-12-08T10:00:00.000Z",
  {},
  customParams
);
assert.equal(customQuiz.skill.HTML, 20);

console.log("adaptation tests passed");
