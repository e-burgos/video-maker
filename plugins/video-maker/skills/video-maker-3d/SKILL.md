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
- `set`: `cafe`, `store`, `office` or `studio` (a clean podium for one hero object).
- `shot`: `dolly-in`, `orbit`, `over-shoulder`, `hero-object`, `crane-down` or `hand-off` (starts on the
  phone or laptop and, when the AI publishes, travels to the tv that receives the promo). Never repeat it in
  two scenes in a row; `hero-object` for a phone or tablet the viewer has to read.
- `objects` (1 to 3, the first is the one the camera looks at): `tv`, `screen-wall`, `chalkboard`,
  `phone`, `tablet`, `laptop`, each with a `screen`:
  - `menu`: 1 to 4 pages (`name`, `hours` like "07 a 12 h", `tone`, up to 4 `rows` with `text` and
    `detail`). Each next page slides in when the clock chip reaches its start hour.
  - `schedule`: blocks with `name`, `hours` and `tone` that grow in order, and an optional `toggle`
    that switches on at the end.
  - `promo`: `headline`, `detail` (a pill), `badge` (a seal of one or two words), `tone`, with a big
    food illustration, stripes and a shine.
  - `ai-promo` (on a phone, tablet or laptop): the owner types `prompt` to the AI assistant, the AI
    thinks and builds the promo (`headline`, `detail`, `badge`, `tone`), then «Publicar en
    pantallas». Pair it with a second object `tv` whose `screen` is a `promo` with the same texts
    and `shot: "hand-off"`: the tv receives it when it is published. Give the scene `minSec` 6.
  - `list`: a `title` and items that turn green one by one.
  - `chalk` (only on a chalkboard): hand-written `rows`, `erase: true` to sweep them away.
- Menus and promos draw food illustrations from the item names (café, medialunas, tostado,
  ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta). Set `icon` on a row or a promo, or
  `feature` on a menu page, only when the words do not say the dish.
- `people` (optional): `count` 1 to 6 and `action`: `wait`, `look-phone` (one checks the phone
  until the screen changes), `turn` or `celebrate`. They are real-looking adults in street clothes,
  seen from behind while they look at the screen. Use them in one scene only, usually the first one
  (the pain: people waiting in front of the board, one distracted by the phone), with
  `shot: "over-shoulder"`. After that the screens carry the story and nobody appears again.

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
