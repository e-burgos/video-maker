# Recording guide

## Cost lessons

These rules took recorded tutorials from about three hours (rediscovering the UI run after run) to about
forty minutes and a single take.

1. **One rehearsal that walks the whole flow** and prints what each step found (`count()`, visible,
   texts). Run, read, fix everything, run once more.
2. **Read the UI code before the first rehearsal**, all at once: `aria-label`, `title`, button texts,
   stable test ids. Write the selectors once.
3. **Short timeouts in the rehearsal, and verify before the expensive action.** A blind click at the end of
   a flow that creates records cannot be repeated without creating them again. Verify the content (whose
   record opened), not only that something opened.
4. **Desktop and mobile are the same flow with another format.** Parametrize instead of copying.
5. **Review frames in one targeted extraction**: first frame, each risky milestone, last frame.
6. **The previous state defines the video.** Before recording, list the real state (records, media) and
   decide what is shown; note what was created and needs cleanup.
7. **Tutorials find bugs: budget for it.** Recording is the cheapest audit of a flow.

| Step | Target time |
| --- | --- |
| Map controls in the code and write the flow from the example | 15 min |
| One rehearsal and fixes | 10 min |
| Final take | video length + 2 min |
| Frames, upload, handover | 10 min |

## Demo data between rehearsal and take

- A rehearsal that saves records (a sale, a form, a payment) changes what the take will show. Reset the
  demo data between the last rehearsal and the take; a rehearsal that failed before saving changed
  nothing.
- Date-dependent screens ("today", open cash register, due dates) need the data anchored to the recording
  day before the take.
- When other people or sessions share the demo environment, agree a window before recording. A reset of
  the data during a take means recording that take again.
- Record what the take created (ids, names) in the handover, so whoever owns the data can clean it up.

## Selectors that cost a rehearsal

| Situation | Selector |
| --- | --- |
| Custom select of a UI library (button that opens a listbox) | the trigger by its `id` (often the field name, `role="combobox"`), then `getByRole('option', { name, exact: true })` |
| The same control twice on one screen (one per cart row, per eye, per item) | scope to the row (`filter({ hasText })`) or pick `.first()`/`.last()` on purpose, and verify which row opened |
| A search that keeps the previous results while typing | wait for the expected result text, not for a loader |

When a selector fails, probe once with a rehearsal that prints roles, ids and texts of that area; do not
guess again.

## Traps already handled by the recorder

| Trap | Handled by |
| --- | --- |
| The session lives in `sessionStorage` and `storageState` does not keep it | the login context copies it and seeds it with an init script |
| An overlay (tour, banner) intercepts clicks | `onNavigate(page)` runs after every `goTo` |
| A target wider than the screen receives the click somewhere else | `click` aims inside the visible part; `preciseClick` delegates the click to Playwright |
| Visible text differs from the accessible name (CSS `uppercase`) | selectors with case-insensitive regexes |
| The cursor is not drawn in the recording | a synthetic cursor is injected and re-injected every 1.5 s |
| A slow server step leaves dead time on screen | `waitUntil(condition, { outputSeconds })` speeds that stretch up and moves later milestones |
| Mouse moves in straight lines at constant speed | Bézier paths with easing, slight overshoot on long moves |

## Re-doing one stretch

```js
import { joinTakes, writeTimedScript } from './record.mjs';

const first = { video: '/abs/take1/my-flow.mp4', to: 42.0, milestones: take1.milestones };
const second = { video: '/abs/take2/my-flow.mp4', from: 3.5, milestones: take2.milestones };
const joined = joinTakes({ takes: [first, second], output: '/abs/final/my-flow.mp4' });
writeTimedScript({ milestones: joined.milestones, narration, file: '/abs/final/script.txt' });
```

Milestones outside each take's range are dropped; the others shift to the joined timeline. Narration and
milestones must stay 1:1.

## Producing a series (many tutorials of one product)

Lessons from a series of 168 recorded tutorials and 15 motion videos. Most of the cost was in re-recording, never in
writing.

1. **Record only the exact version whose last rehearsal was clean.** Any change of text, route, data or screen
   moves the timing of everything after it: rehearse again.
2. **An app bug found in a rehearsal is fixed in the app**, installed and rehearsed again. Do not route around it
   or cut it in the edit: the customer has the same bug.
3. **One recording or render at a time; scripts and rehearsals go ahead in parallel.** Never queue takes of
   versions that may still change.
4. **Record with the final voice.** The studio stores each sentence, so a mistake costs one sentence, not a video.
5. **Shared flow files are frozen while a video is in progress**: editing one invalidates every rehearsal.

### Voice against screen

- Compare each click with the second its word is spoken (about 14 to 17 letters per second). A click more than 1 s
  before its word: reorder the sentence. More than 3 s after it: split the sentence, with its own milestone.
- An action glued to the end of another sentence gets its own line and milestone.
- No silence of 5 s or more, unless something the voice announced is visibly advancing.
- Keep the pointer beside the text it shows, never on top of it, and away from charts and column titles: hovering
  opens tooltips and buttons.

### Loading screens

- Visit every route of the flow, and the details and photo dialogs it opens, off camera at the start.
- Preload also when the machine is idle in the rehearsal: the take may run with it loaded, and a screen that took
  1 s takes 8 s.
- In a single-page app move with its own navigation, which keeps the cache. If a preloaded screen then shows old
  data, it is an app bug (a mutation that does not refresh that query): report it, a full reload only hides it.

### Read the frames, not the exit code

A flow that ends well only proves that the steps ran. In the frames, at full size: add up the totals on screen, again
after each charge, refund or cancellation; compare the same figure in every screen that shows it; check dates,
names and plan names; look for cut text, empty states and loaders of 0.5 s or more.

## Timing

- A line needs `words / 2.5 + 0.6` seconds; `lineWindow(n)` waits exactly that after the action.
- `VIDEO_MAKER_PACE=0.7` (or `config.pace`) shortens every reading pause without touching cursor speed,
  typing or the narration windows.
- Marks in `script.txt` refer to the final recording, after trimming and sped-up waits. They are rounded up to the
  next second, so a sentence never starts before its scene.

## When the studio reports a line that did not fit

The voice job reports lines whose sentence was longer than their window. Shorten that sentence, or add
`air()` after its action and record again. Do not ask the voice to speed up.
