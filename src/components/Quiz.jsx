import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { LEVELS, buildQuiz, grade, levelFor, weakest } from "../logic/adapt";

const TIMER_OPTS = [
  ["off", "No timer"],
  ["15q", "15s per question"],
  ["30q", "30s per question"],
  ["60t", "60s total"],
];

export default function Quiz({
  state,
  save,
  questions,
  topics,
  params,
  bookmarks,
  toggleBookmark,
}) {
  const location = useLocation();
  const go = useNavigate();

  const [topic, setTopic] = useState(location.state?.topic || "auto");
  const [level, setLevel] = useState("auto");
  const [count, setCount] = useState("4");
  const [mode, setMode] = useState("exam"); // "exam" | "practice"
  const [timerMode, setTimerMode] = useState("off");

  const [quiz, setQuiz] = useState(null);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const [lastEarnedXp, setLastEarnedXp] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const startTimeRef = useRef(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const wrongQuestions = useMemo(
    () => questions.filter((q) => (state.wrongIds || []).includes(q.id)),
    [questions, state.wrongIds]
  );
  const bookmarkedQuestions = useMemo(
    () => questions.filter((q) => bookmarks.includes(q.id)),
    [questions, bookmarks]
  );

  const launchQuizList = (list, selectedMode = mode) => {
    if (!list.length) return;
    setQuiz(list);
    setMode(selectedMode);
    setI(0);
    setAnswers({});
    setDone(false);
    startTimeRef.current = Date.now();
    if (timerMode === "15q") setSecondsLeft(15);
    else if (timerMode === "30q") setSecondsLeft(30);
    else if (timerMode === "60t") setSecondsLeft(60);
    else setSecondsLeft(null);
  };

  const start = () => {
    const t = topic === "auto" ? weakest(state, topics) : topic;
    const targetLevel =
      level === "auto" ? levelFor(state.skill[t] ?? params.start, params) : +level;
    const topicPool = questions.filter((q) => q.topic === t);
    const num = count === "all" ? topicPool.length : Math.min(+count, topicPool.length);
    const built = buildQuiz(questions, t, targetLevel, num);
    launchQuizList(built, mode);
  };

  useEffect(() => {
    if (location.state?.special === "mistakes" && wrongQuestions.length) {
      launchQuizList(wrongQuestions.slice(0, 8), "practice");
    } else if (location.state?.special === "bookmarks" && bookmarkedQuestions.length) {
      launchQuizList(bookmarkedQuestions.slice(0, 8), "practice");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finishQuiz = (currentQuiz = quiz, currentAnswers = answers) => {
    const durationSec = startTimeRef.current
      ? Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
      : 0;
    setElapsedSec(durationSec);
    const nextState = grade(
      state,
      currentQuiz,
      currentAnswers,
      new Date().toISOString(),
      { mode, durationSec },
      params
    );
    setLastEarnedXp(nextState.quizzes[0]?.xp || 0);
    save(nextState);
    setDone(true);
    setSecondsLeft(null);
  };

  // Countdown timer
  useEffect(() => {
    if (!quiz || done || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      if (timerMode === "60t") {
        finishQuiz(quiz, answers);
      } else {
        // per-question timer expired
        if (i < quiz.length - 1) {
          setI((prev) => prev + 1);
          setSecondsLeft(timerMode === "15q" ? 15 : 30);
        } else {
          finishQuiz(quiz, answers);
        }
      }
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => (s !== null ? s - 1 : null)), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz, done, secondsLeft, i, timerMode]);

  // Reset per-question timer on question change
  const goToQuestion = (nextIdx) => {
    setI(nextIdx);
    if (timerMode === "15q") setSecondsLeft(15);
    else if (timerMode === "30q") setSecondsLeft(30);
  };

  // Keyboard shortcuts during active quiz
  useEffect(() => {
    if (!quiz || done) return;
    const q = quiz[i];
    const onKey = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= q.options.length) {
        if (mode === "practice" && answers[q.id]) return;
        setAnswers((prev) => ({ ...prev, [q.id]: q.options[num - 1] }));
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        if (!answers[q.id]) return;
        if (i < quiz.length - 1) goToQuestion(i + 1);
        else finishQuiz(quiz, answers);
      } else if (e.key === "ArrowLeft" && i > 0) {
        goToQuestion(i - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz, done, i, answers, mode]);

  const select = (label, value, set, opts) => (
    <label className="block text-sm">
      <span className="text-slate-300">{label}</span>
      <select
        className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 p-2.5 text-slate-100"
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {opts.map(([v, n]) => (
          <option key={v} value={v}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );

  if (!quiz) {
    const adaptiveTopic = weakest(state, topics);
    return (
      <div className="space-y-4">
        <div className="panel space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-xl font-bold">Configure Quiz</h1>
            <div className="flex rounded-lg border border-white/10 bg-slate-900/80 p-1 text-sm">
              {[
                ["exam", "Exam Mode"],
                ["practice", "Practice (Instant)"],
              ].map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded-md px-3 py-1 transition ${
                    mode === m ? "bg-violet-600 font-semibold text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {select("Topic", topic, setTopic, [
              ["auto", `Adaptive (${adaptiveTopic})`],
              ...topics.map((t) => [t, t]),
            ])}
            {select("Difficulty", level, setLevel, [
              ["auto", "Adaptive"],
              ...LEVELS.map((l, n) => [String(n), l]),
            ])}
            {select("Questions", count, setCount, [
              ["2", "2 questions"],
              ["4", "4 questions"],
              ["6", "6 questions"],
              ["8", "8 questions"],
              ["all", "All available"],
            ])}
            {select("Timer", timerMode, setTimerMode, TIMER_OPTS)}
          </div>

          <p className="text-xs text-slate-400">
            {mode === "practice"
              ? "Practice mode reveals the correct answer and explanation immediately after each selection."
              : "Exam mode grades all answers at the end. Keyboard shortcuts: 1-3 to select, Enter/Arrows to navigate."}
          </p>

          <div className="flex flex-wrap gap-3">
            <button className="btn flex items-center gap-2" onClick={start}>
              <Play size={16} /> Start quiz
            </button>
            {wrongQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => launchQuizList(wrongQuestions.slice(0, 8), "practice")}
                className="flex items-center gap-2 rounded-lg border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                <RotateCcw size={15} /> Review Mistakes ({wrongQuestions.length})
              </button>
            )}
            {bookmarkedQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => launchQuizList(bookmarkedQuestions.slice(0, 8), "practice")}
                className="flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                <Bookmark size={15} /> Bookmarked ({bookmarkedQuestions.length})
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (done) {
    const correctCount = quiz.filter((q) => answers[q.id] === q.answer).length;
    const pct = Math.round((correctCount / quiz.length) * 100);
    const wrongInThisQuiz = quiz.filter((q) => answers[q.id] !== q.answer);

    return (
      <div className="space-y-4">
        <div className="panel space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold">
              {correctCount} of {quiz.length} correct ({pct}%)
            </h2>
            <div className="flex items-center gap-3 text-sm">
              <span className="flex items-center gap-1 rounded-full bg-violet-500/20 px-3 py-1 text-violet-200">
                <Sparkles size={14} /> +{lastEarnedXp} XP
              </span>
              <span className="flex items-center gap-1 text-slate-400">
                <Clock size={14} /> {elapsedSec}s
              </span>
            </div>
          </div>
          {state.log[0] && <p className="text-sm text-slate-300">{state.log[0]}</p>}
        </div>

        <div className="space-y-3">
          {quiz.map((q) => {
            const isCorrect = answers[q.id] === q.answer;
            const isBookmarked = bookmarks.includes(q.id);
            return (
              <div key={q.id} className="panel space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{q.text}</p>
                  <button
                    type="button"
                    title="Bookmark question"
                    onClick={() => toggleBookmark(q.id)}
                    className={`shrink-0 rounded p-1 ${
                      isBookmarked ? "text-amber-400" : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    <Bookmark size={16} fill={isBookmarked ? "currentColor" : "none"} />
                  </button>
                </div>
                <p
                  className={`flex items-center gap-1.5 text-sm ${
                    isCorrect ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {isCorrect ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                  Your answer: {answers[q.id] || "Unanswered"}
                </p>
                {!isCorrect && (
                  <p className="text-sm text-emerald-300">Correct answer: {q.answer}</p>
                )}
                <p className="text-xs text-slate-400">{q.why}</p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3">
          <button className="btn" onClick={() => setQuiz(null)}>
            New quiz
          </button>
          {wrongInThisQuiz.length > 0 && (
            <button
              type="button"
              className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-500/20"
              onClick={() => launchQuizList(wrongInThisQuiz, "practice")}
            >
              Retry Wrong ({wrongInThisQuiz.length})
            </button>
          )}
          <button
            type="button"
            className="rounded-lg border border-white/15 px-4 py-2 text-sm hover:bg-white/10"
            onClick={() => go("/dashboard")}
          >
            View dashboard
          </button>
        </div>
      </div>
    );
  }

  const q = quiz[i];
  const last = i === quiz.length - 1;
  const selected = answers[q.id];
  const showInstant = mode === "practice" && Boolean(selected);
  const isBookmarked = bookmarks.includes(q.id);

  return (
    <div className="panel space-y-4">
      <progress className="h-2 w-full overflow-hidden rounded" value={i + 1} max={quiz.length} />

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400">
        <span>
          Question {i + 1} of {quiz.length} • <strong className="text-slate-200">{q.topic}</strong> •{" "}
          {LEVELS[q.level]}
        </span>
        <div className="flex items-center gap-3">
          {secondsLeft !== null && (
            <span
              className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
                secondsLeft <= 5
                  ? "bg-rose-500/25 text-rose-300"
                  : "bg-white/10 text-slate-200"
              }`}
            >
              <Clock size={13} /> {secondsLeft}s
            </span>
          )}
          <button
            type="button"
            onClick={() => toggleBookmark(q.id)}
            title={isBookmarked ? "Remove bookmark" : "Bookmark question"}
            className={`rounded p-1 ${
              isBookmarked ? "text-amber-400" : "text-slate-400 hover:text-white"
            }`}
          >
            <Bookmark size={16} fill={isBookmarked ? "currentColor" : "none"} />
          </button>
        </div>
      </div>

      <h2 className="text-xl font-bold">{q.text}</h2>

      <div className="space-y-2">
        {q.options.map((o, idx) => {
          const isPicked = selected === o;
          const isRight = o === q.answer;
          let cls = "opt flex items-center justify-between gap-2";
          if (showInstant) {
            if (isRight) cls += " !border-emerald-400 bg-emerald-500/20 text-emerald-100";
            else if (isPicked) cls += " !border-rose-400 bg-rose-500/20 text-rose-100";
          } else if (isPicked) {
            cls += " !border-violet-400 bg-violet-500/25";
          }

          return (
            <button
              key={o}
              type="button"
              aria-pressed={isPicked}
              disabled={showInstant}
              className={cls}
              onClick={() => setAnswers({ ...answers, [q.id]: o })}
            >
              <span>
                <span className="mr-2 inline-block w-5 text-xs text-slate-400">{idx + 1}.</span>
                {o}
              </span>
              {showInstant && isRight && <CheckCircle2 size={16} className="text-emerald-300" />}
              {showInstant && isPicked && !isRight && <XCircle size={16} className="text-rose-300" />}
            </button>
          );
        })}
      </div>

      {showInstant && (
        <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-slate-300">
          <strong className="text-slate-100">Explanation:</strong> {q.why}
        </div>
      )}

      <div className="flex justify-between pt-2">
        <button
          type="button"
          disabled={!i}
          className="rounded-lg px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-30"
          onClick={() => goToQuestion(i - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn"
          disabled={!selected}
          onClick={() => {
            if (!last) return goToQuestion(i + 1);
            finishQuiz(quiz, answers);
          }}
        >
          {last ? "Finish quiz" : "Next"}
        </button>
      </div>
    </div>
  );
}
