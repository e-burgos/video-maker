---
name: video-maker-3d
description: Make a Video 3D in Video Maker — a real 3D world rendered with three.js (a cafe, store, office or studio with light and shadows, objects whose screens play live content, people doing an action and a moving camera) with flat titles, voice, music and a call to action. Use it for high-impact reels, launches and promos where the product lives on screens in a place (digital signage, menus, apps on a phone or laptop), after the video-maker entry skill chose the 3d mode.
---

# Video 3D: brief, world storyboard and render

A Video 3D follows the same flow as motion graphics: brief, AI storyboard, the user's OK, then
voice, music and render. Follow `../video-maker-motion-brief/SKILL.md` for the brief, images, music,
approval and review. This skill only covers what changes.

## 1. When to pick it

| The user wants… | Mode |
| --- | --- |
| a place where the product lives: a menu on the cafe TV, a screen wall in a store, a phone app on a counter | `3d` |
| interfaces, charts, lists or flat explainers | `motion` |
| a real screen recording or their own clips | `footage` |

Create the project with `create_project` and `mode: "3d"`. The brief, `write_motion_brief`,
`start_job` (kind `motion`) and every motion tool work the same.

## 2. The script

Write it as a story in places: the pain in the place (a chalkboard rewritten by hand, people
waiting), the brand, then the solution seen on the screens (the menu changes by itself at noon,
the schedule set once from the phone), then the call to action. One idea per scene, 4 to 7 scenes.
Prices only when the user gives them.

## 3. The world scene (`world3d`)

Every scene except `brand-reveal` and `cta` is `world3d`. Its props:

- `title` and `accent`: a short flat headline over the world, at the top.
- `set`: `cafe`, `store`, `office`, `studio` (a clean podium for one hero object), `butcher`,
  `window` (shop window to the street), `checkout` (cash desk) or `branch` (another branch with a big
  sign). Each place of the story gets its own set: do not crowd several places into one.
- `shot`: `dolly-in`, `orbit`, `over-shoulder`, `hero-object`, `crane-down`, `hand-off` (starts on the
  phone or laptop and, when it publishes, travels to the tv or screen-wall that receives the piece) or
  `plug-in` (behind the tv while the player goes into the HDMI port, then to the front as the tv
  lights up). Never repeat it in two scenes in a row; `hero-object` for a phone or tablet the viewer
  has to read.
- `objects` (1 to 3, the first is the one the camera looks at): `tv`, `screen-wall`, `chalkboard`,
  `phone`, `tablet`, `laptop`, `poster` (printed price cards stuck on top of each other) and `map`
  (a map of the country whose branch pins turn green, `map: {pins, label}`). Object options:
  - `power`: `off` (a dusty screen that never turns on) or `turn-on` (lights up halfway).
  - `plug: true` on a tv, with `shot: "plug-in"`: the player goes into the HDMI port and the tv turns on.
  - `cells` on a screen-wall: what each screen shows on its own (promos, `off`, `stale`) so the wall
    looks messy; up to 6 builds a 3 × 2 wall, 7 to 20 a large 4 × 5 wall. With a `publish` laptop and
    `shot: "hand-off"`, every cell switches to the wall's `screen` in a cascade.
  - `flip` on a chalkboard: the board turns around and its back is a tv showing that screen.
- `screen` kinds:
  - `menu`: 1 to 4 pages (`name`, `hours` like "07 a 12 h", `tone`, up to 4 `rows` with `text` and
    `detail`). Each next page slides in when the clock chip reaches its start hour.
  - `schedule`: blocks with `name`, `hours` and `tone` that grow in order, and an optional `toggle`.
  - `promo`: `headline`, `detail` (a pill), `badge`, `tone`, with a food illustration and a shine.
  - `ai-promo` (phone, tablet or laptop): the owner types `prompt`, the AI builds the promo, then
    «Publicar en pantallas». Pair it with a `tv` showing the same `promo` and `shot: "hand-off"`;
    `minSec` 6.
  - `publish` (laptop or phone): a promo card and a `button` that is pressed, then `done`. Pair it
    with the tv or screen-wall that receives it and `shot: "hand-off"`.
  - `chat` (phone): a group `title`, `subtitle`, `messages` that pile up faster and an `unread`
    counter. For the pain of asking the same thing many times.
  - `prices` (tv or flip side): a price board whose `change` line gets a new price when a phone
    publishes; `price-edit` (phone): the owner retypes that price and presses the button.
  - `before-after`: the old chalk lines next to the digital board.
  - `list`: a `title` and items that turn green one by one; `total` adds a pill counting up to
    «30/30 en línea» and `footer` a band that rises when every row is green.
  - `chalk` (only on a chalkboard): hand-written `rows`, `erase: true`, `rewrite` after erasing.
  - `ficha` (tablet or laptop): a client record for opticians or clinics. The client `title` is typed,
    the prescription `rows` (`eye`, `sph`, `cyl`, `axis`, up to 2) fill cell by cell, `add` is a pill and
    up to 3 `fields` (frame, lens, doctor) slide in. `heading` names the app section (Fichas, Órdenes de
    servicio) and `grid` the word over the eyes (Lejos, Cerca). With `filled: true`, a `status` pill
    (`from` → `to`) and a WhatsApp `button`, plus a second `phone` with a `chat` and `shot: "hand-off"`,
    the camera travels to the phone and the chat starts after the press. Use a tablet: on a laptop the
    hero shot crowds the title.
  - `chat` takes `large: true` for a short conversation the viewer has to read (the message to one client).
  - `stale` (faded old content) and `off` (a black screen).
- `stations` (2 to 4, instead of `objects`): a tour of separate places (branches, the window, the
  checkout) with a `label` under each tv. Each tv goes from `before` to `screen` with a green check;
  omit `screen` and the tv keeps showing `before`: a branch out of control, for the pain. `sign`
  names a `branch` on its wall. Give the scene about 0.9 s per station on top of the voice.
- Menus and promos draw food illustrations from the item names (café, medialunas, tostado,
  ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado). Set `icon` or `feature` only
  when the words do not say the dish; a promo with no dish in its words still gets a cup, so say the
  product in `headline` or `detail` when it matters.
- `people` (optional): `count` 1 to 6 and `action`: `wait`, `look-phone`, `turn` or `celebrate`.
  Real-looking adults in street clothes, seen from behind while they look at the screen. Use them in
  one scene only, usually the first one, with `shot: "over-shoulder"`. Most reels need none: the
  screens carry the story.

## 3b. Story patterns that worked

- **Pain → fix by place**: a chalkboard rewritten by hand or a reprinted `poster`, then the same
  place with a tv (`flip`, `turn-on`, `plug`), the price changed from the phone, and `before-after`.
- **Many places**: `stations` without `screen` for the chaos, a messy `screen-wall` with `cells`, a
  `chat` with the same question many times, one `publish` with `hand-off` to the wall, `stations`
  that all switch, a `list` with `total` and `footer` for central control, and the `map`.
- Keep scene titles to two short lines; a long `list` title collides with its counter pill.
- **Client record**: the pain in a `chat` (the client sees blurry) and a `poster` with the prescription
  rewritten, then a `ficha` that fills in, the order `ficha` that turns ready with a WhatsApp button
  (`hand-off` to the phone), the message in a `large` chat and a `list` with the client history.
- Titles over light sets keep their accent legible on their own; brands without a highlight get a light
  accent gradient in 3D titles.

Titles in a 3D video always enter flat and stay still: the studio picks calm entrances (mask, line
or word) and soft exits by itself, and the world camera is the only thing that moves. Do not set
`titleStyle`, `exit` or `camera` on these scenes.

Keep the brief's own rules: prices, contact data, forbidden words and colors stay exactly as the
brief says, also in screen texts.

Give each scene `minSec` so its screen has time to play: 4.5 s for a chalkboard, 5.5 s for a menu
that changes, 5 s for a schedule.

## 4. Review

Look at the sample (`sample.seconds` 20) before the full render: titles must not cover the main
object, the camera never sits inside a person and the screen text is readable at phone size. Fix by
changing the `shot`, the `people.count` or the object order, then render again.

Also check, in frames taken one after another (not only a contact sheet), that heads, phones and
screens do not jump between frames: movement must be slow and continuous.
