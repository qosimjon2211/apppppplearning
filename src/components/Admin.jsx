import React, { useMemo, useRef, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Check,
  Database,
  Download,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  Shield,
  Sliders,
  Trash2,
  Unlock,
  Upload,
} from "lucide-react";
import { defaultQuestions } from "../data/questions";
import { LEVELS, PARAMS } from "../logic/adapt";

const ADMIN_PIN = "1234";

const emptyForm = (defaultTopic = "HTML") => ({
  id: null,
  topic: defaultTopic,
  newTopic: "",
  level: 0,
  text: "",
  options: ["", "", ""],
  answerIdx: 0,
  why: "",
});

export default function Admin({
  questions,
  setQuestions,
  topics,
  state,
  setState,
  params,
  setParams,
  setBookmarks,
  resetUser,
}) {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem("qf-admin") === "1"
  );
  const [pin, setPin] = useState("");
  const [pinErr, setPinErr] = useState("");
  const [tab, setTab] = useState("overview");

  // Questions CRUD state
  const [search, setSearch] = useState("");
  const [filterTopic, setFilterTopic] = useState("all");
  const [filterLevel, setFilterLevel] = useState("all");
  const [editing, setEditing] = useState(null);
  const [formErr, setFormErr] = useState("");
  const [resetBankConfirm, setResetBankConfirm] = useState(false);
  const fileInputRef = useRef(null);

  // Topics rename state
  const [renaming, setRenaming] = useState(null);
  const [renameVal, setRenameVal] = useState("");

  // Params draft
  const [draftParams, setDraftParams] = useState(params);
  const [paramsSaved, setParamsSaved] = useState(false);

  const unlock = (val) => {
    if (val === ADMIN_PIN) {
      sessionStorage.setItem("qf-admin", "1");
      setUnlocked(true);
      setPinErr("");
    } else {
      setPinErr("Invalid PIN. Default PIN is 1234.");
    }
  };

  const lock = () => {
    sessionStorage.removeItem("qf-admin");
    setUnlocked(false);
    setPin("");
  };

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (filterTopic !== "all" && item.topic !== filterTopic) return false;
      if (filterLevel !== "all" && item.level !== +filterLevel) return false;
      if (
        q &&
        !item.text.toLowerCase().includes(q) &&
        !item.answer.toLowerCase().includes(q) &&
        !item.topic.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [questions, search, filterTopic, filterLevel]);

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md panel space-y-4">
        <div className="flex items-center gap-2 text-xl font-bold">
          <Lock className="text-violet-400" size={22} />
          Admin Panel
        </div>
        <p className="text-sm text-slate-300">
          Enter the admin PIN to manage questions, topics, adaptive rules, and user data.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            unlock(pin);
          }}
          className="space-y-3"
        >
          <input
            type="password"
            placeholder="Enter PIN (default: 1234)"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-slate-100"
          />
          {pinErr && <p className="text-xs text-rose-300">{pinErr}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn flex items-center gap-2">
              <Unlock size={15} /> Unlock
            </button>
            <button
              type="button"
              onClick={() => unlock(ADMIN_PIN)}
              className="rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
            >
              Quick Demo Unlock
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Question form handlers
  const openNewQuestion = () => {
    setFormErr("");
    setEditing(emptyForm(topics[0] || "General"));
  };

  const openEditQuestion = (q) => {
    setFormErr("");
    const ansIdx = Math.max(0, q.options.indexOf(q.answer));
    setEditing({
      id: q.id,
      topic: q.topic,
      newTopic: "",
      level: q.level,
      text: q.text,
      options: [...q.options],
      answerIdx: ansIdx,
      why: q.why || "",
    });
  };

  const saveQuestion = (e) => {
    e.preventDefault();
    const finalTopic =
      editing.topic === "__new__" ? editing.newTopic.trim() : editing.topic;
    const cleanOpts = editing.options.map((o) => o.trim()).filter(Boolean);
    if (!finalTopic) return setFormErr("Please enter a topic name.");
    if (!editing.text.trim()) return setFormErr("Question text is required.");
    if (cleanOpts.length < 2) return setFormErr("Provide at least 2 options.");
    const answer = editing.options[editing.answerIdx]?.trim();
    if (!answer) return setFormErr("Selected correct answer cannot be empty.");

    const record = {
      id: editing.id || `${finalTopic}-${editing.level}-${Date.now()}`,
      topic: finalTopic,
      level: Number(editing.level),
      text: editing.text.trim(),
      answer,
      options: cleanOpts,
      why: editing.why.trim() || "No explanation provided.",
    };

    if (editing.id) {
      setQuestions(questions.map((q) => (q.id === editing.id ? record : q)));
    } else {
      setQuestions([record, ...questions]);
    }
    setEditing(null);
    setFormErr("");
  };

  const deleteQuestion = (id) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  const exportQuestions = () => {
    const blob = new Blob([JSON.stringify(questions, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quizforge-questions-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importQuestions = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (
          Array.isArray(parsed) &&
          parsed.every((q) => q.text && q.answer && Array.isArray(q.options) && q.topic)
        ) {
          setQuestions(parsed);
        }
      } catch {
        // ignore malformed file
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleRenameTopic = (oldName) => {
    const nextName = renameVal.trim();
    if (!nextName || nextName === oldName) {
      setRenaming(null);
      return;
    }
    setQuestions(
      questions.map((q) => (q.topic === oldName ? { ...q, topic: nextName } : q))
    );
    setState((prev) => {
      const skill = { ...prev.skill };
      if (typeof skill[oldName] === "number") {
        skill[nextName] = skill[oldName];
        delete skill[oldName];
      }
      const misses = { ...prev.misses };
      if (typeof misses[oldName] === "number") {
        misses[nextName] = misses[oldName];
        delete misses[oldName];
      }
      return { ...prev, skill, misses };
    });
    setRenaming(null);
  };

  const deleteTopic = (topicName) => {
    if (topics.length <= 1) return;
    setQuestions(questions.filter((q) => q.topic !== topicName));
  };

  const tabs = [
    ["overview", "Overview", BarChart3],
    ["questions", "Questions", BookOpen],
    ["topics", "Topics", Sliders],
    ["rules", "Adaptive Rules", Settings],
    ["users", "User Data", Database],
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="panel flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Shield className="text-violet-400" size={22} />
          <div>
            <h1 className="text-lg font-bold">Admin Control Panel</h1>
            <p className="text-xs text-slate-400">
              Manage question bank, topics, adaptation parameters & user data
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={lock}
          className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10"
        >
          <Lock size={13} /> Lock Admin
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${
              tab === id
                ? "bg-violet-600 font-semibold text-white"
                : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="panel">
              <p className="text-xs text-slate-400">Total Questions</p>
              <p className="mt-1 text-2xl font-bold">{questions.length}</p>
            </div>
            <div className="panel">
              <p className="text-xs text-slate-400">Active Topics</p>
              <p className="mt-1 text-2xl font-bold">{topics.length}</p>
            </div>
            <div className="panel">
              <p className="text-xs text-slate-400">Quizzes Completed</p>
              <p className="mt-1 text-2xl font-bold">{state.quizzes.length}</p>
            </div>
            <div className="panel">
              <p className="text-xs text-slate-400">Total User XP</p>
              <p className="mt-1 text-2xl font-bold">{state.xp || 0}</p>
            </div>
          </div>

          <div className="panel overflow-x-auto">
            <h2 className="mb-3 font-bold">Question & Proficiency Matrix</h2>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2 pr-3">Topic</th>
                  <th className="py-2 px-2">Easy</th>
                  <th className="py-2 px-2">Medium</th>
                  <th className="py-2 px-2">Hard</th>
                  <th className="py-2 px-2">Total</th>
                  <th className="py-2 px-2">User Skill</th>
                  <th className="py-2 pl-2">Mistakes</th>
                </tr>
              </thead>
              <tbody>
                {topics.map((t) => {
                  const tqs = questions.filter((q) => q.topic === t);
                  return (
                    <tr key={t} className="border-b border-white/5 last:border-0">
                      <td className="py-2 pr-3 font-semibold">{t}</td>
                      <td className="py-2 px-2 text-emerald-300">
                        {tqs.filter((q) => q.level === 0).length}
                      </td>
                      <td className="py-2 px-2 text-amber-300">
                        {tqs.filter((q) => q.level === 1).length}
                      </td>
                      <td className="py-2 px-2 text-rose-300">
                        {tqs.filter((q) => q.level === 2).length}
                      </td>
                      <td className="py-2 px-2 font-bold">{tqs.length}</td>
                      <td className="py-2 px-2">{state.skill[t] ?? params.start}/100</td>
                      <td className="py-2 pl-2 text-slate-400">{state.misses[t] || 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* QUESTIONS TAB */}
      {tab === "questions" && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="panel flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Search questions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-[180px] flex-1 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm"
            />
            <select
              value={filterTopic}
              onChange={(e) => setFilterTopic(e.target.value)}
              className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-2 text-sm"
            >
              <option value="all">All topics</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
              className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-2 text-sm"
            >
              <option value="all">All levels</option>
              {LEVELS.map((l, idx) => (
                <option key={l} value={idx}>
                  {l}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={openNewQuestion}
              className="btn flex items-center gap-1.5 text-sm"
            >
              <Plus size={15} /> Add Question
            </button>
          </div>

          {/* Add / Edit Form */}
          {editing && (
            <form onSubmit={saveQuestion} className="panel space-y-3 border-violet-500/40">
              <h3 className="font-bold">
                {editing.id ? "Edit Question" : "New Question"}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs text-slate-300">
                  Topic
                  <select
                    value={editing.topic}
                    onChange={(e) =>
                      setEditing({ ...editing, topic: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 p-2 text-sm"
                  >
                    {topics.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                    <option value="__new__">+ Create new topic...</option>
                  </select>
                </label>

                <label className="block text-xs text-slate-300">
                  Difficulty
                  <select
                    value={editing.level}
                    onChange={(e) =>
                      setEditing({ ...editing, level: +e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 p-2 text-sm"
                  >
                    {LEVELS.map((l, idx) => (
                      <option key={l} value={idx}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {editing.topic === "__new__" && (
                <input
                  type="text"
                  placeholder="New topic name (e.g. Python)"
                  value={editing.newTopic}
                  onChange={(e) =>
                    setEditing({ ...editing, newTopic: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-slate-900 p-2 text-sm"
                />
              )}

              <label className="block text-xs text-slate-300">
                Question Text
                <input
                  type="text"
                  value={editing.text}
                  onChange={(e) =>
                    setEditing({ ...editing, text: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 p-2 text-sm"
                />
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Options (select the radio button for the correct answer)</span>
                  {editing.options.length < 4 && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          options: [...editing.options, ""],
                        })
                      }
                      className="text-violet-300 hover:underline"
                    >
                      + Add 4th option
                    </button>
                  )}
                </div>
                {editing.options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctOpt"
                      checked={editing.answerIdx === idx}
                      onChange={() => setEditing({ ...editing, answerIdx: idx })}
                    />
                    <input
                      type="text"
                      placeholder={`Option ${idx + 1}`}
                      value={opt}
                      onChange={(e) => {
                        const nextOpts = [...editing.options];
                        nextOpts[idx] = e.target.value;
                        setEditing({ ...editing, options: nextOpts });
                      }}
                      className="flex-1 rounded-lg border border-white/10 bg-slate-900 p-2 text-sm"
                    />
                  </div>
                ))}
              </div>

              <label className="block text-xs text-slate-300">
                Explanation (why)
                <input
                  type="text"
                  value={editing.why}
                  onChange={(e) =>
                    setEditing({ ...editing, why: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 p-2 text-sm"
                />
              </label>

              {formErr && <p className="text-xs text-rose-300">{formErr}</p>}

              <div className="flex gap-2">
                <button type="submit" className="btn text-sm">
                  Save Question
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-white/15 px-3 py-2 text-sm hover:bg-white/10"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Question List */}
          <div className="space-y-2">
            {filteredQuestions.map((q) => (
              <div
                key={q.id}
                className="panel flex flex-wrap items-start justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-violet-500/20 px-2 py-0.5 font-semibold text-violet-200">
                      {q.topic}
                    </span>
                    <span className="rounded bg-white/10 px-2 py-0.5 text-slate-300">
                      {LEVELS[q.level]}
                    </span>
                  </div>
                  <p className="font-semibold">{q.text}</p>
                  <p className="text-xs text-emerald-300">Answer: {q.answer}</p>
                  <p className="text-xs text-slate-400">{q.why}</p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    title="Edit"
                    onClick={() => openEditQuestion(q)}
                    className="rounded-lg border border-white/10 p-2 text-slate-300 hover:bg-white/10"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    onClick={() => deleteQuestion(q.id)}
                    className="rounded-lg border border-rose-400/20 p-2 text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
            {filteredQuestions.length === 0 && (
              <p className="panel text-sm text-slate-400">No matching questions found.</p>
            )}
          </div>

          {/* Bulk Tools */}
          <div className="panel flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportQuestions}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs hover:bg-white/10"
            >
              <Download size={14} /> Export Bank JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs hover:bg-white/10"
            >
              <Upload size={14} /> Import Bank JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={importQuestions}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                if (resetBankConfirm) {
                  setQuestions(defaultQuestions);
                  setResetBankConfirm(false);
                } else {
                  setResetBankConfirm(true);
                }
              }}
              className="ml-auto flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200"
            >
              <RotateCcw size={14} />
              {resetBankConfirm
                ? "Click again to restore default questions"
                : "Reset Question Bank"}
            </button>
          </div>
        </div>
      )}

      {/* TOPICS TAB */}
      {tab === "topics" && (
        <div className="panel space-y-3">
          <h2 className="font-bold">Manage Topics ({topics.length})</h2>
          <p className="text-xs text-slate-400">
            Create new topics by adding a question under a new topic name in the Questions tab, or rename existing topics below.
          </p>
          <div className="space-y-2">
            {topics.map((t) => {
              const count = questions.filter((q) => q.topic === t).length;
              return (
                <div
                  key={t}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5"
                >
                  {renaming === t ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={renameVal}
                        onChange={(e) => setRenameVal(e.target.value)}
                        className="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => handleRenameTopic(t)}
                        className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenaming(null)}
                        className="text-xs text-slate-400"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div>
                      <span className="font-semibold">{t}</span>
                      <span className="ml-2 text-xs text-slate-400">
                        {count} questions
                      </span>
                    </div>
                  )}

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRenaming(t);
                        setRenameVal(t);
                      }}
                      className="rounded border border-white/10 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      disabled={topics.length <= 1}
                      onClick={() => deleteTopic(t)}
                      className="rounded border border-rose-400/20 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-500/20 disabled:opacity-30"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ADAPTIVE RULES TAB */}
      {tab === "rules" && (
        <div className="panel space-y-4">
          <h2 className="font-bold">Adaptive Engine Parameters</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["start", "Initial Proficiency (0-100)", 0, 100],
              ["gain", "Points Gained per Correct", 1, 30],
              ["loss", "Points Lost per Wrong", 0, 30],
              ["mediumAt", "Medium Difficulty Threshold", 10, 90],
              ["hardAt", "Hard Difficulty Threshold", 20, 99],
            ].map(([key, label, min, max]) => (
              <label key={key} className="block text-sm">
                <span className="text-slate-300">{label}</span>
                <input
                  type="number"
                  min={min}
                  max={max}
                  value={draftParams[key]}
                  onChange={(e) => {
                    setParamsSaved(false);
                    setDraftParams({
                      ...draftParams,
                      [key]: Number(e.target.value),
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 p-2 text-slate-100"
                />
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn flex items-center gap-1.5 text-sm"
              onClick={() => {
                setParams(draftParams);
                setParamsSaved(true);
              }}
            >
              <Check size={15} /> Apply Rules
            </button>
            <button
              type="button"
              className="rounded-lg border border-white/15 px-3 py-2 text-sm hover:bg-white/10"
              onClick={() => {
                setDraftParams(PARAMS);
                setParams(PARAMS);
                setParamsSaved(true);
              }}
            >
              Reset to Defaults
            </button>
            {paramsSaved && (
              <span className="text-xs text-emerald-300">Parameters saved!</span>
            )}
          </div>
        </div>
      )}

      {/* USER DATA TAB */}
      {tab === "users" && (
        <div className="space-y-4">
          <div className="panel space-y-3">
            <h2 className="font-bold">Adjust Topic Proficiency (Testing / Override)</h2>
            {topics.map((t) => (
              <div key={t} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{t}</span>
                  <span className="font-mono">{state.skill[t] ?? params.start} / 100</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={state.skill[t] ?? params.start}
                  onChange={(e) =>
                    setState({
                      ...state,
                      skill: { ...state.skill, [t]: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-violet-500"
                />
              </div>
            ))}
          </div>

          <div className="panel flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                setState({ ...state, quizzes: [], log: [], wrongIds: [] })
              }
              className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200 hover:bg-amber-500/20"
            >
              Clear Quiz History
            </button>
            <button
              type="button"
              onClick={() => setBookmarks([])}
              className="rounded-lg border border-white/15 px-3 py-2 text-sm hover:bg-white/10"
            >
              Clear Bookmarks
            </button>
            <button
              type="button"
              onClick={resetUser}
              className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200 hover:bg-rose-500/20"
            >
              Full User Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
