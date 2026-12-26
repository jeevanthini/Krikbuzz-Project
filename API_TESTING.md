# Krikbuzz Live – STADIUM X API Testing Guide

Base URL: `http://localhost:3000`

> **Runtime Note**: The running backend in this container is Node.js + Express + native `ws` + SQLite (`node:sqlite`) + `@google/genai`, exposing every original and upgraded REST/WebSocket contract on port `3000`.

---

## 1. Health & Public Match APIs

```bash
curl -s http://localhost:3000/api/health
curl -s http://localhost:3000/api/matches
curl -s http://localhost:3000/api/matches/demo
curl -s "http://localhost:3000/api/matches/demo/balls?since=0"
curl -s http://localhost:3000/api/matches/demo/summary
```

## 2. Analytics, Highlights, AI Intelligence & Player Centre

```bash
curl -s http://localhost:3000/api/matches/demo/analytics
curl -s "http://localhost:3000/api/matches/demo/highlights?innings=1"
curl -s http://localhost:3000/api/matches/demo/intelligence
curl -s http://localhost:3000/api/matches/demo/players
curl -s http://localhost:3000/api/players/rohit-sharma/statistics
```

## 3. Cricket Explorer & Global Search

```bash
curl -s http://localhost:3000/api/explorer/teams
curl -s "http://localhost:3000/api/explorer/players?team=IND"
curl -s http://localhost:3000/api/explorer/schedule
curl -s "http://localhost:3000/api/search?q=AUS&status=ALL&page=1&limit=10"
```

## 4. Live Fan Reactions (rate-limited, persisted, WS broadcasted)

```bash
curl -s http://localhost:3000/api/matches/demo/reactions
curl -s -X POST http://localhost:3000/api/matches/demo/reactions \
  -H "Content-Type: application/json" \
  -d '{"emoji":"🔥","deliverySeq":1}'
```

## 5. Authentication

```bash
# Fan login
FAN_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"rohan@krikbuzz.live","password":"Fan@123"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).token)")

# Admin login
ADMIN_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@krikbuzz.live","password":"Admin@123"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).token)")

curl -s -H "Authorization: Bearer $FAN_TOKEN" http://localhost:3000/api/auth/me
```

## 6. User Dashboard, Preferences, Achievements & Notifications (Auth Required)

```bash
curl -s -H "Authorization: Bearer $FAN_TOKEN" http://localhost:3000/api/users/me/dashboard
curl -s -X PUT http://localhost:3000/api/users/me/preferences \
  -H "Authorization: Bearer $FAN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"favoriteTeams":["IND","AUS"],"favoritePlayers":["Virat Kohli","Jasprit Bumrah"]}'
curl -s -H "Authorization: Bearer $FAN_TOKEN" http://localhost:3000/api/users/me/achievements
curl -s -H "Authorization: Bearer $FAN_TOKEN" http://localhost:3000/api/users/me/predictions
curl -s -H "Authorization: Bearer $FAN_TOKEN" http://localhost:3000/api/notifications
curl -s -X POST -H "Authorization: Bearer $FAN_TOKEN" http://localhost:3000/api/notifications/read-all
```

## 7. Daily Quiz & Leaderboard

```bash
curl -s http://localhost:3000/api/quiz/daily
curl -s http://localhost:3000/api/quiz/leaderboard
curl -s -X POST http://localhost:3000/api/quiz/submit \
  -H "Authorization: Bearer $FAN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"answers":{"q1":1,"q2":2,"q3":1,"q4":2,"q5":2}}'
```

## 8. Predictions, Chat & Krik AI

```bash
curl -s -H "Authorization: Bearer $FAN_TOKEN" http://localhost:3000/api/matches/demo/predictions
curl -s http://localhost:3000/api/leaderboard
curl -s http://localhost:3000/api/matches/demo/chat
curl -s -X POST http://localhost:3000/api/matches/demo/ask \
  -H "Authorization: Bearer $FAN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"question":"Who is the top scorer so far?"}'
```

## 9. Admin Monitoring & Simulator (RBAC: Admin Token Required)

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/api/admin/overview # Expect 401
curl -s -o /dev/null -w "%{http_code}\n" -H "Authorization: Bearer $FAN_TOKEN" http://localhost:3000/api/admin/overview # Expect 403
curl -s -H "Authorization: Bearer $ADMIN_TOKEN" http://localhost:3000/api/admin/overview
curl -s -X POST http://localhost:3000/api/matches/demo/simulate \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action":"step","outcome":"4"}'
```

## 10. WebSocket Endpoint

Connect to: `ws://localhost:3000/ws?matchId=demo&since=0`

Event types broadcast in real time:
- `connected`, `ball`, `commentary_update`, `leaderboard_update`, `chat`, `chat_deleted`, `simulator_status`, `innings_change`, `match_reset`
- `reaction_update`, `highlight`, `notification`
