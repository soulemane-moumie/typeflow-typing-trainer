# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

TypeFlow is a typing trainer. The practice text scrolls continuously at roughly the player's own typing speed, starting at 60 WPM. Finished sessions are appended to a plain text file.

It has two independent projects, a Spring Boot backend and an Angular frontend. There is no root build.

## Large Plans
Whenever you are implementing a large plan, stop and ask the coder if the current state meets the requirements, and implement simple tests along the way. You should run each part of the planned component so it works


## Commands

Backend (`backend/`, Java 25, Spring Boot 3.5, Maven; runs on :8080):

```bash
mvn spring-boot:run                                   # run the API
mvn test                                              # all tests
mvn test -Dtest=ResultServiceTest                     # one class
mvn test -Dtest=ResultServiceTest#readsResultsBackNewestFirst   # one method
```

Frontend (`frontend/`, Angular 22, Vitest; runs on :4200):

```bash
npm start                                             # ng serve; proxies /api → localhost:8080 (proxy.conf.json)
npx ng build
npx ng test --watch=false                             # all specs
npx ng test --watch=false --include src/app/services/typing-engine.spec.ts   # one file
npx ng test --watch=false --filter "TypingEngine"     # by suite/test name (regex)
```

Formatting uses Prettier (`frontend/.prettierrc`: 100 columns, single quotes). There is no lint target.

To run the whole app, start the backend first, then `npm start`, then open http://localhost:4200. The frontend always calls relative `/api/...` URLs. In development these go through the dev proxy. `WebConfig` CORS for :4200 is only a fallback.

## Architecture

### Backend (`com.typing.trainer`)

The backend has no database. It is organized into two feature packages:

- `text/`: `TextService` loads `src/main/resources/passages.txt` at startup, one passage per non-blank line. A passage's id is its 1-based line index, so reordering or deleting lines changes the ids already stored in old results.
- `result/`: `ResultService` appends each session as one human-readable line to the file set by `typing.results.file` (default `./results/typing-results.txt`, relative to the backend's working directory). This file is the only storage. `GET /api/results` parses it back with a regex (`LINE`) and returns the results newest first.
  - The format written in `format()` and the regex `LINE` must stay in sync. Lines that don't match the regex are silently skipped.
  - The tests pin the exact line format.
  - `TypingResult` is the validated request record. `SavedResult` is what gets read back.

### Frontend (`frontend/src/app`)

Angular 22 standalone components, signals and zoneless change detection: there is no zone.js, so state must live in signals to trigger rendering.

- `services/typing-engine.service.ts` (`TypingEngine`, root singleton): holds all session state.
  - State: the passage, the state of each character (`pending | correct | wrong`), the cursor, start and end timestamps, and keystroke counts.
  - Derived stats (`wpm`, `accuracy`, `elapsedMs`) are `computed` signals.
  - A wrong key still moves the cursor forward. Backspace un-marks a character but does not undo keystroke counts, so accuracy counts every keystroke.
  - `result()` builds the payload for `POST /api/results`.
- `services/typing-stats.ts`: pure maths: WPM = (chars / 5) per minute, accuracy, and rolling WPM over an 8-second window. Rolling WPM returns `null` until there is at least 1.5 s of data. Unit-test logic here rather than in components.
- `components/typing-ticker/`: the adaptive scrolling, which is the core feature.
  - A `requestAnimationFrame` loop moves the strip with `style.transform` directly on the element, outside change detection.
  - `scrollPos` is in characters and is centred under the marker (`MARKER_RATIO`).
  - Each frame, the speed eases toward `PACE_RATIO` × rolling WPM. A catch-up factor, measured in characters, scales it: it stops when the caret is `BEHIND_STOP_CHARS` behind and doubles at `AHEAD_DOUBLE_CHARS` ahead.
  - All the tuning constants are at the top of the file.
  - An `effect` rewinds the ticker whenever the engine goes back to "not started", which happens on a new passage or a retry.
- `app.ts`: the shell.
  - A single `document:keydown` host listener handles all input. There is no focused input element.
  - It routes keys to the engine. Esc means restart or retry, Enter means next passage on the results screen, Tab is blocked, and Ctrl/Alt/Meta combos are ignored.
  - On the final character it calls `onFinished()` once, which saves the result and refreshes the history.
  - A 200 ms interval calls `engine.tick()` so elapsed time keeps updating while the user pauses.
- The theme lives in CSS custom properties in `src/styles.scss`: dark background, blue accent `--accent`.

## Docs and diagrams

- `user-flow.md` has the Mermaid user-flow diagrams and a table of every input on every screen.
- `typeflow-user-flow.drawio` has two pages: the high-level flow and all user interactions.
- `docs/*.drawio.svg` are the exports embedded in the README. Re-export them after editing the `.drawio` file, using the draw.io CLI (`-x -f svg -e -p <page>`) and the project skill in `.claude/skills/drawio`.
- If you change key handling or screens, update `user-flow.md` and the diagrams too.
