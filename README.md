# Krikbuzz Live – STADIUM X

**Real-Time Cricket Match Centre, Match Analytics, AI Intelligence & Fan Community**

## Architecture & Runtime Note

While your specification references Java Spring Boot and PostgreSQL, this sandbox container provides **Node.js `v22` + `npm`** (no Java/Maven/PostgreSQL installed). To ensure a genuinely running, persistent, zero-mock full-stack application on port `3000`, the live backend uses:

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 (STADIUM X dark navy design with `#C6FF3D` lime accents, Space Grotesk / Rajdhani / Inter typography, Dark/Light mode + 6 presets)
- **Backend**: Node.js + Express (`server.ts`)
- **Database**: Persistent SQLite via `node:sqlite` (`DatabaseSync`, WAL mode, foreign keys enabled)
- **Real-Time**: Native WebSockets via `ws` (`/ws?matchId=demo&since=<seq>`) with sequence-based replay
- **AI**: Server-side Google Gemini Interactions API (`@google/genai`, `gemini-helium`) for commentary enrichment, chat moderation, grounded Krik AI answers, and Match Intelligence (never exposes `GEMINI_API_KEY` client-side)
- **Auth & RBAC**: JWT (`jsonwebtoken`) + salted `scrypt` password hashing + strict server-side `requireAuth` / `requireAdmin` middleware

## Demo Accounts

- **Fan**: `rohan@krikbuzz.live` / `Fan@123`
- **Admin**: `admin@krikbuzz.live` / `Admin@123`

## Key Modules

1. **Command Centre (Personalized Dashboard)**: Live match hero, favorites editor (`PUT /api/users/me/preferences`), fan level & earned achievement badges, quick module cards, recent balls, and top predictors.
2. **Match Centre (`demo`)**: 9-tab broadcast scoreboard with boundary/wicket flash animations, Manhattan & momentum charts, live commentary, and **Live Fan Reactions** (`❤️ 🔥 👏 😮 😢`, rate-limited, persisted, WebSocket synced).
3. **Match Analytics**: Live SVG run progression chart with wicket markers, 1st vs 2nd innings over comparison bars, Powerplay / Middle / Death phase splits, boundary & dot-ball %, **Live Match Momentum Meter** (clearly labeled analytical estimate), **AI Match Intelligence** card, and **Automatic Match Highlights** with innings/over filters.
4. **Player Performance Centre**: Live batter and bowler cards + side-by-side head-to-head player comparison.
5. **AUS vs NZ Facts**: Verified Cricbuzz `#151228` 2nd Test details (Adelaide Oval, Dec 17–21, 2026; NZ won by 77 runs; POTM Nathan Smith).
6. **Cricket Explorer**: Trimmed per user preference to **Teams**, **Players**, and **Match Schedule**.
7. **Predictions & Leaderboard**: Per-over run-bucket predictions (`0–5`, `6–10`, `11+`), exact/adjacent scoring, live leaderboard updates.
8. **Quiz & Badges (Fan Gamification)**: Daily Cricket Quiz, instant scoring & explanations, Quiz Leaderboard, and unlockable achievement badges.
9. **Fan Zone & Krik AI**: AI-moderated live chat (5 msg/10s rate limit, HTTP `422` moderation blocking + logging) and grounded live Q&A.
10. **Global Search & Live Notification Centre**: Header search modal with status filters/pagination and real-time notification bell popover (unread badge, mark read, mark all read).
11. **Admin Console (RBAC Protected)**: Simulator controls (`start`, `stop`, `step`, `interval`, `reset`), live WebSocket viewer count, registered users, **System Health**, **Prediction Accuracy Stats**, and **Moderation History**.

## Running & Verifying

See `API_TESTING.md` for complete REST endpoint documentation and curl smoke-test commands.
