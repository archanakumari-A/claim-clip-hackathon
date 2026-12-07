# Claim Owner: team guide

Claim Owner is a voice-first AI claim assistant demo for the Ackothon. "Arjun" talks to the customer, registers a car-accident claim, then guides a walk-around video of the car and gives a repair estimate. It is a demo. All policy and customer data is hard-coded in `src/config/demoData.ts`.

## 1. Run it
```
npm install
cp .env.example .env      # then ask Archana for the Gnani key; never commit .env
npm run dev               # http://localhost:5173
npm run dev:mock          # UI only, fake state, no mic, camera or keys needed
npm run share             # public HTTPS link for testing on a phone
```
Add `?debug=1` to the URL (or press `D`) to open the debug panel.
Add `&car=sedan|suv|hatchback` to preview a body type. Add `&start=survey` to jump straight to the video survey.

## 2. Folders and who owns them
| Folder | What is inside | Owner |
| --- | --- | --- |
| `src/engine/` | conversation, Gnani LLM, speech in and out, facts, silence timers, draft | Archana |
| `src/capture/logic/` | car detection, brightness, blur, gyroscope, coverage rule, hint rules and the 24 voice lines | Archana |
| `src/config/` | `demoData.ts`, voice and script settings | Archana |
| `server/` (FastAPI) | Gnani STT/TTS relay, damage analysis, keys | Archana |
| `src/ui/` | conversation screens: orb, notes card, summary card, permission screens, draft screen | UI teammate 1 |
| `src/capture/ui/` | capture screen visuals: live outline, top-down car map, hint banner, arrow cues, review screens | UI teammate 2 |
| `docs/specs/` | the spec files (v2 to v11). Read these before you build | everyone |

**The one rule:** the UI only reads state and calls actions from the engine. It never contains logic. If you need new information on screen (for example a new hint colour), ask Archana to add it to the engine state, or add it to `MOCK_ENGINE` and tell her.

## 3. Branches
- `main`: always the working demo. Nobody pushes straight to it. Only Archana merges.
- `feature/conversation-engine`: Archana, script, Gnani, facts
- `feature/capture-logic`: Archana, detection, coverage, voice lines
- `ui/conversation-screens`: UI teammate 1
- `ui/capture-screens`: UI teammate 2

Work flow:
1. `git checkout <your branch>` and `git pull`
2. Make small changes, run the app (use `npm run dev:mock` for UI work).
3. `git add . && git commit -m "short message"` and `git push`
4. Open a pull request into `main` on GitHub. Add a screenshot or a short screen recording.
5. Archana checks it on her phone, then merges.
6. After a merge, everyone runs `git pull origin main` into their branch.

## 4. Specs to follow
- Conversation: `claim-owner-conversation-v3`, `claim-owner-fixes-v6`, `v7`, `v8`, `v9`
- Gnani (LLM, STT, TTS, system prompt, scenarios): `claim-owner-gnani-v10`
- Capture screen (visuals, colours, voice lines): `claim-owner-capture-screen-v11` (newest wins)

When two files disagree, the higher version number wins.

## 5. Rules
- Never commit `.env`, API keys, tokens or recordings of real people. `.env.example` is fine.
- Never print or paste keys in chat, issues or screenshots.
- Use the mock engine for UI work. Do not call Gnani while styling screens, as this wastes credits.
- Fonts: Euclid Circular B. Colours: the table in the capture spec (green #22B573, red #E5484D, amber #F5A524, brand purple #5B3FD6).
- The bot never shows its spoken words as text during the conversation. Only the capture screen shows its hint text.
- Keep UI words plain and short, like a person would say them.
- Demo values (name, car, plate, policy dates) live only in `src/config/demoData.ts`.

## 6. Done means
- It runs with `npm run dev` and with `npm run dev:mock`.
- You tried it on a phone through `npm run share` (UI changes: at least once per merge).
- No keys in the diff. No console errors.
- The pull request has a screenshot.

## 7. Demo day
- Freeze new features one day before. Only bug fixes after that.
- Use headphones for the live demo.
- Keep a screen recording of a good run as a backup.
