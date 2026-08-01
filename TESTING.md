# ZConnect — Manual Test Script

Run these in order. Each step says what you should see; if it doesn't match, stop there — that's the bug to report.

## 0. Setup

```bash
# from the ZConnect/ folder
npm run install-all
```

Backend: copy `backend/.env.example` → `backend/.env`. `JWT_SECRET` is already generated for you (see below); fill in `MONGO_URL` if you want real persistence, or leave it unset to run in Mock Mode.

Frontend: copy `frontend/.env.example` → `frontend/.env` (defaults are fine for local testing).

```bash
npm run dev   # runs backend (:8000) and frontend (:3000) together
```

**Check:** backend terminal prints `🚀 Server started on port 8000` and either `✅ MongoDB Connected: ...` or `⚠️ MOCK MODE ENABLED`. If neither appears and it exits with `JWT_SECRET is not set`, your `backend/.env` is missing/misnamed.

## 1. Auth — registration & validation

1. Open `http://localhost:3000`, click **Get Started / Sign Up**.
2. Try submitting with an empty field → inline error, no request sent.
3. Register with a password under 8 characters → "Password must be at least 8 characters".
4. Register with a valid name/username/password → success toast, form flips to Login.
5. Register the same username again → "User already exists" (HTTP 302/`FOUND`).

## 2. Auth — login & session

1. Log in with the wrong password → "Invalid Username or password" (not a generic 500).
2. Log in with the correct credentials → redirected to `/home`, your name shows top-right.
3. Open DevTools → Application → Local Storage → confirm `token` is a real 3-part JWT (`xxx.yyy.zzz`), not a short hex string.
4. Refresh the page → still logged in (no flash of the auth page).
5. Manually edit `token` in Local Storage to garbage, refresh `/home` → you're bounced to `/auth` (the app treats an invalid/expired token as logged-out).

## 3. Protected routes

1. Log out, then directly navigate to `http://localhost:3000/home` → redirected to `/auth`.
2. Same for `http://localhost:3000/history`.
3. Log back in, both routes load normally.

## 4. Meeting history

1. From `/home`, click **New Meeting** → you land in a meeting room with a Meet-style code in the URL (e.g. `abc-defg-hij`).
2. Go back to `/home`, open **History** (top-right icon) → the meeting you just created is listed with today's date/time.
3. Click **Re-join Meeting** on that entry → drops you back into the same room URL.
4. (Mock Mode only) history will always show empty — that's expected, it's not persisted; this is called out in the README.

## 5. Rate limiting

From a terminal:
```bash
for i in $(seq 1 25); do curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:8000/api/v1/users/login -H "Content-Type: application/json" -d '{"username":"nope","password":"nope"}'; done
```
**Check:** the first ~20 requests return `404`/`401`, then it switches to `429 Too Many Requests`.

## 6. Video call — do this in two browser windows (or two devices)

1. From `/home` in window A, click **New Meeting**, copy the URL.
2. Open that URL in window B (a different browser or an incognito window works well since it avoids sharing the same camera device).
3. Both windows: allow camera/mic permission, enter a display name, click **Join Meeting**.
4. **Check:** within a couple seconds both windows show each other's live video.
5. Mute/unmute, camera on/off in one window → the other window reflects it (video freezes/avatar shows on mute).
6. Click **Share Screen** in one window → the other window shows the shared screen instead of camera; **Stop Share** reverts it.
7. Open the **Chat** panel, send a message → it appears in both windows; the unread badge increments on the receiving side until opened.
8. Click the **Room chip** (top-left) → "Invite link copied" toast, and the clipboard contains the full URL (not just the code).
9. Click **End Call** in one window → that window returns to `/`, and its camera's hardware light turns off (confirms tracks were actually stopped, not just hidden).
10. Deny camera/mic permission on purpose (browser site settings) and reload the meeting URL → you should see a toast explaining media is unavailable, and still be able to join and use chat rather than getting stuck on a blank lobby.

### Verifying the STUN/TURN fix
Open `chrome://webrtc-internals` in one of the two tabs during a call, find the active `RTCPeerConnection`, and check the ICE candidate pair stats — you should see `srflx` (STUN-derived) or `relay` (TURN) candidates being gathered, confirming the corrected STUN port and TURN fallback are reachable. This matters most when testing across two different networks (e.g. phone on cellular + laptop on wifi) rather than two tabs on the same machine, where a direct `host` candidate will connect instead and TURN won't be exercised.

## 7. Automated smoke tests

```bash
cd frontend
npm test -- --watchAll=false
```
**Check:** both tests in `App.test.js` pass (landing page renders, CTA is present).

## 8. Mock Mode fallback

1. Stop the backend, comment out `MONGO_URL` in `backend/.env`, restart (`npm run dev` in `backend/`).
2. **Check:** log shows `⚠️ MOCK MODE ENABLED`.
3. Register + log in still work (in-memory only — restarting the server again wipes those accounts, which is expected and documented).

---
If every check above holds, the app is functioning as designed end-to-end.
