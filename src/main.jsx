import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { BookOpen, Flame, LayoutDashboard, Shield } from "lucide-react";
import { getTopics } from "./data/questions";
import { ensureTopicSkills, initial } from "./logic/adapt";
import {
  loadBookmarks,
  loadParams,
  loadQuestions,
  loadState,
  saveBookmarks,
  saveParams,
  saveQuestions,
  saveState,
} from "./logic/storage";
import "./index.css";
import Landing from "./Landing";
import Dashboard from "./components/Dashboard";
import Quiz from "./components/Quiz";
import Admin from "./components/Admin";

function Shell({
  state,
  setState,
  questions,
  setQuestions,
  topics,
  params,
  setParams,
  bookmarks,
  setBookmarks,
  toggleBookmark,
  resetUser,
}) {
  const { pathname } = useLocation();
  useEffect(() => {
    scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  const link = ({ isActive }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
      isActive ? "bg-violet-500/25 font-semibold text-white" : "text-slate-300 hover:bg-white/10"
    }`;

  return (
    <div className="md:flex">
      <nav className="flex flex-wrap items-center gap-2 p-4 md:sticky md:top-0 md:h-screen md:w-56 md:flex-col md:items-stretch md:border-r md:border-white/10">
        <NavLink
          to="/"
          className="mr-auto flex items-center gap-2 text-xl font-black md:mr-0 md:mb-6"
        >
          <Flame className="text-violet-400" />
          QuizForge
        </NavLink>
        <NavLink to="/dashboard" className={link}>
          <LayoutDashboard size={16} /> Dashboard
        </NavLink>
        <NavLink to="/quiz" className={link}>
          <BookOpen size={16} /> Quiz
        </NavLink>
        <NavLink to="/admin" className={link}>
          <Shield size={16} /> Admin Panel
        </NavLink>
      </nav>
      <main key={pathname} className="page mx-auto w-full max-w-4xl p-4 md:p-6">
        {pathname === "/quiz" ? (
          <Quiz
            state={state}
            save={setState}
            questions={questions}
            topics={topics}
            params={params}
            bookmarks={bookmarks}
            toggleBookmark={toggleBookmark}
          />
        ) : pathname === "/admin" ? (
          <Admin
            questions={questions}
            setQuestions={setQuestions}
            topics={topics}
            state={state}
            setState={setState}
            params={params}
            setParams={setParams}
            setBookmarks={setBookmarks}
            resetUser={resetUser}
          />
        ) : (
          <Dashboard
            state={state}
            topics={topics}
            params={params}
            bookmarks={bookmarks}
            reset={resetUser}
          />
        )}
      </main>
    </div>
  );
}

function App() {
  const [questions, setQuestions] = useState(loadQuestions);
  const [params, setParams] = useState(loadParams);
  const topics = useMemo(() => getTopics(questions), [questions]);

  const [state, setState] = useState(() => loadState(topics, params));
  const [bookmarks, setBookmarks] = useState(loadBookmarks);

  // Sync any newly created topics into state.skill
  useEffect(() => {
    setState((prev) => ensureTopicSkills(prev, topics, params));
  }, [topics, params]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    saveQuestions(questions);
  }, [questions]);

  useEffect(() => {
    saveParams(params);
  }, [params]);

  useEffect(() => {
    saveBookmarks(bookmarks);
  }, [bookmarks]);

  const toggleBookmark = (id) => {
    setBookmarks((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]
    );
  };

  const resetUser = () => setState(initial(topics, params));

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="*"
          element={
            <Shell
              state={state}
              setState={setState}
              questions={questions}
              setQuestions={setQuestions}
              topics={topics}
              params={params}
              setParams={setParams}
              bookmarks={bookmarks}
              setBookmarks={setBookmarks}
              toggleBookmark={toggleBookmark}
              resetUser={resetUser}
            />
          }
        />
      </Routes>
    </HashRouter>
  );
}

createRoot(document.getElementById("root")).render(<App />);
