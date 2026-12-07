# TypeFlow – User Flow

This page has two diagrams:

1. **[High-level flow](#1-high-level-flow):** the journey through the app, from opening it to seeing a score.
2. **[All user interactions](#2-all-user-interactions):** every input a player can give on each screen, and what it does.

Whiteboard version: https://claude.ai/artifact/CHK41SCvSWEbyMt3iYuw4R

---

## 1. High-level flow

The basic loop is: get a passage, type it, see the score, then go again.

```mermaid
flowchart LR
    start([Open the app]) --> load[Load a passage]
    load --> type[Type the scrolling text]
    type --> results[See speed & accuracy]
    results --> save[(Result saved to<br/>typing-results.txt)]
    results -- same passage --> type
    results -- new passage --> load

    classDef main fill:#dbeafe,stroke:#3b82f6,color:#111
    classDef store fill:#fef3c7,stroke:#d97706,color:#111
    class start,load,type,results main
    class save store
```

| Step | What happens |
|---|---|
| Open the app | The player goes to `localhost:4200` |
| Load a passage | A random practice text is fetched from the backend |
| Type the scrolling text | The text scrolls from 60 WPM, then follows the player's pace |
| See speed & accuracy | WPM, accuracy, time, keystrokes and errors are shown |
| Result saved | One line is appended to `backend/results/typing-results.txt`, and the history table updates |

---

## 2. All user interactions

This diagram shows every input the player can give on each screen.

- Arrows that point back to the same screen are inputs that keep you on that screen.
- Dashed notes are things the app does on its own.

```mermaid
stateDiagram-v2
    direction LR

    [*] --> Loading : open the app

    Loading : Loading passage
    LoadError : Couldn't load
    Ready : Ready (text still)
    Typing : Typing (text scrolling)
    Results : Results

    Loading --> Ready : passage arrives
    Loading --> LoadError : backend unreachable
    LoadError --> Loading : click "try again"

    Ready --> Typing : type any letter (starts the timer)
    Ready --> Ready : Esc · restart

    Typing --> Typing : correct letter → turns bright
    Typing --> Typing : wrong letter → turns red, +1 error
    Typing --> Typing : Backspace → step back and fix
    Typing --> Typing : Tab / Ctrl / Alt / Cmd shortcuts → ignored
    Typing --> Ready : Esc · restart same passage
    Typing --> Results : type the last letter

    Results --> Loading : Enter / "Next passage" button
    Results --> Ready : Esc / "Retry" button

    note right of Typing
        App, on its own:
        text speed starts at 60 WPM,
        then aims for 90% of your recent pace.
        Slows when you fall behind,
        stops 10 letters past your cursor.
    end note

    note right of Results
        App, on its own:
        appends the result to typing-results.txt
        and refreshes "Recent results".
        Backend down → "Could not save" message.
    end note
```

### Interaction matrix

What each input does on each screen. A dash (—) means the input has no effect.

| Input | Ready | Typing | Results | Couldn't load |
|---|---|---|---|---|
| Letter, digit, space, punctuation | Starts typing and judges the letter | Correct: bright, cursor moves on. Wrong: red, +1 error, cursor moves on. | — | — |
| Backspace | — | Steps back one letter so it can be fixed (still counts against accuracy) | — | — |
| Esc | Restart (same passage) | Restart (same passage) | Retry (same passage) | — |
| Enter | — | — | Next passage | — |
| Tab | Blocked | Blocked | Blocked | Blocked |
| Ctrl / Alt / Cmd + key | Ignored (browser shortcuts still work) | Ignored | Ignored | Ignored |
| Stop typing | — | Text slows and stops 10 letters past the cursor | — | — |
| Click "Next passage" | — | — | Loads a new passage | — |
| Click "Retry" | — | — | Restarts the same passage | — |
| Click "try again" | — | — | — | Reloads a passage |
| Scroll down | Recent results table (last 10) | Recent results table | Recent results table | Recent results table |
