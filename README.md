# QuizForge (core stage)
Run: `npm install`, then `npm run dev`. Check logic: `npm test`. Build: `npm run build`.

## Architecture and data
`src/data` holds the question bank (id, topic, level 0-2, text, answer, options, why). `src/logic` holds adaptation rules. `src/main.jsx` holds the UI.

## Generation and adaptation
A quiz covers one topic. Questions at the target level come first, then the nearest levels, in random order within a level.
Signals: correct and wrong answers (unanswered counts as wrong). Each topic starts at 50; +8 per correct, -5 per wrong, limited to 0-100.
Below 60 suggests Easy, 60-74 Medium, 75+ Hard. Adaptive topic picks the lowest proficiency; ties go to more total mistakes.

## Storage and reset
LocalStorage key `quizforge-v1` stores proficiency, mistakes, quiz history and the adaptation log. Reset on the dashboard (two clicks).

## Limitations
No external services or AI API. 24 questions. An unfinished quiz is lost on leaving the page.
Not yet built: charts, streak, strongest topic, history list, difficulty analytics, timer, General Knowledge.

## Redesign stage
Landing page at `#/`, dashboard at `#/dashboard`. Effects use CSS 3D, IntersectionObserver and scroll position, with no animation library. Reduced motion is respected. The dashboard now has a recent-scores chart.
