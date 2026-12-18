---
name: video-maker-3d
description: Make a Video 3D in Video Maker — a real 3D world rendered with three.js (a cafe, store, office or studio with light and shadows, objects whose screens play live content, people doing an action and a moving camera) with flat titles, voice, music and a call to action. Use it for high-impact reels, launches and promos where the product lives on screens in a place (digital signage, menus, apps on a phone or laptop), after the video-maker entry skill chose the 3d mode.
---

# Video 3D: brief, world storyboard and render

**Reel length:** 30 s is the target; up to 40 s is accepted when the story needs it (the brand's `social.reels.maxSeconds` is 40). Reels are never trimmed just to reach 30 s: if a reel runs 30–40 s and works, it ships as is. Over 40 s, tighten pauses or lines.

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
  `window` (shop window to the street), `checkout` (cash desk), `branch` (another branch with a big
  sign), `dev-desk` (a developer desk at night: the `tv` becomes a monitor on its stand on the desk,
  the `laptop` sits beside it, a warm desk lamp, keyboard, mug and the city through the window) or
  `dev-team` (a team room at night with a big `screen-wall` dashboard on the back wall, a desk for the
  `laptop` and side monitors with code), `optica` (an optical shop: oak counter, lit wall displays full of
  frames, a try-on mirror and a teal stool), `optica-taller` (the lab bench: lensometer, lens edger,
  bench lamp, shelves of work envelopes), `optica-gabinete` (the exam room in dark petrol: phoropter,
  exam chair, lit acuity chart), or the online shop world of IA Gestión Webs: `webs-calle` (a shop street
  at night with the shutters down and one window glowing violet with the store on a phone; its counter is
  the window sill), `webs-mostrador` (the counter at night with kraft boxes, violet tape and shelves of
  packages), `webs-taller` (a desk where violet glass web blocks float on the wall) or `webs-escenario`
  (a giant phone lying on a pedestal like a stage, its screen an online store). In `dev-desk` use one `tv` at most: it is the monitor. Each place of the story gets its own set: do not crowd several places into one.
- `shot`: `dolly-in`, `orbit`, `over-shoulder`, `hero-object`, `crane-down`, `hand-off` (starts on the
  phone or laptop and, when it publishes, travels to the tv or screen-wall that receives the piece) or
  `plug-in` (behind the tv while the player goes into the HDMI port, then to the front as the tv
  lights up). Never repeat it in two scenes in a row; `hero-object` for a phone or tablet the viewer
  has to read.
- `objects` (1 to 3, the first is the one the camera looks at): `tv`, `screen-wall`, `chalkboard`,
  `phone`, `tablet`, `laptop`, `poster` (printed price cards stuck on top of each other; with 4 to 12
  `notes: [{title, detail?, worn?}]` it becomes a shop window covered with different paper signs taped
  on crooked, `worn` being `sun`, `corner` or `crossed`, that stick one by one during a `dolly-in`) and `map`
  (a map of the country whose branch pins turn green, `map: {pins, label}`). Optical shop props, which
  lie on the counter and the camera looks down at them (`hero-object`, `dolly-in` or `orbit`):
  - `receta`: a real eye prescription (letterhead of the ophthalmologist, Lejos grid with OD/OI `rows`
    of `sph`, `cyl`, `axis`, `add`, signature and stamp). `faded: true` is the old crumpled paper with
    a coffee stain and the sphere unreadable, for the pain; `frame` leaves folded glasses beside it.
  - `sobres`: kraft work order envelopes (`items` 1 to 6 with `name`, `detail`, `note` sticky) that drop
    one by one into a pile, for the pain of the lab bench.
  - `estuche`: an open glasses case with the glasses inside, then a tag with the client `name` and
    «Listo para retirar» (`status`) drops beside it: the order is ready.
  - `armazones`: a velvet tray of `frames` (`carey`, `negro`, `dorado`, `cristal`, `verde`); `pick` lifts
    one toward the camera.
  - `computadora`: a desktop computer on the counter (monitor on its stand, keyboard and mouse); its
    `screen` is usually `pos`.
  Never use a `poster` for a prescription: it is a price card. Online shop props (IA Gestión Webs), also
  on the counter:
  - `burbujas`: chat bubbles that pop and pile up (`count` 6 to 24, `messages` like `?` or `¿precio?`),
    for the pain of answering by chat.
  - `carrito`: a shopping cart where `items` (1 to 4) products drop in, then an amber counter pops.
  - `pedido`: an amber order card with `name`, `time` and up to 3 `items` that arrives while a bell
    rings. Never prices.
  - `paquetes`: kraft boxes with violet tape and the client on the label (`items` 1 to 6 with `name` and
    `detail`) that pile up; `ready: true` gives each an amber check.
  - `pago`: an online checkout standing on the counter: the client pays by `method` (`tarjeta`, a card
    taps it; `qr`; `transferencia`) and an amber check says «Pago aprobado» (`status`, `name`).
  - `chat-pago`: a WhatsApp chat in 3D bubbles: the client asks (`ask`), the shop sends the order with a
    «Pagar online» link (`order`, `items`, `button`) and the client answers «Pagado» (`paid`).
  - `checkout`: the three steps of an online purchase (`steps`, Carrito, Pago and Envío) light up in a row.
  - `editor-web`: the web editor of the platform: a block of the palette (`blocks`, the second one) is
    dragged into the page, `theme: true` changes its color and «Publicar» turns into «Publicada».
  Real websites made by the brand, from full-page captures uploaded as project images (`upload_asset`,
  role image; capture with the screen-capture sub-skill, phone at 390 px wide and desktop at 1440 px):
  - `sitio`: one big phone that scrolls the website with a finger, with the client `name` on a tag.
  - `vitrina`: 2 to 4 phones in a row (`sites` with `image` and `name`); each comes forward and scrolls.
  - `dispositivos`: the same website on a laptop (`desktop` capture), a tablet and a phone (`mobile` capture)
    that scroll together. Show the client name only when the client agreed.
  Object options:
  - `power`: `off` (a dusty screen that never turns on) or `turn-on` (lights up halfway).
  - `plug: true` on a tv, with `shot: "plug-in"`: the player goes into the HDMI port and the tv turns on.
  - `cells` on a screen-wall: what each screen shows on its own (promos, `off`, `stale`) so the wall
    looks messy; up to 6 builds a 3 × 2 wall, 7 to 20 a large 4 × 5 wall. With a `publish` laptop and
    `shot: "hand-off"`, every cell switches to the wall's `screen` in a cascade.
  - `flip` on a chalkboard: the board turns around and its back is a tv showing that screen.
- `screen` kinds:
  - `pos`: the shop cash register (`title`, `shift`, `client`). Product tiles are tapped and each of the
    `items` (`name`, `detail`, `price` only when the brand shows prices) lands on the ticket, then the
    `payment` chip (`Efectivo`, `Tarjeta`, `Transferencia`) lights up and `button` («Cobrar») turns into
    `done` («Venta registrada»). Show it on a `computadora` with `dolly-in`; any till or sale story.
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
    the camera travels to the phone and the chat starts after the press. A laptop in `hero-object` now
    sits under the title; a tablet still reads best for a long record.
  - `chat` takes `large: true` for a short conversation the viewer has to read (the message to one client).
  - `captura` (laptop, tablet, tv or computadora): real captures of the system panel or of a website, uploaded
    as project images and shown as they are. 1 to 4 `shots` play one after another with a soft fade, each
    with an optional `focus` (a 0–1 box of the capture the screen zooms into so the viewer reads it), `tap`
    (a 0–1 point where a pointer clicks with an accent ring) and `label` (a short accent chip that names the
    step). Use it whenever the user has real captures: they explain the product better than anything drawn.
    Give about 2 s per shot.
  - `stale` (faded old content) and `off` (a black screen).
- Programming screens (any tv, laptop, tablet or screen-wall; dark editor look with the brand accent
  and the brand mono font). Keep code lines under 40 characters so they read on a phone:
  - `code`: an editor with `file` on its tab, `language` on the status bar and up to 14 `lines`
    (indent with spaces) typed character by character with syntax colors; `highlight` (line index)
    lights up with an accent band once it is written; `typing: false` shows the file already written.
  - `terminal`: `title` and 1 to 4 `commands` (`run` typed after the prompt, up to 6 `output` lines).
    Output with ✓, pass or listo is green, ✗, fail or error red, warn amber; it scrolls smoothly.
    `done` pops a green pill at the end («Todo en verde», «Deploy listo»).
  - `agent`: the person types `prompt` to the agent (`name`, for example Claude), then 2 to 6 `steps`
    (`text` like «Lee 4 archivos», a short `detail` shown in green when the step ends like «12/12» or
    «#128», and `tool`: read, edit, test, run, search, pr, deploy, inferred from the text when omitted)
    spin and get a check one after another; `done` («PR #128 abierto») is the publish moment.
  - `diff`: a pull request (`title`, `number`, `branch`, `file`) with up to 10 `lines` marked `change`
    add (green +) or remove (red −), then «Todos los checks pasaron» (`checks`) and a merge `button`
    that is pressed and turns into `done` («Mergeado»): that press is the publish moment.
  - `pipeline`: CI `stages` (2 to 6, `name` and a short `detail`) that go from queued to amber to
    green one after another; `fail` (stage index) turns that one red and stops the rest, for the pain;
    `done` pops when every stage passed. On a receiver it starts running when it receives.
- **The agent ships**: `set: "dev-team"`, `shot: "hand-off"`, a `laptop` with `agent` and a
  `screen-wall` whose `screen` is a `pipeline` and whose `cells` mix `pipeline` with `fail`, `code` and
  `terminal` with ✗ lines: the cells play their own red content and, after the agent finishes, every
  cell switches in a cascade to the pipeline that runs to green. `minSec` 8.5. A `laptop` with `agent`
  or `diff` and a `tv` on `dev-desk` works the same way: the monitor receives after the publish.
- `minSec` for programming screens: 6 for `code` typing 7 lines, 5.5 for a `terminal` with two
  commands, 6 for `diff` and `pipeline`, 8.5 for an `agent` with hand-off.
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

- **Pain → fix by place**: a chalkboard rewritten by hand, a reprinted `poster` or a `poster` with
  `notes` (the window full of old signs, best in the `window` set with 6 to 9 short titles), then the same
  place with a tv (`flip`, `turn-on`, `plug`), the price changed from the phone, and `before-after`.
- **Many places**: `stations` without `screen` for the chaos, a messy `screen-wall` with `cells`, a
  `chat` with the same question many times, one `publish` with `hand-off` to the wall, `stations`
  that all switch, a `list` with `total` and `footer` for central control, and the `map`.
- Keep scene titles to two short lines; a long `list` title collides with its counter pill.
- **Programming with AI** (brand estebanburgos and any software story): the editor typing on the
  `dev-desk` monitor with a `terminal` on the laptop, the tests in green on the laptop with
  `hero-object`, the `agent` that opens the PR with `hand-off` to the `dev-team` wall that turns green,
  the `diff` merged on a tablet with `hero-object`. No people: the screens carry the story.
- **Client record** (brand optica-gestion and any optical shop, always in the `optica` sets): the pain in a
  `chat` (the client sees blurry) and the `faded` `receta` or the pile of `sobres` on `optica-taller`, then a `ficha` that fills in, the order `ficha` that turns ready with a WhatsApp button
  (`hand-off` to the phone), the message in a `large` chat, the `estuche` with the client's tag and a
  `list` with the client history. The tablet with the record goes on `optica-gabinete` or `optica`.
- **Online shop** (brand iagestion-webs, always in the `webs-*` sets): the pain with `burbujas` on
  `webs-calle` at night or a phone with a `chat` of the same question, the `carrito` filling on
  `webs-escenario`, the `pedido` arriving on `webs-taller` or `webs-mostrador`, and the `paquetes` with
  `ready: true` on `webs-mostrador`. To sell how easy it is to get paid and to edit the web: the order
  paid inside the chat with `chat-pago` on `webs-escenario`, the `pago` by QR on `webs-calle` at night (the
  shop is closed and still sells), the `checkout` on `webs-mostrador`, and the `editor-web` on `webs-taller`.
  To show the finished product (our websites): the `vitrina` on `webs-escenario`, one `sitio` scrolled on
  `webs-calle` and `dispositivos` on `webs-taller`. `minSec` 6 for a `vitrina` of three sites.
  To explain a plan or a feature with the real panel: a `laptop` (or a `tablet` held to the camera with
  `hero-object`) with a `captura` that zooms into the step and clicks the button, one idea per scene.
  No people: the props carry the story.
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

Look at a 20-second `sample` before the full render: titles must not cover the main
object, the camera never sits inside a person and the screen text is readable at phone size. Fix by
changing the `shot`, the number of `people` or the object order, then render again.

Also check, in frames taken one after another (not only a contact sheet), that heads, phones and
screens do not jump between frames: movement must be slow and continuous.
