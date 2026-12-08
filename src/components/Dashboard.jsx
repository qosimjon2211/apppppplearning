import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award,
  Bookmark,
  Download,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { LEVELS, levelFor, strongest, weakest } from "../logic/adapt";

export default function Dashboard({
  state,
  topics,
  params,
  bookmarks,
  reset,
}) {
  const go = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const [historyFilter, setHistoryFilter] = useState("all");

  const done = state.quizzes || [];
  const avg = done.length
    ? Math.round(
        (done.reduce((n, q) => n + q.correct / q.total, 0) / done.length) * 100
      ) + "%"
    : "–";

  const weakTopic = topics.length ? weakest(state, topics) : "–";
  const strongTopic = topics.length && done.length ? strongest(state, topics) : "–";

  const filteredHistory =
    historyFilter === "all"
      ? done
      : done.filter((q) => q.topic === historyFilter);

  const exportProgress = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quizforge-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="panel">
          <p className="text-xs text-slate-400">Quizzes</p>
          <p className="mt-1 text-2xl font-bold">{done.length}</p>
        </div>
        <div className="panel">
          <p className="text-xs text-slate-400">Average</p>
          <p className="mt-1 text-2xl font-bold">{avg}</p>
        </div>
        <div className="panel">
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <Flame size={13} className="text-amber-400" /> Streak / XP
          </p>
          <p className="mt-1 text-xl font-bold">
            {state.streak || 0}d <span className="text-sm font-normal text-violet-300">({state.xp || 0} XP)</span>
          </p>
        </div>
        <div className="panel">
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <Award size={13} className="text-emerald-400" /> Strongest
          </p>
          <p className="mt-1 truncate text-lg font-bold">{strongTopic}</p>
        </div>
        <div className="panel col-span-2 sm:col-span-1">
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <Target size={13} className="text-rose-400" /> Focus next
          </p>
          <p className="mt-1 truncate text-lg font-bold">{weakTopic}</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn flex items-center gap-2 text-sm"
          onClick={() => go("/quiz")}
        >
          <Sparkles size={15} /> Start Adaptive Quiz
        </button>
        {(state.wrongIds || []).length > 0 && (
          <button
            type="button"
            className="flex items-center gap-2 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-500/20"
            onClick={() => go("/quiz", { state: { special: "mistakes" } })}
          >
            <RotateCcw size={15} /> Review Mistakes ({state.wrongIds.length})
          </button>
        )}
        {bookmarks.length > 0 && (
          <button
            type="button"
            className="flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/20"
            onClick={() => go("/quiz", { state: { special: "bookmarks" } })}
          >
            <Bookmark size={15} /> Bookmarked ({bookmarks.length})
          </button>
        )}
        <button
          type="button"
          className="ml-auto flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
          onClick={exportProgress}
        >
          <Download size={15} /> Export JSON
        </button>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="panel">
          <h2 className="mb-3 flex items-center gap-2 font-bold">
            <TrendingUp size={16} className="text-violet-400" /> Recent scores
          </h2>
          {done.length ? (
            <div className="flex h-36 items-end gap-2">
              {done
                .slice(0, 10)
                .reverse()
                .map((q, i) => {
                  const p = Math.round((q.correct / q.total) * 100);
                  return (
                    <div
                      key={i}
                      title={`${q.topic}: ${p}%`}
                      className="page flex h-full flex-1 flex-col justify-end text-center text-xs"
                    >
                      <span className="text-[10px] text-slate-300">{p}%</span>
                      <div
                        className="rounded-t bg-gradient-to-t from-blue-600 to-violet-500"
                        style={{ height: Math.max(4, p * 0.78) + "%" }}
                      />
                      <span className="mt-1 truncate text-[10px] text-slate-400">
                        {q.topic}
                      </span>
                    </div>
                  );
                })}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No quizzes yet.</p>
          )}
        </div>

        <div className="panel space-y-3">
          <h2 className="font-bold">Difficulty analytics</h2>
          {LEVELS.map((label, lvl) => {
            const stat = state.byLevel?.[lvl] || { correct: 0, total: 0 };
            const pct = stat.total
              ? Math.round((stat.correct / stat.total) * 100)
              : 0;
            const color =
              lvl === 0
                ? "bg-emerald-500"
                : lvl === 1
                ? "bg-amber-500"
                : "bg-rose-500";
            return (
              <div key={label}>
                <div className="flex justify-between text-sm">
                  <span>{label}</span>
                  <span className="text-slate-300">
                    {stat.total ? `${pct}% (${stat.correct}/${stat.total})` : "No data"}
                  </span>
                </div>
                <div className="mt-1 h-2 rounded bg-white/10">
                  <div
                    className={`h-2 rounded ${color} transition-all`}
                    style={{ width: pct + "%" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Topic Proficiency */}
      <div className="panel space-y-3">
        <h2 className="font-bold">Topic proficiency</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {topics.map((t) => {
            const score = state.skill[t] ?? params.start;
            const suggested = LEVELS[levelFor(score, params)];
            return (
              <div key={t} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-center justify-between text-sm">
                  <div>
                    <span className="font-semibold">{t}</span>
                    <span className="ml-2 text-xs text-slate-400">({suggested})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs">{score} / 100</span>
                    <button
                      type="button"
                      title={`Practice ${t}`}
                      onClick={() => go("/quiz", { state: { topic: t } })}
                      className="rounded bg-violet-500/20 p-1 text-violet-300 hover:bg-violet-500/40"
                    >
                      <Play size={12} />
                    </button>
                  </div>
                </div>
                <div className="mt-2 h-2 rounded bg-white/10">
                  <div
                    className="h-2 rounded bg-violet-500 transition-all"
                    style={{ width: score + "%" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Full Quiz History */}
      <div className="panel space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">Quiz history ({filteredHistory.length})</h2>
          <select
            className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1 text-xs"
            value={historyFilter}
            onChange={(e) => setHistoryFilter(e.target.value)}
          >
            <option value="all">All topics</option>
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        {filteredHistory.length ? (
          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {filteredHistory.slice(0, 20).map((q, idx) => {
              const p = Math.round((q.correct / q.total) * 100);
              return (
                <div
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/5 px-3 py-2 text-sm"
                >
                  <div>
                    <span className="font-semibold">{q.topic}</span>
                    <span className="ml-2 text-xs text-slate-400">
                      {new Date(q.date).toLocaleString()}
                    </span>
                    {q.mode && (
                      <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase text-slate-300">
                        {q.mode}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    {q.durationSec ? (
                      <span className="text-slate-400">{q.durationSec}s</span>
                    ) : null}
                    <span
                      className={`font-bold ${
                        p >= 75
                          ? "text-emerald-300"
                          : p >= 50
                          ? "text-amber-300"
                          : "text-rose-300"
                      }`}
                    >
                      {q.correct}/{q.total} ({p}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No quiz history matching filter.</p>
        )}
      </div>

      {/* Adaptation History */}
      <div className="panel">
        <h2 className="mb-2 font-bold">Adaptation history</h2>
        {state.log.length ? (
          state.log.slice(0, 8).map((l, i) => (
            <p key={i} className="border-b border-white/5 py-1.5 text-sm text-slate-300 last:border-0">
              {l}
            </p>
          ))
        ) : (
          <p className="text-sm text-slate-400">
            Finish a quiz to see how the difficulty changes.
          </p>
        )}
      </div>

      <button
        type="button"
        className="flex items-center gap-2 text-sm text-rose-300 hover:text-rose-200"
        onClick={() => {
          if (confirm) reset();
          setConfirm(!confirm);
        }}
      >
        <RotateCcw size={16} />
        {confirm ? "Click again to erase all progress" : "Reset adaptation"}
      </button>
    </div>
  );
}
