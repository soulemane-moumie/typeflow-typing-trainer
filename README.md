# TypeFlow – Adaptive Typing Trainer

A dark-mode typing trainer with blue accents. The practice text **scrolls continuously at about your own typing speed**. It starts at **60 WPM** and then follows how fast you actually type. When you finish a passage, the app shows your speed and accuracy and appends the result to a plain text file.

## Built with Claude

This project was planned and written with **Claude Code** (Anthropic's CLI coding agent), running the **Claude Opus 5.5** model.

1. **Plan mode.** The request went in as a short brief: dark mode with blue accents, text that scrolls at the typist's speed starting at 60 WPM, results shown and saved to a text file, Spring Boot plus Angular. In plan mode, Claude checked the installed toolchain (JDK, Maven, Node) and wrote an implementation plan. The plan covered the architecture, the REST API, the speed model and the steps to verify the work. The plan was reviewed and approved before any code was written.
2. **Implementation.** Claude scaffolded the Spring Boot and Angular projects. It then wrote the backend services, the typing engine, the scrolling ticker and the dark theme, plus unit tests on both sides.
3. **Verification.** Claude ran the backend tests (JUnit), the frontend tests (Vitest) and the production build. It then started both servers and checked the API through the Angular dev proxy: fetching a passage, saving a result to the text file, reading it back, and rejecting invalid input.
4. **Git and GitHub.** Claude created this repository, committed the work in logical steps and pushed it, using the GitHub CLI.

A human made the decisions: the requirements, approving the plan, and asking for each step.

## Technologies

| Layer | Stack |
|---|---|
| Backend | Java 21, Spring Boot 3.5 (Web, Validation), Maven |
| Frontend | Angular 22 (standalone components, signals, zoneless), TypeScript, SCSS |
| Tests | JUnit 5 + AssertJ (backend), Vitest (frontend) |
| Storage | Plain text file, one line per session |

## How it works

### Architecture

```
Angular (localhost:4200) ──/api proxy──► Spring Boot (localhost:8080)
                                             ├─ GET  /api/texts/random  → passage from passages.txt
                                             ├─ POST /api/results       → append line to typing-results.txt
                                             └─ GET  /api/results       → parsed history, newest first
```

### Typing engine (`frontend/src/app/services/typing-engine.service.ts`)

The engine keeps all session state in Angular signals: the passage, the state of each character (pending, correct or wrong), the cursor, timestamps and keystroke counts.

- A wrong key marks the character red and counts as an error. The cursor still moves on, and Backspace lets you fix it.
- **WPM** = (correct characters ÷ 5) ÷ minutes elapsed.
- **Accuracy** = correct keystrokes ÷ all keystrokes × 100. Corrected mistakes still count against you.
- **Rolling WPM** is the WPM over only the last 8 seconds. It drives the scroll speed. The calculations are pure functions in `typing-stats.ts`, so they are easy to unit-test.

### Adaptive scrolling (`frontend/src/app/components/typing-ticker/typing-ticker.ts`)

The passage is one line of text that moves right-to-left past a blue marker placed at 35% of the width. A `requestAnimationFrame` loop moves it every frame:

1. **Start at 60 WPM.** The text waits for your first key, then scrolls at 60 WPM (5 characters per second).
2. **Follow your pace.** The target speed eases smoothly toward your rolling WPM, kept between 15 and 200 WPM. The easing uses `1 − e^(−dt/1s)`, so it behaves the same at any frame rate.
3. **Catch-up correction.** Speed is multiplied by a factor based on how far your cursor is from the marker:
   - If you are ahead, the factor goes above 1 and the text speeds up.
   - If you are behind, the factor goes below 1 and the text slows down. It reaches 0 just before your cursor would leave the screen, so you never lose your place.
4. The strip is moved with `translate3d` directly on the element, outside Angular change detection, for smooth 60 fps motion. The time step is capped at 100 ms, so switching tabs doesn't make the text jump.

### Results file (`backend/.../result/ResultService.java`)

Each finished passage is appended (synchronized, UTF-8, folder created if needed) as one human-readable line:

```
2026-12-06T14:03:11 | WPM: 72.4 | Accuracy: 96.8% | Time: 48.2s | Chars: 290 | Errors: 9 | Passage: 7
```

`GET /api/results` parses these lines back for the "Recent results" table. The location is set by `typing.results.file` in `application.properties` (default `backend/results/typing-results.txt`).

## Run

You need JDK 21+, Maven, and Node 20+.

```bash
# Terminal 1 – backend (http://localhost:8080)
cd backend
mvn spring-boot:run

# Terminal 2 – frontend (http://localhost:4200)
cd frontend
npm install   # first time only
npm start
```

Open http://localhost:4200 and start typing.

## Keys

- `Backspace`: fix a mistake
- `Esc`: restart
- After a passage: `Enter` for the next passage, `Esc` to retry

## Tests

```bash
cd backend && mvn test
cd frontend && npx ng test --watch=false
```

## Customising

- Practice passages: `backend/src/main/resources/passages.txt`, one per line.
- Scroll tuning (marker position, easing, catch-up gains, WPM limits): the constants at the top of `typing-ticker.ts`.
- Theme colours: the CSS variables in `frontend/src/styles.scss`.
