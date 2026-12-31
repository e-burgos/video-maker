# Motion storyboard reference

Generated from libs/motion-graphics/src/storyboard/motion-storyboard.schema.ts — do not edit by hand; run `pnpm nx run plugin-references:plugin-references`.

Machine-readable schema: `schemas/motion-storyboard.schema.json`.

| Field | Type | Required | Allowed values | Default | Applies to | Description |
| --- | --- | --- | --- | --- | --- | --- |
| `version` | const 1 | yes | `1` |  |  |  |
| `title` | string | yes |  |  |  |  |
| `brand` | string (pattern ^[a-z][a-z0-9-]*$) | yes |  |  |  |  |
| `format` | enum | yes | `16:9`, `9:16` |  |  |  |
| `beatSync` | boolean | yes |  |  |  |  |
| `music` | object \| null | yes |  |  |  |  |
| `music.track` | string | yes |  |  |  |  |
| `music.volume` | number (min 0.05, max 1) | no |  |  |  | Legacy music level; the real level is calibrated automatically (about -27 LUFS without voice, 14.5 dB lower under the voice) and this value does not change it |
| `music.mode` | enum | no | `bed`, `segments` |  |  | bed (default): the music runs under the voice, ducked while it speaks. segments: the music plays full in the intro, the outro and the voice-free gaps of 2 s or more, with 0.6 s fades, and drops to a very low floor while the voice speaks |
| `music.floorDb` | number (min -60, max -6) | no |  |  |  | Only with mode segments: dB below the full music level while the voice speaks; default -30 |
| `voice` | object | no |  |  |  |  |
| `voice.id` | string | yes |  |  |  |  |
| `voice.lengthScale` | number (min 0.7, max 1.4) | yes |  |  |  |  |
| `depth` | boolean | no |  |  |  | 3D staging (depth planes, camera moves, 3D entrances and exits). On by default; false gives a flat video |
| `look` | object | no |  |  |  | Optional presentation of the whole video; without it the video looks as always |
| `look.theme` | enum | no | `dark`, `light` |  |  | Background of the video: dark (default, the brand colors as they are) or light (white background and dark text derived from the brand palette). light needs the "-light" version of the brand logo and isotipo files |
| `look.beatDots` | boolean | no |  |  |  | Four dots that blink with the beat in the bottom right corner. On by default; false removes them |
| `look.cornerLogo` | enum | no | `always`, `auto` |  |  | Small brand logo in the top left corner: always (default) or auto, hidden in the scenes that already show the big logo (cta, brand-reveal) or a large capture |
| `look.ending` | enum | no | `fade`, `hold` |  |  | How the last scene ends: fade (default) or hold, which keeps it on screen until the last frame |
| `look.captures` | enum | no | `default`, `large` |  |  | Size of the ui-walkthrough captures without title: default or large, about 86% of the frame width. large also rests the pointer on the bottom right corner of each highlight, so it does not cover the highlighted figure |
| `look.transition` | enum | no | `default`, `push` |  |  | Change of scene: default (each scene leaves before the next one enters) or push, where the next scene arrives already composed and pushes the previous one out, so the frame is never empty |
| `look.opening` | enum | no | `default`, `centered` |  |  | hook scenes without screen: default (text on the left half) or centered, one large line in the middle of the frame |
| `scenes` | object[] (minItems 2, maxItems 16) | yes |  |  |  |  |
| `scenes[].id` | string (pattern ^[a-z][a-z0-9-]*$) | yes |  |  |  |  |
| `scenes[].chapter` | string | no |  |  |  |  |
| `scenes[].vo` | string | yes |  |  |  | Exact voice-over line for this scene, spoken in the target language |
| `scenes[].minBars` | number (max 16) | no |  |  |  |  |
| `scenes[].minSec` | number (max 60) | no |  |  |  | Minimum scene length in seconds, kept with or without beat sync and never cutting the voice; use it for scenes that carry several visual steps |
| `scenes[].anchor` | const drop \| number (min 0) | no | `drop` |  |  |  |
| `scenes[].direction` | object | no |  |  |  | How this voice-over line is delivered: pace, energy, pause after the line and words to stress. Omit it for the voice default |
| `scenes[].direction.intent` | string (maxLength 240) | no |  |  |  | Free-text delivery intent, e.g. "reassuring, closing the idea". |
| `scenes[].direction.pace` | enum | no | `slow`, `normal`, `fast` |  |  | slow stretches the line 12%, fast shortens it 8%; normal leaves the voice pace untouched. |
| `scenes[].direction.energy` | enum | no | `calm`, `neutral`, `lively` |  |  | calm lowers the prosody variation of the voice, lively raises it; neutral leaves the model defaults. |
| `scenes[].direction.pauseAfterMs` | integer (min 0, max 2000) | no |  |  |  | Silence appended after the line. |
| `scenes[].direction.emphasis` | string[] (maxItems 8) | no |  |  |  | Words to stress; recorded for engines that support it, ignored by Piper. |
| `scenes[].camera` | enum | no | `orbit`, `dolly`, `still` |  |  | 3D camera of the scene: orbit (slow turn around the content, text and visual on different depth planes), dolly (slow push in, no turn; the default for ui-walkthrough) or still (no camera move; the default for connections). Omit it and the studio picks it |
| `scenes[].titleStyle` | enum | no | `split-chars`, `split-words`, `split-lines`, `mask-up`, `scramble`, `flip-words`, `depth-chars`, `banner` |  |  | How the scene headline enters: by letter, word or line, rising out of a mask, scrambled, words flipping up in 3D (flip-words) letters flying in from the depth (depth-chars) or flat plates that wipe in, the title on a highlight plate and the accent on a white plate below (banner, never picked on its own). Omit it and the studio rotates it, never repeating the two previous scenes |
| `scenes[].exit` | enum | no | `blur-up`, `slide-left`, `scale-down`, `wipe`, `iris`, `drop`, `fold`, `push-back`, `tumble`, `whip`, `zoom-through` |  |  | How the scene leaves the frame. Never repeat the exit of the previous scene; use wipe, iris or slide-left before a new chapter. fold turns the scene away like a page, push-back sends it into the depth, tumble tips it over backwards, whip throws it to the left with motion blur and the next scene comes in from the right the same way, zoom-through flies into the camera and the next scene grows out of the blur. Omit it and the studio rotates exits on its own; the last scene always fades out |
| `scenes[].kind` | const hook / const problem / const brand-reveal / const feature / const remote-update / const schedule / const dashboard / const ai-generate / const context / const suggestion / const product / const gallery / const step / const connections / const ui-walkthrough / const do-dont / const cta / const world3d | yes | `hook`, `problem`, `brand-reveal`, `feature`, `remote-update`, `schedule`, `dashboard`, `ai-generate`, `context`, `suggestion`, `product`, `gallery`, `step`, `connections`, `ui-walkthrough`, `do-dont`, `cta`, `world3d` |  |  |  |
| `scenes[].props` | object | yes |  |  |  |  |
| `scenes[].props.lines` | object[] (minItems 1, maxItems 2) | yes |  |  | `kind=hook` |  |
| `scenes[].props.lines[].title` | string | yes |  |  | `kind=hook` |  |
| `scenes[].props.lines[].accent` | string | no |  |  | `kind=hook` | Words shown right AFTER the title (or tagline) in the accent gradient; never repeat words of the title |
| `scenes[].props.lines[].accentColor` | enum | no | `brand`, `highlight` |  | `kind=hook` | Color of the accent words: brand (the brand gradient) or highlight (the brand highlight color, used for boxes and key words). Defaults to highlight when the brand defines one, otherwise brand |
| `scenes[].props.lines[].cue` | string | no |  |  | `kind=hook` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.screen` | object | no |  |  | `kind=hook` |  |
| `scenes[].props.screen.kicker` | string | no |  |  | `kind=hook` |  |
| `scenes[].props.screen.text` | string | yes |  |  | `kind=hook` |  |
| `scenes[].props.screen.stamp` | string | no |  |  | `kind=hook` |  |
| `scenes[].props.screen.offCue` | string | no |  |  | `kind=hook` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.screen.stampCue` | string | no |  |  | `kind=hook` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.backdrop` | object | no |  |  | `kind=hook`, `kind=brand-reveal`, `kind=cta` | Large image that rises from the bottom edge and fills the lower half of the frame, under the text |
| `scenes[].props.backdrop.image` | string | yes |  |  | `kind=hook`, `kind=brand-reveal`, `kind=cta` | Photo or screen of the product |
| `scenes[].props.backdrop.frame` | enum | no | `photo`, `phone`, `browser` |  | `kind=hook`, `kind=brand-reveal`, `kind=cta` | How it is framed; default photo |
| `scenes[].props.kicker` | string | no |  |  | `kind=problem`, `kind=feature`, `kind=product` |  |
| `scenes[].props.items` | object[] (minItems 2, maxItems 4) | yes |  |  | `kind=problem` |  |
| `scenes[].props.items[].icon` | enum | yes | `alert`, `bell`, `box`, `cable`, `calendar`, `chart`, `check`, `clock`, `cloud`, `dollar`, `image`, `lock`, `message`, `monitor-off`, `phone`, `pin`, `play`, `plug`, `router`, `shield`, `signal`, `sparkles`, `sun`, `trending-up`, `tv`, `usb`, `users`, `wifi`, `wifi-off`, `x`, `zap` |  | `kind=problem` |  |
| `scenes[].props.items[].label` | string | yes |  |  | `kind=problem` |  |
| `scenes[].props.items[].cue` | string | no |  |  | `kind=problem` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.strike` | boolean | yes |  |  | `kind=problem` |  |
| `scenes[].props.tagline` | string | no |  |  | `kind=brand-reveal`, `kind=cta` |  |
| `scenes[].props.accent` | string | no |  |  | `kind=brand-reveal`, `kind=feature`, `kind=remote-update`, `kind=schedule`, `kind=dashboard`, `kind=ai-generate`, `kind=context`, `kind=suggestion`, `kind=product`, `kind=step`, `kind=connections`, `kind=ui-walkthrough`, `kind=do-dont`, `kind=cta`, `kind=world3d` | Words shown right AFTER the title (or tagline) in the accent gradient; never repeat words of the title |
| `scenes[].props.accentColor` | enum | no | `brand`, `highlight` |  | `kind=brand-reveal`, `kind=feature`, `kind=remote-update`, `kind=schedule`, `kind=dashboard`, `kind=ai-generate`, `kind=context`, `kind=step`, `kind=connections`, `kind=ui-walkthrough`, `kind=do-dont`, `kind=cta`, `kind=world3d` | Color of the accent words: brand (the brand gradient) or highlight (the brand highlight color, used for boxes and key words). Defaults to highlight when the brand defines one, otherwise brand |
| `scenes[].props.chips` | string[] (maxItems 3) / object[] (minItems 1, maxItems 4) / object[] (maxItems 4) | no |  |  | `kind=brand-reveal`, `kind=context`, `kind=step` |  |
| `scenes[].props.title` | string | no |  |  | `kind=feature`, `kind=remote-update`, `kind=schedule`, `kind=dashboard`, `kind=ai-generate`, `kind=context`, `kind=step`, `kind=connections`, `kind=ui-walkthrough`, `kind=do-dont`, `kind=world3d` |  |
| `scenes[].props.text` | string | no |  |  | `kind=feature`, `kind=suggestion`, `kind=product`, `kind=step` |  |
| `scenes[].props.bullets` | object[] (maxItems 5) | yes |  |  | `kind=feature` |  |
| `scenes[].props.bullets[].text` | string | yes |  |  | `kind=feature` |  |
| `scenes[].props.bullets[].icon` | enum | no | `alert`, `bell`, `box`, `cable`, `calendar`, `chart`, `check`, `clock`, `cloud`, `dollar`, `image`, `lock`, `message`, `monitor-off`, `phone`, `pin`, `play`, `plug`, `router`, `shield`, `signal`, `sparkles`, `sun`, `trending-up`, `tv`, `usb`, `users`, `wifi`, `wifi-off`, `x`, `zap` |  | `kind=feature` |  |
| `scenes[].props.bullets[].tone` | enum | no | `ok`, `no`, `warn` |  | `kind=feature` |  |
| `scenes[].props.bullets[].cue` | string | no |  |  | `kind=feature` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.visual` | object | no |  |  | `kind=feature`, `kind=product`, `kind=step` |  |
| `scenes[].props.visual.kind` | const image / const device / const phone / const tablet / const tv / const icon / const countdown / const timer / const devices / const animation / const object3d | yes | `image`, `device`, `phone`, `tablet`, `tv`, `icon`, `countdown`, `timer`, `devices`, `animation`, `object3d` |  |  |  |
| `scenes[].props.visual.src` | string | yes |  |  | `kind=image` | Project image path like images/photo.jpg, or brand asset like brand:counter-15 |
| `scenes[].props.visual.device` | string | yes |  |  | `kind=device` |  |
| `scenes[].props.visual.states` | object[] (minItems 1, maxItems 4) | no |  |  | `kind=device`, `kind=phone`, `kind=tablet`, `kind=tv` |  |
| `scenes[].props.visual.states[].screen` | object | yes |  |  | `kind=device`, `kind=phone`, `kind=tablet`, `kind=tv` |  |
| `scenes[].props.visual.states[].screen.type` | const promo / const list / const url / const status / const boot / const off / const image | yes | `promo`, `list`, `url`, `status`, `boot`, `off`, `image` |  |  |  |
| `scenes[].props.visual.states[].screen.kicker` | string | no |  |  | `type=promo` |  |
| `scenes[].props.visual.states[].screen.big` | string | yes |  |  | `type=promo` |  |
| `scenes[].props.visual.states[].screen.small` | string | no |  |  | `type=promo` |  |
| `scenes[].props.visual.states[].screen.tone` | enum | no | `sky`, `teal`, `warm`, `zinc` |  | `type=promo` |  |
| `scenes[].props.visual.states[].screen.title` | string | yes |  |  | `type=list`, `type=status` |  |
| `scenes[].props.visual.states[].screen.sub` | string | no |  |  | `type=list` |  |
| `scenes[].props.visual.states[].screen.items` | string[] (minItems 1, maxItems 5) | yes |  |  | `type=list` |  |
| `scenes[].props.visual.states[].screen.select` | integer (min 0) | no |  |  | `type=list` |  |
| `scenes[].props.visual.states[].screen.field` | string | no |  |  | `type=list` |  |
| `scenes[].props.visual.states[].screen.button` | string | no |  |  | `type=list` |  |
| `scenes[].props.visual.states[].screen.url` | string | yes |  |  | `type=url` |  |
| `scenes[].props.visual.states[].screen.toggle` | string | no |  |  | `type=url` |  |
| `scenes[].props.visual.states[].screen.status` | string | yes |  |  | `type=status` |  |
| `scenes[].props.visual.states[].screen.ok` | boolean | no |  |  | `type=status` |  |
| `scenes[].props.visual.states[].screen.text` | string | no |  |  | `type=off` |  |
| `scenes[].props.visual.states[].screen.src` | string | yes |  |  | `type=image` | Project image path like images/photo.jpg, or brand asset like brand:counter-15 |
| `scenes[].props.visual.states[].screen.scroll` | boolean | no |  |  | `type=image` | Scroll the capture from its top to its bottom during the scene; use a full-page capture |
| `scenes[].props.visual.states[].cue` | string | no |  |  | `kind=device`, `kind=phone`, `kind=tablet`, `kind=tv` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.visual.icon` | enum | no | `alert`, `bell`, `box`, `cable`, `calendar`, `chart`, `check`, `clock`, `cloud`, `dollar`, `image`, `lock`, `message`, `monitor-off`, `phone`, `pin`, `play`, `plug`, `router`, `shield`, `signal`, `sparkles`, `sun`, `trending-up`, `tv`, `usb`, `users`, `wifi`, `wifi-off`, `x`, `zap` |  | `kind=icon`, `kind=countdown` |  |
| `scenes[].props.visual.seconds` | integer (min 2, max 30) | yes |  |  | `kind=countdown` |  |
| `scenes[].props.visual.cue` | string | no |  |  | `kind=countdown`, `kind=timer`, `kind=animation`, `kind=object3d` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.visual.labels` | string[] (minItems 2, maxItems 6) / object | no |  |  | `kind=timer`, `kind=animation` | Texts of the screen-wall to store-map animations: group-chat headline is the group name and sticker the counter (×29); campaign-publish kicker is the panel title, headline and detail the promo card, prompt the publish button and sticker the text after the click; screen-monitor headline is the list title, kicker the thumbnail text, sticker the status badge and detail the closing pill; store-map headline is the final badge. Texts of old-screen, hdmi-plug and ai-design: kicker, headline and detail of the promo shown on the screen, offText of the switched-off screen (old-screen), prompt typed to the AI and sticker (ai-design). Omitted texts keep the default ice-cream promo, so set them for any other business |
| `scenes[].props.visual.caption` | string | no |  |  | `kind=timer` |  |
| `scenes[].props.visual.images` | any[] (minItems 3, maxItems 3) | yes |  |  | `kind=devices` | Full-page captures of the same site for [desktop monitor, tablet, phone] |
| `scenes[].props.visual.scroll` | boolean | no |  |  | `kind=devices` | Scroll each capture inside its frame during the scene |
| `scenes[].props.visual.name` | enum | yes | `delivery`, `payment`, `orders`, `secure-cloud`, `domain`, `publish`, `old-screen`, `hdmi-plug`, `ai-design`, `screen-wall`, `group-chat`, `campaign-publish`, `screen-monitor`, `store-map`, `chalk-menu`, `menu-board`, `day-schedule`, `ai-menu-promo` |  | `kind=animation` | Animated illustration: delivery (a van reaching the store pin), payment (a payment landing in the account), orders (cards moving across status columns), secure-cloud (a padlock closing on a cloud), domain (an address typed in a browser bar), publish (a draft switching to published), old-screen (an unused dusty tv or monitor that powers on showing a promo), hdmi-plug (the back of a screen in perspective with the HDMI port marked in red, the player plugs in and the screen turns around switched on), ai-design (a prompt typed to the AI and a screen in perspective where a full promo design paints itself layer by layer), screen-wall (a flat 3x3 wall of store screens, each one showing something different and wrong), group-chat (a flat phone with a group chat where the same question repeats and a red counter climbs), campaign-publish (a flat laptop with the campaign panel: the promo card, the store chips and a cursor that clicks the publish button), screen-monitor (a flat list of stores with what each screen plays and a check per store) , store-map (a city map in perspective whose store pins turn green one by one and a final badge), chalk-menu (a chalkboard menu being erased and rewritten by hand while a queue of customers waits; items are the chalk lines, labels.kicker the clock, labels.headline what gets rewritten), menu-board (a tv with stand showing the menu that changes by itself when the clock reaches each menu start hour; items are the menus with detail "07 a 12 h" and rows), day-schedule (a phone with the day schedule: each menu block fills its hours and the repeat-every-day switch turns on; items are the menus, labels headline/detail/prompt the app title, screen and switch) or ai-menu-promo (a phone where a prompt is typed to the AI, Generar is pressed and the generated menu appears with its AI badge and a scheduled pill; labels kicker, prompt, detail button, sticker badge, headline scheduled pill; items[0] the menu) |
| `scenes[].props.visual.labels.kicker` | string | no |  |  | `kind=animation` |  |
| `scenes[].props.visual.labels.headline` | string | no |  |  | `kind=animation` |  |
| `scenes[].props.visual.labels.detail` | string | no |  |  | `kind=animation` |  |
| `scenes[].props.visual.labels.offText` | string | no |  |  | `kind=animation` |  |
| `scenes[].props.visual.labels.prompt` | string | no |  |  | `kind=animation` |  |
| `scenes[].props.visual.labels.sticker` | string | no |  |  | `kind=animation` |  |
| `scenes[].props.visual.items` | object[] (minItems 1, maxItems 9) | no |  |  | `kind=animation` | Elements of screen-wall (up to 9 tiles), group-chat (messages in order), campaign-publish (store chips), screen-monitor (store rows), chalk-menu (chalk lines), menu-board and day-schedule (menus in order) and ai-menu-promo (the generated menu) |
| `scenes[].props.visual.items[].text` | string | yes |  |  | `kind=animation` |  |
| `scenes[].props.visual.items[].detail` | string | no |  |  | `kind=animation` |  |
| `scenes[].props.visual.items[].tone` | enum | no | `red`, `dark`, `green`, `paper`, `purple`, `blue`, `gold`, `stripes`, `brown` |  | `kind=animation` | screen-wall: look of the screen tile (dark is a switched-off screen, stripes a screen without signal, paper a hand-made sign); menu-board, day-schedule and ai-menu-promo: color of the menu header |
| `scenes[].props.visual.items[].rows` | object[] (minItems 1, maxItems 4) | no |  |  | `kind=animation` | menu-board and ai-menu-promo: lines of that menu (product and price) |
| `scenes[].props.visual.items[].rows[].text` | string | yes |  |  | `kind=animation` |  |
| `scenes[].props.visual.items[].rows[].detail` | string | no |  |  | `kind=animation` |  |
| `scenes[].props.visual.motif` | string | no |  |  | `kind=animation` | ai-design only: image painted on the design instead of the default ice cream (product photo, logo with transparency) |
| `scenes[].props.visual.shape` | enum | yes | `card`, `box`, `phone`, `screen`, `coin` |  | `kind=object3d` | Real 3D object drawn with lights and shadows: card (thick rounded card, the image on its face: a product, a photo, a promo), box (a package with the image on its faces), phone (a smartphone with the image on its screen), screen (a monitor or tv with the image on its screen), coin (a thick disc with the image, usually the logo, on both faces) |
| `scenes[].props.visual.image` | string | no |  |  | `kind=object3d` | Image on the object face or screen; omit it to use the brand logo |
| `scenes[].props.visual.motion` | enum | no | `turntable`, `float`, `reveal` |  | `kind=object3d` | turntable (keeps turning), float (hovers with a soft sway, the default), reveal (turns from its back to its face on the cue) |
| `scenes[].props.campaign` | object | yes |  |  | `kind=remote-update` |  |
| `scenes[].props.campaign.name` | string | yes |  |  | `kind=remote-update` |  |
| `scenes[].props.campaign.meta` | string | no |  |  | `kind=remote-update` |  |
| `scenes[].props.campaign.badge` | string | yes |  |  | `kind=remote-update` |  |
| `scenes[].props.publishCue` | string | no |  |  | `kind=remote-update` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.screens` | object[] (minItems 1, maxItems 3) | yes |  |  | `kind=remote-update` |  |
| `scenes[].props.screens[].label` | string | yes |  |  | `kind=remote-update` |  |
| `scenes[].props.screens[].before` | string | yes |  |  | `kind=remote-update` |  |
| `scenes[].props.screens[].after` | string | yes |  |  | `kind=remote-update` |  |
| `scenes[].props.screens[].kicker` | string | no |  |  | `kind=remote-update` |  |
| `scenes[].props.axis` | object | yes |  |  | `kind=schedule` |  |
| `scenes[].props.axis.from` | integer (min 0, max 23) | yes |  |  | `kind=schedule` |  |
| `scenes[].props.axis.to` | integer (min 1, max 24) | yes |  |  | `kind=schedule` |  |
| `scenes[].props.days` | object | no |  |  | `kind=schedule` |  |
| `scenes[].props.days.on` | string[] (maxItems 7) | yes |  |  | `kind=schedule` |  |
| `scenes[].props.days.highlight` | string[] (maxItems 7) | no |  |  | `kind=schedule` |  |
| `scenes[].props.days.cue` | string | no |  |  | `kind=schedule` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.blocks` | object[] (minItems 1, maxItems 6) | yes |  |  | `kind=schedule` |  |
| `scenes[].props.blocks[].label` | string | yes |  |  | `kind=schedule` |  |
| `scenes[].props.blocks[].start` | number (min 0, max 24) | yes |  |  | `kind=schedule` |  |
| `scenes[].props.blocks[].end` | number (min 0, max 24) | yes |  |  | `kind=schedule` |  |
| `scenes[].props.blocks[].row` | enum | no | `0`, `1` |  | `kind=schedule` |  |
| `scenes[].props.blocks[].tone` | enum | no | `sky`, `teal`, `warm`, `zinc` |  | `kind=schedule` |  |
| `scenes[].props.blocks[].cue` | string | no |  |  | `kind=schedule` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.tags` | object[] (maxItems 3) | no |  |  | `kind=schedule` |  |
| `scenes[].props.tags[].text` | string | yes |  |  | `kind=schedule` |  |
| `scenes[].props.tags[].cue` | string | no |  |  | `kind=schedule` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.rows` | object[] (minItems 1, maxItems 5) | yes |  |  | `kind=dashboard` |  |
| `scenes[].props.rows[].name` | string | yes |  |  | `kind=dashboard` |  |
| `scenes[].props.rows[].place` | string | yes |  |  | `kind=dashboard` |  |
| `scenes[].props.rows[].now` | string | yes |  |  | `kind=dashboard` |  |
| `scenes[].props.stat` | object | yes |  |  | `kind=dashboard` |  |
| `scenes[].props.stat.label` | string | yes |  |  | `kind=dashboard` |  |
| `scenes[].props.stat.value` | integer (min 0) | yes |  |  | `kind=dashboard` |  |
| `scenes[].props.stat.total` | integer | no |  |  | `kind=dashboard` |  |
| `scenes[].props.stat.cue` | string | no |  |  | `kind=dashboard` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.alert` | object | no |  |  | `kind=dashboard` |  |
| `scenes[].props.alert.row` | integer (min 0) | yes |  |  | `kind=dashboard` |  |
| `scenes[].props.alert.title` | string | yes |  |  | `kind=dashboard` |  |
| `scenes[].props.alert.detail` | string | yes |  |  | `kind=dashboard` |  |
| `scenes[].props.alert.cue` | string | no |  |  | `kind=dashboard` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.label` | string | no |  |  | `kind=ai-generate`, `kind=suggestion`, `kind=step` |  |
| `scenes[].props.prompt` | string | yes |  |  | `kind=ai-generate` |  |
| `scenes[].props.result` | object | yes |  |  | `kind=ai-generate` |  |
| `scenes[].props.result.image` | string | yes |  |  | `kind=ai-generate` | Project image path like images/photo.jpg, or brand asset like brand:counter-15 |
| `scenes[].props.result.kicker` | string | no |  |  | `kind=ai-generate` |  |
| `scenes[].props.result.big` | string | yes |  |  | `kind=ai-generate` |  |
| `scenes[].props.result.small` | string | no |  |  | `kind=ai-generate` |  |
| `scenes[].props.result.tone` | enum | no | `sky`, `teal`, `warm`, `zinc` |  | `kind=ai-generate` |  |
| `scenes[].props.badge` | string | no |  |  | `kind=ai-generate` |  |
| `scenes[].props.resultCue` | string | no |  |  | `kind=ai-generate` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.chips[].text` | string | yes |  |  | `kind=context`, `kind=step` |  |
| `scenes[].props.chips[].icon` | enum | no | `alert`, `bell`, `box`, `cable`, `calendar`, `chart`, `check`, `clock`, `cloud`, `dollar`, `image`, `lock`, `message`, `monitor-off`, `phone`, `pin`, `play`, `plug`, `router`, `shield`, `signal`, `sparkles`, `sun`, `trending-up`, `tv`, `usb`, `users`, `wifi`, `wifi-off`, `x`, `zap` |  | `kind=context`, `kind=step` |  |
| `scenes[].props.chips[].tone` | enum | no | `ok`, `no`, `warn` |  | `kind=context`, `kind=step` |  |
| `scenes[].props.chips[].cue` | string | no |  |  | `kind=context`, `kind=step` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.radar` | object | no |  |  | `kind=context` |  |
| `scenes[].props.radar.label` | string | yes |  |  | `kind=context` |  |
| `scenes[].props.radar.pins` | integer (min 0, max 6) | yes |  |  | `kind=context` |  |
| `scenes[].props.radar.cue` | string | no |  |  | `kind=context` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.action` | string | yes |  |  | `kind=suggestion` |  |
| `scenes[].props.done` | string | yes |  |  | `kind=suggestion` |  |
| `scenes[].props.actionCue` | string | no |  |  | `kind=suggestion` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.name` | string | yes |  |  | `kind=product` |  |
| `scenes[].props.specs` | string[] (maxItems 4) | no |  |  | `kind=product` |  |
| `scenes[].props.textCue` | string | no |  |  | `kind=product` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.images` | string[] (minItems 2, maxItems 4) | yes |  |  | `kind=gallery` |  |
| `scenes[].props.caption` | string | no |  |  | `kind=gallery` |  |
| `scenes[].props.n` | integer | no |  |  | `kind=step` |  |
| `scenes[].props.device` | string | yes |  |  | `kind=connections` | Device id from the brand manifest |
| `scenes[].props.links` | object[] (minItems 1, maxItems 3) | yes |  |  | `kind=connections` |  |
| `scenes[].props.links[].to` | enum | yes | `tv`, `router`, `power`, `phone` |  | `kind=connections` |  |
| `scenes[].props.links[].label` | string | yes |  |  | `kind=connections` |  |
| `scenes[].props.links[].cue` | string | no |  |  | `kind=connections` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.tv` | object[] (minItems 1, maxItems 4) | no |  |  | `kind=connections` |  |
| `scenes[].props.tv[].screen` | object | yes |  |  | `kind=connections` |  |
| `scenes[].props.tv[].screen.type` | const promo / const list / const url / const status / const boot / const off / const image | yes | `promo`, `list`, `url`, `status`, `boot`, `off`, `image` |  |  |  |
| `scenes[].props.tv[].screen.kicker` | string | no |  |  | `type=promo` |  |
| `scenes[].props.tv[].screen.big` | string | yes |  |  | `type=promo` |  |
| `scenes[].props.tv[].screen.small` | string | no |  |  | `type=promo` |  |
| `scenes[].props.tv[].screen.tone` | enum | no | `sky`, `teal`, `warm`, `zinc` |  | `type=promo` |  |
| `scenes[].props.tv[].screen.title` | string | yes |  |  | `type=list`, `type=status` |  |
| `scenes[].props.tv[].screen.sub` | string | no |  |  | `type=list` |  |
| `scenes[].props.tv[].screen.items` | string[] (minItems 1, maxItems 5) | yes |  |  | `type=list` |  |
| `scenes[].props.tv[].screen.select` | integer (min 0) | no |  |  | `type=list` |  |
| `scenes[].props.tv[].screen.field` | string | no |  |  | `type=list` |  |
| `scenes[].props.tv[].screen.button` | string | no |  |  | `type=list` |  |
| `scenes[].props.tv[].screen.url` | string | yes |  |  | `type=url` |  |
| `scenes[].props.tv[].screen.toggle` | string | no |  |  | `type=url` |  |
| `scenes[].props.tv[].screen.status` | string | yes |  |  | `type=status` |  |
| `scenes[].props.tv[].screen.ok` | boolean | no |  |  | `type=status` |  |
| `scenes[].props.tv[].screen.text` | string | no |  |  | `type=off` |  |
| `scenes[].props.tv[].screen.src` | string | yes |  |  | `type=image` | Project image path like images/photo.jpg, or brand asset like brand:counter-15 |
| `scenes[].props.tv[].screen.scroll` | boolean | no |  |  | `type=image` | Scroll the capture from its top to its bottom during the scene; use a full-page capture |
| `scenes[].props.tv[].cue` | string | no |  |  | `kind=connections` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.note` | string | no |  |  | `kind=ui-walkthrough` | Small line under the title, for a condition or a clarification; only with title |
| `scenes[].props.image` | string | yes |  |  | `kind=ui-walkthrough` | Capture of the interface: project image path or brand asset. All step coordinates are fractions of this image |
| `scenes[].props.frame` | enum | no | `browser`, `phone`, `none` |  | `kind=ui-walkthrough` | Frame around the capture; default browser |
| `scenes[].props.url` | string | no |  |  | `kind=ui-walkthrough`, `kind=cta` | Address shown in the browser bar; only with frame browser |
| `scenes[].props.boxes` | object[] (maxItems 40) | no |  |  | `kind=ui-walkthrough` | Measured boxes of the capture, copied from the brief image; steps point at them by name with box |
| `scenes[].props.boxes[].name` | string | yes |  |  | `kind=ui-walkthrough` | Name of the region as the dev gave it, e.g. "Tarjeta Plan Propio" |
| `scenes[].props.boxes[].x` | number (min 0, max 1) | yes |  |  | `kind=ui-walkthrough` | Left edge as a fraction of the image width |
| `scenes[].props.boxes[].y` | number (min 0, max 1) | yes |  |  | `kind=ui-walkthrough` | Top edge as a fraction of the image height |
| `scenes[].props.boxes[].w` | number (max 1) | yes |  |  | `kind=ui-walkthrough` | Width as a fraction of the image width |
| `scenes[].props.boxes[].h` | number (max 1) | yes |  |  | `kind=ui-walkthrough` | Height as a fraction of the image height |
| `scenes[].props.boxes[].source` | enum | no | `given`, `measured` | `given` | `kind=ui-walkthrough` | given: the dev provided it; measured: the producer measured it on the capture |
| `scenes[].props.boxes[].measuredBy` | string | no |  |  | `kind=ui-walkthrough` | Who measured the box, only when source is measured |
| `scenes[].props.boxes[].measuredAt` | string | no |  |  | `kind=ui-walkthrough` | ISO instant of the measurement, only when source is measured |
| `scenes[].props.autoZoom` | boolean | no |  |  | `kind=ui-walkthrough` | The studio camera follows the steps (zooms into each one and pans between them) when the scene has no zoom step; set false to keep the full capture in view |
| `scenes[].props.swaps` | object[] (maxItems 3) | no |  |  | `kind=ui-walkthrough` | Other captures of the same size that replace the first one, each on its spoken word |
| `scenes[].props.swaps[].image` | string | yes |  |  | `kind=ui-walkthrough` | Project image path like images/photo.jpg, or brand asset like brand:counter-15 |
| `scenes[].props.swaps[].cue` | string | yes |  |  | `kind=ui-walkthrough` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.steps` | object[] (maxItems 8) | yes |  |  | `kind=ui-walkthrough` | What the pointer does over the capture, in order; only a scene with swaps may leave it empty |
| `scenes[].props.steps[].action` | enum | yes | `move`, `click`, `type`, `highlight`, `callout`, `zoom` |  | `kind=ui-walkthrough` | move: cursor travels to x,y. click: cursor clicks at x,y. type: text is typed inside the field box. highlight: outlines the box. callout: speech bubble with text anchored at x,y. zoom: magnifies the region and returns |
| `scenes[].props.steps[].box` | string | no |  |  | `kind=ui-walkthrough` | Name of a measured box of the capture (see boxes). Use it instead of x,y,w,h whenever the brief gives the box: move, click and callout go to its center, type, highlight and zoom cover it |
| `scenes[].props.steps[].x` | number (min 0, max 1) | no |  |  | `kind=ui-walkthrough` | Horizontal position over the capture, 0 = left edge, 1 = right edge. For boxes (type, highlight, zoom) it is the left edge of the box. Omit when box is set |
| `scenes[].props.steps[].y` | number (min 0, max 1) | no |  |  | `kind=ui-walkthrough` | Vertical position over the capture, 0 = top edge, 1 = bottom edge. For boxes it is the top edge of the box. Omit when box is set |
| `scenes[].props.steps[].w` | number (max 1) | no |  |  | `kind=ui-walkthrough` | Box width as a fraction of the capture width (type, highlight, zoom) |
| `scenes[].props.steps[].h` | number (max 1) | no |  |  | `kind=ui-walkthrough` | Box height as a fraction of the capture height (type, highlight, zoom) |
| `scenes[].props.steps[].text` | string | no |  |  | `kind=ui-walkthrough` | Required for type (the text typed) and callout (the bubble text) |
| `scenes[].props.steps[].cue` | string | no |  |  | `kind=ui-walkthrough` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.steps[].at` | number (min 0) | no |  |  | `kind=ui-walkthrough` | Seconds from the scene start when the step happens; used only when there is no cue |
| `scenes[].props.bad` | object | yes |  |  | `kind=do-dont` |  |
| `scenes[].props.bad.title` | string | yes |  |  | `kind=do-dont` |  |
| `scenes[].props.bad.items` | string[] (minItems 1, maxItems 3) | yes |  |  | `kind=do-dont` |  |
| `scenes[].props.bad.cue` | string | no |  |  | `kind=do-dont` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.good` | object | yes |  |  | `kind=do-dont` |  |
| `scenes[].props.good.title` | string | yes |  |  | `kind=do-dont` |  |
| `scenes[].props.good.items` | string[] (minItems 1, maxItems 3) | yes |  |  | `kind=do-dont` |  |
| `scenes[].props.good.cue` | string | no |  |  | `kind=do-dont` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.button` | string | yes |  |  | `kind=cta` |  |
| `scenes[].props.buttonCue` | string | no |  |  | `kind=cta` | Prefix of a word spoken in this scene voice line; the element appears when the voice says it |
| `scenes[].props.set` | enum | yes | `cafe`, `store`, `office`, `studio`, `butcher`, `window`, `checkout`, `branch`, `dev-desk`, `dev-team`, `optica`, `optica-taller`, `optica-gabinete`, `webs-calle`, `webs-mostrador`, `webs-taller`, `webs-escenario` |  | `kind=world3d` | Where the scene happens: cafe (counter, pendant lamps, wooden floor), store (shelves and a checkout), office (desks and a glass wall), studio (a clean podium with soft light, for a hero object), butcher (white tiles, a red band and a meat display case), window (the shop window to the street with a tv on a stand), checkout (the cash desk with a register), branch (another branch with a big sign on the wall), dev-desk (a developer desk at night: a monitor on its stand, the laptop beside it, a warm desk lamp, a keyboard, a mug and the city through the window; its tv is the monitor on the desk), dev-team (a team room at night with a big dashboard screen-wall on the back wall, a desk for the laptop and side monitors with code), optica (an optical shop: oak counter, lit wall displays full of frames, a try-on mirror and a teal stool), optica-taller (the optical lab bench: lensometer, lens edger, a bench lamp and shelves of work envelopes), optica-gabinete (the eye exam room in dark petrol: phoropter, exam chair and a lit acuity chart), webs-calle (a shop street at night with the roller shutters down and one shop window glowing violet; its counter is the window sill), webs-mostrador (a shop counter at night with kraft boxes and violet tape, shelves of packages and a window to the street), webs-taller (a desk at night where translucent violet web page blocks float on the wall), webs-escenario (a giant glowing phone lying on a round pedestal like a stage, its screen an online store, with a tiny lit shop in the distance) |
| `scenes[].props.shot` | enum | yes | `dolly-in`, `orbit`, `over-shoulder`, `hero-object`, `crane-down`, `hand-off`, `plug-in` |  | `kind=world3d` | Camera move of the scene: dolly-in (slow push toward the main object), orbit (slow turn around it), over-shoulder (behind the people, looking at the object), hero-object (the object floats in front of the camera and turns to face it), crane-down (comes down from above to the object), hand-off (starts on the phone, tablet or laptop held up to the camera and, when the AI or the owner publishes, travels to the second object, a tv or screen-wall that receives the promo; an `agent` screen publishes when it finishes and a `diff` when its button is pressed), plug-in (starts behind the tv on the HDMI port while the Easy Pro is plugged in and turns to the front as the tv lights up) |
| `scenes[].props.objects` | object[] (minItems 1, maxItems 3) | no |  |  | `kind=world3d` | The first object is the main one the camera looks at; omit it only when the scene has stations |
| `scenes[].props.objects[].kind` | enum | yes | `tv`, `phone`, `laptop`, `tablet`, `chalkboard`, `screen-wall`, `poster`, `map`, `receta`, `sobres`, `estuche`, `armazones`, `computadora`, `burbujas`, `carrito`, `pedido`, `paquetes`, `pago`, `chat-pago`, `checkout`, `editor-web`, `sitio`, `vitrina`, `dispositivos` |  | `kind=world3d` | tv (wall-mounted screen), phone, laptop and tablet (on the counter or in the hand of the camera), chalkboard (a hand-written board, the pain before), screen-wall (a wall of 3 x 2 screens that change together), poster (printed price cards stuck one over the other on the wall, the pain of reprinting; with notes, a shop window covered with different old paper signs), map (a raised map of Argentina on the wall with branch pins that turn green one by one and a counter); optical shop props that lie on the counter and the camera looks down at: receta (a real eye prescription with letterhead, OD/OI grid, signature and stamp), sobres (work order envelopes piling up), estuche (an open glasses case with the glasses and a «Listo para retirar» tag with the client name), armazones (a velvet tray of frames), computadora (a desktop computer on the counter, its monitor showing the screen, usually pos: the shop cash register); online shop props for the IA Gestión Webs world that lie on the counter: burbujas (chat bubbles with question marks piling up, the pain of selling by chat), carrito (a shopping cart that fills with products), pedido (an amber order card that arrives with a ringing bell), paquetes (kraft boxes with violet tape that pile up and get an amber check when ready), pago (an online checkout standing on the counter where the client pays by card, QR or transfer and an amber check says Pago aprobado), chat-pago (a WhatsApp chat in 3D bubbles: the client asks, the shop sends the order with a pay link, the client answers Pagado), checkout (the three steps of an online purchase, Carrito, Pago and Envío, lighting up in a row), editor-web (the web editor of the platform: a block is dragged from the palette into the page and the Publicar button turns into Publicada); real websites made by the brand, from full-page captures uploaded as project images: sitio (one big phone that scrolls the website with a finger, with the client name), vitrina (2 to 4 phones in a row, each with a website, that come forward one by one and scroll), dispositivos (the same website on a laptop, a tablet and a phone that scroll together: it fits every screen) |
| `scenes[].props.objects[].screen` | object | no |  |  | `kind=world3d` | What its screen shows; a chalkboard only takes chalk |
| `scenes[].props.objects[].screen.kind` | const captura / const pos / const menu / const schedule / const promo / const ai-promo / const list / const chalk / const chat / const publish / const off / const prices / const price-edit / const before-after / const stale / const ficha / const code / const terminal / const agent / const diff / const pipeline | yes | `captura`, `pos`, `menu`, `schedule`, `promo`, `ai-promo`, `list`, `chalk`, `chat`, `publish`, `off`, `prices`, `price-edit`, `before-after`, `stale`, `ficha`, `code`, `terminal`, `agent`, `diff`, `pipeline` |  |  |  |
| `scenes[].props.objects[].screen.shots` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=captura` | Captures shown one after another with a soft fade, each for an equal part of the scene; use it on a laptop, tablet, tv or computadora to show the real system explaining a step |
| `scenes[].props.objects[].screen.shots[].image` | string | yes |  |  | `kind=captura` | A real capture of the system panel or of a website made by the brand, uploaded as a project image (images/<file>.png); shown as it is, never redrawn |
| `scenes[].props.objects[].screen.shots[].focus` | object | no |  |  | `kind=captura` | Zone of the capture, as 0 to 1 fractions of its width and height, that the screen slowly zooms into so the viewer reads it, for example the assistant answer or the order card |
| `scenes[].props.objects[].screen.shots[].focus.x` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].screen.shots[].focus.y` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].screen.shots[].focus.w` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].screen.shots[].focus.h` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].screen.shots[].tap` | object | no |  |  | `kind=captura` | Point of the capture, as 0 to 1 fractions, where a pointer arrives and clicks with an accent ring, for example the Enviar por WhatsApp button |
| `scenes[].props.objects[].screen.shots[].tap.x` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].screen.shots[].tap.y` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].screen.shots[].label` | string (maxLength 28) | no |  |  | `kind=captura` | Short accent chip at the bottom of the screen that names what it shows, for example Pedido por WhatsApp |
| `scenes[].props.objects[].screen.title` | string / string (maxLength 48) | no |  |  | `kind=pos`, `kind=schedule`, `kind=list`, `kind=chalk`, `kind=chat`, `kind=prices`, `kind=price-edit`, `kind=before-after`, `kind=ficha`, `kind=terminal`, `kind=agent`, `kind=diff`, `kind=pipeline` | Top bar of the cash register, for example Caja · Óptica Mirada |
| `scenes[].props.objects[].screen.shift` | string | no |  |  | `kind=pos` | Right of the top bar, for example Turno tarde |
| `scenes[].props.objects[].screen.client` | string | no |  |  | `kind=pos` | Client of the sale, on the ticket header |
| `scenes[].props.objects[].screen.items` | object[] (minItems 1, maxItems 5) / object[] (minItems 1, maxItems 6) | yes |  |  | `kind=pos`, `kind=list` | Products added to the sale one by one |
| `scenes[].props.objects[].screen.items[].name` | string | yes |  |  | `kind=pos` | Product tile that is tapped and added to the ticket, for example Armazón carey |
| `scenes[].props.objects[].screen.items[].detail` | string | no |  |  | `kind=pos` | Second line on the ticket, for example Con lentes graduados |
| `scenes[].props.objects[].screen.items[].price` | string | no |  |  | `kind=pos` | Amount on its ticket line; omit it when the brand shows no prices and the line reads x1 |
| `scenes[].props.objects[].screen.catalog` | string[] (maxItems 6) | no |  |  | `kind=pos` | Other product tiles on the grid; defaults to optical products |
| `scenes[].props.objects[].screen.payment` | enum | no | `Efectivo`, `Tarjeta`, `Transferencia` |  | `kind=pos` | Payment method chosen before charging |
| `scenes[].props.objects[].screen.total` | string / integer (min 2, max 500) | no |  |  | `kind=pos`, `kind=list` | Total line above the button; omit it when the brand shows no prices |
| `scenes[].props.objects[].screen.button` | string | no |  |  | `kind=pos`, `kind=publish`, `kind=price-edit`, `kind=ficha`, `kind=diff` | Charge button, defaults to Cobrar |
| `scenes[].props.objects[].screen.done` | string | no |  |  | `kind=pos`, `kind=publish`, `kind=price-edit`, `kind=ficha`, `kind=terminal`, `kind=agent`, `kind=diff`, `kind=pipeline` | Green confirmation after the press, defaults to Venta registrada |
| `scenes[].props.objects[].screen.pages` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=menu` | Pages shown in order; each next page slides in when the clock reaches its start hour |
| `scenes[].props.objects[].screen.pages[].name` | string | yes |  |  | `kind=menu` | Header of the page, for example Desayuno |
| `scenes[].props.objects[].screen.pages[].hours` | string | no |  |  | `kind=menu` | Hours shown on the header, written like "07 a 12 h"; the first two numbers drive the clock |
| `scenes[].props.objects[].screen.pages[].tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=menu` |  |
| `scenes[].props.objects[].screen.pages[].feature` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=menu` | Big illustration of the featured dish beside the list; defaults to the first line |
| `scenes[].props.objects[].screen.pages[].rows` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=menu` | Product and price lines |
| `scenes[].props.objects[].screen.pages[].rows[].text` | string | yes |  |  | `kind=menu` |  |
| `scenes[].props.objects[].screen.pages[].rows[].detail` | string | no |  |  | `kind=menu` |  |
| `scenes[].props.objects[].screen.pages[].rows[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=menu` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].screen.clock` | boolean | no |  |  | `kind=menu` | Show the clock chip that ticks to the start hour of each page. Default true when there are several pages |
| `scenes[].props.objects[].screen.subtitle` | string | no |  |  | `kind=schedule`, `kind=chat`, `kind=ficha` | Line under the name, for example 30 participantes |
| `scenes[].props.objects[].screen.blocks` | object[] (minItems 1, maxItems 5) | yes |  |  | `kind=schedule` |  |
| `scenes[].props.objects[].screen.blocks[].name` | string | yes |  |  | `kind=schedule` |  |
| `scenes[].props.objects[].screen.blocks[].hours` | string | yes |  |  | `kind=schedule` | Written like "07 a 12 h" |
| `scenes[].props.objects[].screen.blocks[].tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=schedule` |  |
| `scenes[].props.objects[].screen.toggle` | string | no |  |  | `kind=schedule` | Label of the switch that turns on at the end, for example Repetir todos los días |
| `scenes[].props.objects[].screen.headline` | string | yes |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish` | Headline of the promo the AI creates |
| `scenes[].props.objects[].screen.detail` | string | no |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish` |  |
| `scenes[].props.objects[].screen.badge` | string | no |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish`, `kind=prices` | Seal on the corner, one or two short words, for example 2x1 or Promo IA |
| `scenes[].props.objects[].screen.tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=promo`, `kind=ai-promo`, `kind=publish` |  |
| `scenes[].props.objects[].screen.icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=promo`, `kind=ai-promo`, `kind=publish` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].screen.prompt` | string / string (maxLength 90) | yes |  |  | `kind=ai-promo`, `kind=agent` | What the owner types to the AI assistant, short and natural, for example "Armame una promo para la merienda" |
| `scenes[].props.objects[].screen.items[].text` | string | yes |  |  | `kind=list` |  |
| `scenes[].props.objects[].screen.items[].status` | enum | no | `ok`, `off`, `pending` |  | `kind=list` |  |
| `scenes[].props.objects[].screen.footer` | string | no |  |  | `kind=list` | Blue band that rises at the bottom once every row is green, for example Cada franquiciado ve solo su local |
| `scenes[].props.objects[].screen.rows` | object[] (minItems 1, maxItems 5) / object[] (minItems 2, maxItems 6) / object[] (minItems 1, maxItems 2) | yes |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after`, `kind=ficha` | Lines of the digital board |
| `scenes[].props.objects[].screen.rows[].text` | string | yes |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after` |  |
| `scenes[].props.objects[].screen.rows[].detail` | string | no |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after` | Price as written, for example $12.900 |
| `scenes[].props.objects[].screen.rows[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=chalk` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].screen.rewrite` | string | no |  |  | `kind=chalk` | What is chalked again on the clean board after the eraser, one or two characters, for example ¿? |
| `scenes[].props.objects[].screen.erase` | boolean | no |  |  | `kind=chalk` | An eraser sweeps the board and the lines fade, like rewriting it by hand in a hurry |
| `scenes[].props.objects[].screen.messages` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=chat` | Messages that pile up faster and faster |
| `scenes[].props.objects[].screen.messages[].name` | string | yes |  |  | `kind=chat` |  |
| `scenes[].props.objects[].screen.messages[].text` | string | yes |  |  | `kind=chat` |  |
| `scenes[].props.objects[].screen.unread` | string | no |  |  | `kind=chat` | Unread counter that climbs on the corner, for example ×29 |
| `scenes[].props.objects[].screen.large` | boolean | no |  |  | `kind=chat` | Bigger bubbles for a short conversation the viewer has to read, for example the message to one client |
| `scenes[].props.objects[].screen.change` | object | no |  |  | `kind=prices`, `kind=price-edit` | A line whose price is replaced with a sparkle when a phone of the scene publishes (or halfway through the scene) |
| `scenes[].props.objects[].screen.change.row` | integer (min 0, max 5) | yes |  |  | `kind=prices`, `kind=price-edit` | Index of the line whose price changes |
| `scenes[].props.objects[].screen.change.to` | string | yes |  |  | `kind=prices`, `kind=price-edit` | New price, for example $13.500 |
| `scenes[].props.objects[].screen.before` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=before-after` | Chalk lines of the old board |
| `scenes[].props.objects[].screen.before[].text` | string | yes |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].screen.before[].detail` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].screen.before[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=before-after` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].screen.beforeLabel` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].screen.afterLabel` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].screen.text` | string | no |  |  | `kind=stale` | Faded words on an outdated screen, for example Contenido viejo |
| `scenes[].props.objects[].screen.heading` | string | no |  |  | `kind=ficha` | App section on top, for example Fichas or Órdenes de servicio; Fichas when omitted |
| `scenes[].props.objects[].screen.grid` | string | no |  |  | `kind=ficha` | Word over the eye column of the grid, for example Lejos or Cerca; Lejos when omitted |
| `scenes[].props.objects[].screen.rows[].eye` | string | yes |  |  | `kind=ficha` | Eye of the row, for example OD or OI |
| `scenes[].props.objects[].screen.rows[].sph` | string | yes |  |  | `kind=ficha` | Sphere as written, for example -1,25 |
| `scenes[].props.objects[].screen.rows[].cyl` | string | yes |  |  | `kind=ficha` | Cylinder as written, for example -0,50 |
| `scenes[].props.objects[].screen.rows[].axis` | string | yes |  |  | `kind=ficha` | Axis as written, for example 90° |
| `scenes[].props.objects[].screen.add` | string | no |  |  | `kind=ficha` | Near addition shown as a pill under the grid, for example +2,00 |
| `scenes[].props.objects[].screen.fields` | object[] (minItems 1, maxItems 3) | no |  |  | `kind=ficha` | Cards that appear after the grid, for example Armazón, Cristal, Historial |
| `scenes[].props.objects[].screen.fields[].label` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].screen.fields[].value` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].screen.status` | object | no |  |  | `kind=ficha` | Status pill that changes near the end, for example En taller to Listo para retirar |
| `scenes[].props.objects[].screen.status.from` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].screen.status.to` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].screen.filled` | boolean | no |  |  | `kind=ficha` | The ficha is already complete when the scene starts: only the status and the button play |
| `scenes[].props.objects[].screen.file` | string | no |  |  | `kind=code`, `kind=diff` | File name on the editor tab, for example auth.ts |
| `scenes[].props.objects[].screen.language` | string | no |  |  | `kind=code` | Language on the status bar, for example TypeScript or Python; python, sh and yaml color # comments |
| `scenes[].props.objects[].screen.lines` | string (maxLength 64)[] (minItems 1, maxItems 14) / object[] (minItems 2, maxItems 10) | yes |  |  | `kind=code`, `kind=diff` | Source lines, indented with spaces; keep them under 40 characters so they read on a phone |
| `scenes[].props.objects[].screen.highlight` | integer (min 0, max 13) | no |  |  | `kind=code` | Index of the line that lights up with an accent band once the code is written |
| `scenes[].props.objects[].screen.typing` | boolean | no |  |  | `kind=code` | The lines are typed character by character (default true); false shows the file already written |
| `scenes[].props.objects[].screen.commands` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=terminal` | Commands typed one after another, each followed by its output; the terminal scrolls smoothly |
| `scenes[].props.objects[].screen.commands[].run` | string (maxLength 48) | yes |  |  | `kind=terminal` | Command typed after the prompt, for example pnpm test |
| `scenes[].props.objects[].screen.commands[].output` | string (maxLength 48)[] (maxItems 6) | no |  |  | `kind=terminal` | Lines printed after the command; lines with ✓, pass or listo turn green, ✗, fail or error red, warn amber |
| `scenes[].props.objects[].screen.name` | string | no |  |  | `kind=agent` | Name of the agent on the header, for example Claude or Agente |
| `scenes[].props.objects[].screen.steps` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=agent` | Steps the agent runs in order: each spins, then gets a green check |
| `scenes[].props.objects[].screen.steps[].text` | string (maxLength 40) | yes |  |  | `kind=agent` | What the agent does, for example Lee 4 archivos or Corre los tests |
| `scenes[].props.objects[].screen.steps[].detail` | string (maxLength 16) | no |  |  | `kind=agent` | Result shown in green when the step ends, for example 12/12 or #128 |
| `scenes[].props.objects[].screen.steps[].tool` | enum | no | `read`, `edit`, `test`, `run`, `search`, `pr`, `deploy` |  | `kind=agent` | Tag of the step (leer, editar, tests, terminal, buscar, git, deploy); inferred from the text when omitted |
| `scenes[].props.objects[].screen.number` | string | no |  |  | `kind=diff` | Number of the pull request, for example #128 |
| `scenes[].props.objects[].screen.branch` | string | no |  |  | `kind=diff` | Branch merged into main, for example feat/login-google |
| `scenes[].props.objects[].screen.repo` | string | no |  |  | `kind=diff` | Window title, for example mi-app · Pull request |
| `scenes[].props.objects[].screen.lines[].text` | string (maxLength 64) | yes |  |  | `kind=diff` |  |
| `scenes[].props.objects[].screen.lines[].change` | enum | no | `add`, `remove` |  | `kind=diff` | add (green, +) or remove (red, −); omit for an unchanged line |
| `scenes[].props.objects[].screen.checks` | string | no |  |  | `kind=diff` | Green line before the button; Todos los checks pasaron when omitted |
| `scenes[].props.objects[].screen.stages` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=pipeline` | Stages that go from queued to running (amber) to passed (green) one after another |
| `scenes[].props.objects[].screen.stages[].name` | string (maxLength 18) | yes |  |  | `kind=pipeline` | Stage name, for example Tests |
| `scenes[].props.objects[].screen.stages[].detail` | string (maxLength 16) | no |  |  | `kind=pipeline` | Small line under the name, for example 42 s |
| `scenes[].props.objects[].screen.fail` | integer (min 0, max 5) | no |  |  | `kind=pipeline` | Index of the stage that fails in red and stops the rest: the pain before the fix |
| `scenes[].props.objects[].power` | enum | no | `off`, `turn-on` |  | `kind=world3d` | off (a dusty switched-off screen that never turns on) or turn-on (starts switched off and lights up halfway through the scene). Omit it and the screen is on |
| `scenes[].props.objects[].cells` | object[] (minItems 2, maxItems 20) | no |  |  | `kind=world3d` | Only on a screen-wall: what each of its screens shows on its own (a promo each, or off), so they look different; up to 6 builds a 3 x 2 wall, more builds a large 4 x 5 wall of twenty smaller screens; when a phone or laptop of the scene publishes, every screen switches to the wall's `screen` |
| `scenes[].props.objects[].cells[].kind` | const captura / const pos / const menu / const schedule / const promo / const ai-promo / const list / const chalk / const chat / const publish / const off / const prices / const price-edit / const before-after / const stale / const ficha / const code / const terminal / const agent / const diff / const pipeline | yes | `captura`, `pos`, `menu`, `schedule`, `promo`, `ai-promo`, `list`, `chalk`, `chat`, `publish`, `off`, `prices`, `price-edit`, `before-after`, `stale`, `ficha`, `code`, `terminal`, `agent`, `diff`, `pipeline` |  |  |  |
| `scenes[].props.objects[].cells[].shots` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=captura` | Captures shown one after another with a soft fade, each for an equal part of the scene; use it on a laptop, tablet, tv or computadora to show the real system explaining a step |
| `scenes[].props.objects[].cells[].shots[].image` | string | yes |  |  | `kind=captura` | A real capture of the system panel or of a website made by the brand, uploaded as a project image (images/<file>.png); shown as it is, never redrawn |
| `scenes[].props.objects[].cells[].shots[].focus` | object | no |  |  | `kind=captura` | Zone of the capture, as 0 to 1 fractions of its width and height, that the screen slowly zooms into so the viewer reads it, for example the assistant answer or the order card |
| `scenes[].props.objects[].cells[].shots[].focus.x` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].cells[].shots[].focus.y` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].cells[].shots[].focus.w` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].cells[].shots[].focus.h` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].cells[].shots[].tap` | object | no |  |  | `kind=captura` | Point of the capture, as 0 to 1 fractions, where a pointer arrives and clicks with an accent ring, for example the Enviar por WhatsApp button |
| `scenes[].props.objects[].cells[].shots[].tap.x` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].cells[].shots[].tap.y` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].cells[].shots[].label` | string (maxLength 28) | no |  |  | `kind=captura` | Short accent chip at the bottom of the screen that names what it shows, for example Pedido por WhatsApp |
| `scenes[].props.objects[].cells[].title` | string / string (maxLength 48) | no |  |  | `kind=pos`, `kind=schedule`, `kind=list`, `kind=chalk`, `kind=chat`, `kind=prices`, `kind=price-edit`, `kind=before-after`, `kind=ficha`, `kind=terminal`, `kind=agent`, `kind=diff`, `kind=pipeline` | Top bar of the cash register, for example Caja · Óptica Mirada |
| `scenes[].props.objects[].cells[].shift` | string | no |  |  | `kind=pos` | Right of the top bar, for example Turno tarde |
| `scenes[].props.objects[].cells[].client` | string | no |  |  | `kind=pos` | Client of the sale, on the ticket header |
| `scenes[].props.objects[].cells[].items` | object[] (minItems 1, maxItems 5) / object[] (minItems 1, maxItems 6) | yes |  |  | `kind=pos`, `kind=list` | Products added to the sale one by one |
| `scenes[].props.objects[].cells[].items[].name` | string | yes |  |  | `kind=pos` | Product tile that is tapped and added to the ticket, for example Armazón carey |
| `scenes[].props.objects[].cells[].items[].detail` | string | no |  |  | `kind=pos` | Second line on the ticket, for example Con lentes graduados |
| `scenes[].props.objects[].cells[].items[].price` | string | no |  |  | `kind=pos` | Amount on its ticket line; omit it when the brand shows no prices and the line reads x1 |
| `scenes[].props.objects[].cells[].catalog` | string[] (maxItems 6) | no |  |  | `kind=pos` | Other product tiles on the grid; defaults to optical products |
| `scenes[].props.objects[].cells[].payment` | enum | no | `Efectivo`, `Tarjeta`, `Transferencia` |  | `kind=pos` | Payment method chosen before charging |
| `scenes[].props.objects[].cells[].total` | string / integer (min 2, max 500) | no |  |  | `kind=pos`, `kind=list` | Total line above the button; omit it when the brand shows no prices |
| `scenes[].props.objects[].cells[].button` | string | no |  |  | `kind=pos`, `kind=publish`, `kind=price-edit`, `kind=ficha`, `kind=diff` | Charge button, defaults to Cobrar |
| `scenes[].props.objects[].cells[].done` | string | no |  |  | `kind=pos`, `kind=publish`, `kind=price-edit`, `kind=ficha`, `kind=terminal`, `kind=agent`, `kind=diff`, `kind=pipeline` | Green confirmation after the press, defaults to Venta registrada |
| `scenes[].props.objects[].cells[].pages` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=menu` | Pages shown in order; each next page slides in when the clock reaches its start hour |
| `scenes[].props.objects[].cells[].pages[].name` | string | yes |  |  | `kind=menu` | Header of the page, for example Desayuno |
| `scenes[].props.objects[].cells[].pages[].hours` | string | no |  |  | `kind=menu` | Hours shown on the header, written like "07 a 12 h"; the first two numbers drive the clock |
| `scenes[].props.objects[].cells[].pages[].tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=menu` |  |
| `scenes[].props.objects[].cells[].pages[].feature` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=menu` | Big illustration of the featured dish beside the list; defaults to the first line |
| `scenes[].props.objects[].cells[].pages[].rows` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=menu` | Product and price lines |
| `scenes[].props.objects[].cells[].pages[].rows[].text` | string | yes |  |  | `kind=menu` |  |
| `scenes[].props.objects[].cells[].pages[].rows[].detail` | string | no |  |  | `kind=menu` |  |
| `scenes[].props.objects[].cells[].pages[].rows[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=menu` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].cells[].clock` | boolean | no |  |  | `kind=menu` | Show the clock chip that ticks to the start hour of each page. Default true when there are several pages |
| `scenes[].props.objects[].cells[].subtitle` | string | no |  |  | `kind=schedule`, `kind=chat`, `kind=ficha` | Line under the name, for example 30 participantes |
| `scenes[].props.objects[].cells[].blocks` | object[] (minItems 1, maxItems 5) | yes |  |  | `kind=schedule` |  |
| `scenes[].props.objects[].cells[].blocks[].name` | string | yes |  |  | `kind=schedule` |  |
| `scenes[].props.objects[].cells[].blocks[].hours` | string | yes |  |  | `kind=schedule` | Written like "07 a 12 h" |
| `scenes[].props.objects[].cells[].blocks[].tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=schedule` |  |
| `scenes[].props.objects[].cells[].toggle` | string | no |  |  | `kind=schedule` | Label of the switch that turns on at the end, for example Repetir todos los días |
| `scenes[].props.objects[].cells[].headline` | string | yes |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish` | Headline of the promo the AI creates |
| `scenes[].props.objects[].cells[].detail` | string | no |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish` |  |
| `scenes[].props.objects[].cells[].badge` | string | no |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish`, `kind=prices` | Seal on the corner, one or two short words, for example 2x1 or Promo IA |
| `scenes[].props.objects[].cells[].tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=promo`, `kind=ai-promo`, `kind=publish` |  |
| `scenes[].props.objects[].cells[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=promo`, `kind=ai-promo`, `kind=publish` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].cells[].prompt` | string / string (maxLength 90) | yes |  |  | `kind=ai-promo`, `kind=agent` | What the owner types to the AI assistant, short and natural, for example "Armame una promo para la merienda" |
| `scenes[].props.objects[].cells[].items[].text` | string | yes |  |  | `kind=list` |  |
| `scenes[].props.objects[].cells[].items[].status` | enum | no | `ok`, `off`, `pending` |  | `kind=list` |  |
| `scenes[].props.objects[].cells[].footer` | string | no |  |  | `kind=list` | Blue band that rises at the bottom once every row is green, for example Cada franquiciado ve solo su local |
| `scenes[].props.objects[].cells[].rows` | object[] (minItems 1, maxItems 5) / object[] (minItems 2, maxItems 6) / object[] (minItems 1, maxItems 2) | yes |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after`, `kind=ficha` | Lines of the digital board |
| `scenes[].props.objects[].cells[].rows[].text` | string | yes |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after` |  |
| `scenes[].props.objects[].cells[].rows[].detail` | string | no |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after` | Price as written, for example $12.900 |
| `scenes[].props.objects[].cells[].rows[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=chalk` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].cells[].rewrite` | string | no |  |  | `kind=chalk` | What is chalked again on the clean board after the eraser, one or two characters, for example ¿? |
| `scenes[].props.objects[].cells[].erase` | boolean | no |  |  | `kind=chalk` | An eraser sweeps the board and the lines fade, like rewriting it by hand in a hurry |
| `scenes[].props.objects[].cells[].messages` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=chat` | Messages that pile up faster and faster |
| `scenes[].props.objects[].cells[].messages[].name` | string | yes |  |  | `kind=chat` |  |
| `scenes[].props.objects[].cells[].messages[].text` | string | yes |  |  | `kind=chat` |  |
| `scenes[].props.objects[].cells[].unread` | string | no |  |  | `kind=chat` | Unread counter that climbs on the corner, for example ×29 |
| `scenes[].props.objects[].cells[].large` | boolean | no |  |  | `kind=chat` | Bigger bubbles for a short conversation the viewer has to read, for example the message to one client |
| `scenes[].props.objects[].cells[].change` | object | no |  |  | `kind=prices`, `kind=price-edit` | A line whose price is replaced with a sparkle when a phone of the scene publishes (or halfway through the scene) |
| `scenes[].props.objects[].cells[].change.row` | integer (min 0, max 5) | yes |  |  | `kind=prices`, `kind=price-edit` | Index of the line whose price changes |
| `scenes[].props.objects[].cells[].change.to` | string | yes |  |  | `kind=prices`, `kind=price-edit` | New price, for example $13.500 |
| `scenes[].props.objects[].cells[].before` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=before-after` | Chalk lines of the old board |
| `scenes[].props.objects[].cells[].before[].text` | string | yes |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].cells[].before[].detail` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].cells[].before[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=before-after` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].cells[].beforeLabel` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].cells[].afterLabel` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].cells[].text` | string | no |  |  | `kind=stale` | Faded words on an outdated screen, for example Contenido viejo |
| `scenes[].props.objects[].cells[].heading` | string | no |  |  | `kind=ficha` | App section on top, for example Fichas or Órdenes de servicio; Fichas when omitted |
| `scenes[].props.objects[].cells[].grid` | string | no |  |  | `kind=ficha` | Word over the eye column of the grid, for example Lejos or Cerca; Lejos when omitted |
| `scenes[].props.objects[].cells[].rows[].eye` | string | yes |  |  | `kind=ficha` | Eye of the row, for example OD or OI |
| `scenes[].props.objects[].cells[].rows[].sph` | string | yes |  |  | `kind=ficha` | Sphere as written, for example -1,25 |
| `scenes[].props.objects[].cells[].rows[].cyl` | string | yes |  |  | `kind=ficha` | Cylinder as written, for example -0,50 |
| `scenes[].props.objects[].cells[].rows[].axis` | string | yes |  |  | `kind=ficha` | Axis as written, for example 90° |
| `scenes[].props.objects[].cells[].add` | string | no |  |  | `kind=ficha` | Near addition shown as a pill under the grid, for example +2,00 |
| `scenes[].props.objects[].cells[].fields` | object[] (minItems 1, maxItems 3) | no |  |  | `kind=ficha` | Cards that appear after the grid, for example Armazón, Cristal, Historial |
| `scenes[].props.objects[].cells[].fields[].label` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].cells[].fields[].value` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].cells[].status` | object | no |  |  | `kind=ficha` | Status pill that changes near the end, for example En taller to Listo para retirar |
| `scenes[].props.objects[].cells[].status.from` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].cells[].status.to` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].cells[].filled` | boolean | no |  |  | `kind=ficha` | The ficha is already complete when the scene starts: only the status and the button play |
| `scenes[].props.objects[].cells[].file` | string | no |  |  | `kind=code`, `kind=diff` | File name on the editor tab, for example auth.ts |
| `scenes[].props.objects[].cells[].language` | string | no |  |  | `kind=code` | Language on the status bar, for example TypeScript or Python; python, sh and yaml color # comments |
| `scenes[].props.objects[].cells[].lines` | string (maxLength 64)[] (minItems 1, maxItems 14) / object[] (minItems 2, maxItems 10) | yes |  |  | `kind=code`, `kind=diff` | Source lines, indented with spaces; keep them under 40 characters so they read on a phone |
| `scenes[].props.objects[].cells[].highlight` | integer (min 0, max 13) | no |  |  | `kind=code` | Index of the line that lights up with an accent band once the code is written |
| `scenes[].props.objects[].cells[].typing` | boolean | no |  |  | `kind=code` | The lines are typed character by character (default true); false shows the file already written |
| `scenes[].props.objects[].cells[].commands` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=terminal` | Commands typed one after another, each followed by its output; the terminal scrolls smoothly |
| `scenes[].props.objects[].cells[].commands[].run` | string (maxLength 48) | yes |  |  | `kind=terminal` | Command typed after the prompt, for example pnpm test |
| `scenes[].props.objects[].cells[].commands[].output` | string (maxLength 48)[] (maxItems 6) | no |  |  | `kind=terminal` | Lines printed after the command; lines with ✓, pass or listo turn green, ✗, fail or error red, warn amber |
| `scenes[].props.objects[].cells[].name` | string | no |  |  | `kind=agent` | Name of the agent on the header, for example Claude or Agente |
| `scenes[].props.objects[].cells[].steps` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=agent` | Steps the agent runs in order: each spins, then gets a green check |
| `scenes[].props.objects[].cells[].steps[].text` | string (maxLength 40) | yes |  |  | `kind=agent` | What the agent does, for example Lee 4 archivos or Corre los tests |
| `scenes[].props.objects[].cells[].steps[].detail` | string (maxLength 16) | no |  |  | `kind=agent` | Result shown in green when the step ends, for example 12/12 or #128 |
| `scenes[].props.objects[].cells[].steps[].tool` | enum | no | `read`, `edit`, `test`, `run`, `search`, `pr`, `deploy` |  | `kind=agent` | Tag of the step (leer, editar, tests, terminal, buscar, git, deploy); inferred from the text when omitted |
| `scenes[].props.objects[].cells[].number` | string | no |  |  | `kind=diff` | Number of the pull request, for example #128 |
| `scenes[].props.objects[].cells[].branch` | string | no |  |  | `kind=diff` | Branch merged into main, for example feat/login-google |
| `scenes[].props.objects[].cells[].repo` | string | no |  |  | `kind=diff` | Window title, for example mi-app · Pull request |
| `scenes[].props.objects[].cells[].lines[].text` | string (maxLength 64) | yes |  |  | `kind=diff` |  |
| `scenes[].props.objects[].cells[].lines[].change` | enum | no | `add`, `remove` |  | `kind=diff` | add (green, +) or remove (red, −); omit for an unchanged line |
| `scenes[].props.objects[].cells[].checks` | string | no |  |  | `kind=diff` | Green line before the button; Todos los checks pasaron when omitted |
| `scenes[].props.objects[].cells[].stages` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=pipeline` | Stages that go from queued to running (amber) to passed (green) one after another |
| `scenes[].props.objects[].cells[].stages[].name` | string (maxLength 18) | yes |  |  | `kind=pipeline` | Stage name, for example Tests |
| `scenes[].props.objects[].cells[].stages[].detail` | string (maxLength 16) | no |  |  | `kind=pipeline` | Small line under the name, for example 42 s |
| `scenes[].props.objects[].cells[].fail` | integer (min 0, max 5) | no |  |  | `kind=pipeline` | Index of the stage that fails in red and stops the rest: the pain before the fix |
| `scenes[].props.objects[].flip` | object | no |  |  | `kind=world3d` | Only on a chalkboard: the board turns around and its back is a tv showing this screen, for example prices with the same lines |
| `scenes[].props.objects[].flip.kind` | const captura / const pos / const menu / const schedule / const promo / const ai-promo / const list / const chalk / const chat / const publish / const off / const prices / const price-edit / const before-after / const stale / const ficha / const code / const terminal / const agent / const diff / const pipeline | yes | `captura`, `pos`, `menu`, `schedule`, `promo`, `ai-promo`, `list`, `chalk`, `chat`, `publish`, `off`, `prices`, `price-edit`, `before-after`, `stale`, `ficha`, `code`, `terminal`, `agent`, `diff`, `pipeline` |  |  |  |
| `scenes[].props.objects[].flip.shots` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=captura` | Captures shown one after another with a soft fade, each for an equal part of the scene; use it on a laptop, tablet, tv or computadora to show the real system explaining a step |
| `scenes[].props.objects[].flip.shots[].image` | string | yes |  |  | `kind=captura` | A real capture of the system panel or of a website made by the brand, uploaded as a project image (images/<file>.png); shown as it is, never redrawn |
| `scenes[].props.objects[].flip.shots[].focus` | object | no |  |  | `kind=captura` | Zone of the capture, as 0 to 1 fractions of its width and height, that the screen slowly zooms into so the viewer reads it, for example the assistant answer or the order card |
| `scenes[].props.objects[].flip.shots[].focus.x` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].flip.shots[].focus.y` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].flip.shots[].focus.w` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].flip.shots[].focus.h` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].flip.shots[].tap` | object | no |  |  | `kind=captura` | Point of the capture, as 0 to 1 fractions, where a pointer arrives and clicks with an accent ring, for example the Enviar por WhatsApp button |
| `scenes[].props.objects[].flip.shots[].tap.x` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].flip.shots[].tap.y` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.objects[].flip.shots[].label` | string (maxLength 28) | no |  |  | `kind=captura` | Short accent chip at the bottom of the screen that names what it shows, for example Pedido por WhatsApp |
| `scenes[].props.objects[].flip.title` | string / string (maxLength 48) | no |  |  | `kind=pos`, `kind=schedule`, `kind=list`, `kind=chalk`, `kind=chat`, `kind=prices`, `kind=price-edit`, `kind=before-after`, `kind=ficha`, `kind=terminal`, `kind=agent`, `kind=diff`, `kind=pipeline` | Top bar of the cash register, for example Caja · Óptica Mirada |
| `scenes[].props.objects[].flip.shift` | string | no |  |  | `kind=pos` | Right of the top bar, for example Turno tarde |
| `scenes[].props.objects[].flip.client` | string | no |  |  | `kind=pos` | Client of the sale, on the ticket header |
| `scenes[].props.objects[].flip.items` | object[] (minItems 1, maxItems 5) / object[] (minItems 1, maxItems 6) | yes |  |  | `kind=pos`, `kind=list` | Products added to the sale one by one |
| `scenes[].props.objects[].flip.items[].name` | string | yes |  |  | `kind=pos` | Product tile that is tapped and added to the ticket, for example Armazón carey |
| `scenes[].props.objects[].flip.items[].detail` | string | no |  |  | `kind=pos` | Second line on the ticket, for example Con lentes graduados |
| `scenes[].props.objects[].flip.items[].price` | string | no |  |  | `kind=pos` | Amount on its ticket line; omit it when the brand shows no prices and the line reads x1 |
| `scenes[].props.objects[].flip.catalog` | string[] (maxItems 6) | no |  |  | `kind=pos` | Other product tiles on the grid; defaults to optical products |
| `scenes[].props.objects[].flip.payment` | enum | no | `Efectivo`, `Tarjeta`, `Transferencia` |  | `kind=pos` | Payment method chosen before charging |
| `scenes[].props.objects[].flip.total` | string / integer (min 2, max 500) | no |  |  | `kind=pos`, `kind=list` | Total line above the button; omit it when the brand shows no prices |
| `scenes[].props.objects[].flip.button` | string | no |  |  | `kind=pos`, `kind=publish`, `kind=price-edit`, `kind=ficha`, `kind=diff` | Charge button, defaults to Cobrar |
| `scenes[].props.objects[].flip.done` | string | no |  |  | `kind=pos`, `kind=publish`, `kind=price-edit`, `kind=ficha`, `kind=terminal`, `kind=agent`, `kind=diff`, `kind=pipeline` | Green confirmation after the press, defaults to Venta registrada |
| `scenes[].props.objects[].flip.pages` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=menu` | Pages shown in order; each next page slides in when the clock reaches its start hour |
| `scenes[].props.objects[].flip.pages[].name` | string | yes |  |  | `kind=menu` | Header of the page, for example Desayuno |
| `scenes[].props.objects[].flip.pages[].hours` | string | no |  |  | `kind=menu` | Hours shown on the header, written like "07 a 12 h"; the first two numbers drive the clock |
| `scenes[].props.objects[].flip.pages[].tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=menu` |  |
| `scenes[].props.objects[].flip.pages[].feature` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=menu` | Big illustration of the featured dish beside the list; defaults to the first line |
| `scenes[].props.objects[].flip.pages[].rows` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=menu` | Product and price lines |
| `scenes[].props.objects[].flip.pages[].rows[].text` | string | yes |  |  | `kind=menu` |  |
| `scenes[].props.objects[].flip.pages[].rows[].detail` | string | no |  |  | `kind=menu` |  |
| `scenes[].props.objects[].flip.pages[].rows[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=menu` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].flip.clock` | boolean | no |  |  | `kind=menu` | Show the clock chip that ticks to the start hour of each page. Default true when there are several pages |
| `scenes[].props.objects[].flip.subtitle` | string | no |  |  | `kind=schedule`, `kind=chat`, `kind=ficha` | Line under the name, for example 30 participantes |
| `scenes[].props.objects[].flip.blocks` | object[] (minItems 1, maxItems 5) | yes |  |  | `kind=schedule` |  |
| `scenes[].props.objects[].flip.blocks[].name` | string | yes |  |  | `kind=schedule` |  |
| `scenes[].props.objects[].flip.blocks[].hours` | string | yes |  |  | `kind=schedule` | Written like "07 a 12 h" |
| `scenes[].props.objects[].flip.blocks[].tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=schedule` |  |
| `scenes[].props.objects[].flip.toggle` | string | no |  |  | `kind=schedule` | Label of the switch that turns on at the end, for example Repetir todos los días |
| `scenes[].props.objects[].flip.headline` | string | yes |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish` | Headline of the promo the AI creates |
| `scenes[].props.objects[].flip.detail` | string | no |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish` |  |
| `scenes[].props.objects[].flip.badge` | string | no |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish`, `kind=prices` | Seal on the corner, one or two short words, for example 2x1 or Promo IA |
| `scenes[].props.objects[].flip.tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=promo`, `kind=ai-promo`, `kind=publish` |  |
| `scenes[].props.objects[].flip.icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=promo`, `kind=ai-promo`, `kind=publish` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].flip.prompt` | string / string (maxLength 90) | yes |  |  | `kind=ai-promo`, `kind=agent` | What the owner types to the AI assistant, short and natural, for example "Armame una promo para la merienda" |
| `scenes[].props.objects[].flip.items[].text` | string | yes |  |  | `kind=list` |  |
| `scenes[].props.objects[].flip.items[].status` | enum | no | `ok`, `off`, `pending` |  | `kind=list` |  |
| `scenes[].props.objects[].flip.footer` | string | no |  |  | `kind=list` | Blue band that rises at the bottom once every row is green, for example Cada franquiciado ve solo su local |
| `scenes[].props.objects[].flip.rows` | object[] (minItems 1, maxItems 5) / object[] (minItems 2, maxItems 6) / object[] (minItems 1, maxItems 2) | yes |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after`, `kind=ficha` | Lines of the digital board |
| `scenes[].props.objects[].flip.rows[].text` | string | yes |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after` |  |
| `scenes[].props.objects[].flip.rows[].detail` | string | no |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after` | Price as written, for example $12.900 |
| `scenes[].props.objects[].flip.rows[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=chalk` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].flip.rewrite` | string | no |  |  | `kind=chalk` | What is chalked again on the clean board after the eraser, one or two characters, for example ¿? |
| `scenes[].props.objects[].flip.erase` | boolean | no |  |  | `kind=chalk` | An eraser sweeps the board and the lines fade, like rewriting it by hand in a hurry |
| `scenes[].props.objects[].flip.messages` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=chat` | Messages that pile up faster and faster |
| `scenes[].props.objects[].flip.messages[].name` | string | yes |  |  | `kind=chat` |  |
| `scenes[].props.objects[].flip.messages[].text` | string | yes |  |  | `kind=chat` |  |
| `scenes[].props.objects[].flip.unread` | string | no |  |  | `kind=chat` | Unread counter that climbs on the corner, for example ×29 |
| `scenes[].props.objects[].flip.large` | boolean | no |  |  | `kind=chat` | Bigger bubbles for a short conversation the viewer has to read, for example the message to one client |
| `scenes[].props.objects[].flip.change` | object | no |  |  | `kind=prices`, `kind=price-edit` | A line whose price is replaced with a sparkle when a phone of the scene publishes (or halfway through the scene) |
| `scenes[].props.objects[].flip.change.row` | integer (min 0, max 5) | yes |  |  | `kind=prices`, `kind=price-edit` | Index of the line whose price changes |
| `scenes[].props.objects[].flip.change.to` | string | yes |  |  | `kind=prices`, `kind=price-edit` | New price, for example $13.500 |
| `scenes[].props.objects[].flip.before` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=before-after` | Chalk lines of the old board |
| `scenes[].props.objects[].flip.before[].text` | string | yes |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].flip.before[].detail` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].flip.before[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=before-after` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.objects[].flip.beforeLabel` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].flip.afterLabel` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.objects[].flip.text` | string | no |  |  | `kind=stale` | Faded words on an outdated screen, for example Contenido viejo |
| `scenes[].props.objects[].flip.heading` | string | no |  |  | `kind=ficha` | App section on top, for example Fichas or Órdenes de servicio; Fichas when omitted |
| `scenes[].props.objects[].flip.grid` | string | no |  |  | `kind=ficha` | Word over the eye column of the grid, for example Lejos or Cerca; Lejos when omitted |
| `scenes[].props.objects[].flip.rows[].eye` | string | yes |  |  | `kind=ficha` | Eye of the row, for example OD or OI |
| `scenes[].props.objects[].flip.rows[].sph` | string | yes |  |  | `kind=ficha` | Sphere as written, for example -1,25 |
| `scenes[].props.objects[].flip.rows[].cyl` | string | yes |  |  | `kind=ficha` | Cylinder as written, for example -0,50 |
| `scenes[].props.objects[].flip.rows[].axis` | string | yes |  |  | `kind=ficha` | Axis as written, for example 90° |
| `scenes[].props.objects[].flip.add` | string | no |  |  | `kind=ficha` | Near addition shown as a pill under the grid, for example +2,00 |
| `scenes[].props.objects[].flip.fields` | object[] (minItems 1, maxItems 3) | no |  |  | `kind=ficha` | Cards that appear after the grid, for example Armazón, Cristal, Historial |
| `scenes[].props.objects[].flip.fields[].label` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].flip.fields[].value` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].flip.status` | object | no |  |  | `kind=ficha` | Status pill that changes near the end, for example En taller to Listo para retirar |
| `scenes[].props.objects[].flip.status.from` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].flip.status.to` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.objects[].flip.filled` | boolean | no |  |  | `kind=ficha` | The ficha is already complete when the scene starts: only the status and the button play |
| `scenes[].props.objects[].flip.file` | string | no |  |  | `kind=code`, `kind=diff` | File name on the editor tab, for example auth.ts |
| `scenes[].props.objects[].flip.language` | string | no |  |  | `kind=code` | Language on the status bar, for example TypeScript or Python; python, sh and yaml color # comments |
| `scenes[].props.objects[].flip.lines` | string (maxLength 64)[] (minItems 1, maxItems 14) / object[] (minItems 2, maxItems 10) | yes |  |  | `kind=code`, `kind=diff` | Source lines, indented with spaces; keep them under 40 characters so they read on a phone |
| `scenes[].props.objects[].flip.highlight` | integer (min 0, max 13) | no |  |  | `kind=code` | Index of the line that lights up with an accent band once the code is written |
| `scenes[].props.objects[].flip.typing` | boolean | no |  |  | `kind=code` | The lines are typed character by character (default true); false shows the file already written |
| `scenes[].props.objects[].flip.commands` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=terminal` | Commands typed one after another, each followed by its output; the terminal scrolls smoothly |
| `scenes[].props.objects[].flip.commands[].run` | string (maxLength 48) | yes |  |  | `kind=terminal` | Command typed after the prompt, for example pnpm test |
| `scenes[].props.objects[].flip.commands[].output` | string (maxLength 48)[] (maxItems 6) | no |  |  | `kind=terminal` | Lines printed after the command; lines with ✓, pass or listo turn green, ✗, fail or error red, warn amber |
| `scenes[].props.objects[].flip.name` | string | no |  |  | `kind=agent` | Name of the agent on the header, for example Claude or Agente |
| `scenes[].props.objects[].flip.steps` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=agent` | Steps the agent runs in order: each spins, then gets a green check |
| `scenes[].props.objects[].flip.steps[].text` | string (maxLength 40) | yes |  |  | `kind=agent` | What the agent does, for example Lee 4 archivos or Corre los tests |
| `scenes[].props.objects[].flip.steps[].detail` | string (maxLength 16) | no |  |  | `kind=agent` | Result shown in green when the step ends, for example 12/12 or #128 |
| `scenes[].props.objects[].flip.steps[].tool` | enum | no | `read`, `edit`, `test`, `run`, `search`, `pr`, `deploy` |  | `kind=agent` | Tag of the step (leer, editar, tests, terminal, buscar, git, deploy); inferred from the text when omitted |
| `scenes[].props.objects[].flip.number` | string | no |  |  | `kind=diff` | Number of the pull request, for example #128 |
| `scenes[].props.objects[].flip.branch` | string | no |  |  | `kind=diff` | Branch merged into main, for example feat/login-google |
| `scenes[].props.objects[].flip.repo` | string | no |  |  | `kind=diff` | Window title, for example mi-app · Pull request |
| `scenes[].props.objects[].flip.lines[].text` | string (maxLength 64) | yes |  |  | `kind=diff` |  |
| `scenes[].props.objects[].flip.lines[].change` | enum | no | `add`, `remove` |  | `kind=diff` | add (green, +) or remove (red, −); omit for an unchanged line |
| `scenes[].props.objects[].flip.checks` | string | no |  |  | `kind=diff` | Green line before the button; Todos los checks pasaron when omitted |
| `scenes[].props.objects[].flip.stages` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=pipeline` | Stages that go from queued to running (amber) to passed (green) one after another |
| `scenes[].props.objects[].flip.stages[].name` | string (maxLength 18) | yes |  |  | `kind=pipeline` | Stage name, for example Tests |
| `scenes[].props.objects[].flip.stages[].detail` | string (maxLength 16) | no |  |  | `kind=pipeline` | Small line under the name, for example 42 s |
| `scenes[].props.objects[].flip.fail` | integer (min 0, max 5) | no |  |  | `kind=pipeline` | Index of the stage that fails in red and stops the rest: the pain before the fix |
| `scenes[].props.objects[].poster` | object | no |  |  | `kind=world3d` | Only on a poster: the reprinted price cards, or notes for a wall of different signs |
| `scenes[].props.objects[].poster.title` | string | no |  |  | `kind=world3d` | Red band on top of each card, for example Oferta |
| `scenes[].props.objects[].poster.item` | string | no |  |  | `kind=world3d` | Product of the card, for example Queso cremoso x kg; required without notes |
| `scenes[].props.objects[].poster.prices` | string[] (minItems 3, maxItems 6) | no |  |  | `kind=world3d` | Each price in order; a new card is stuck on top for every rise, with the previous price crossed out; required without notes |
| `scenes[].props.objects[].poster.stamp` | string | no |  |  | `kind=world3d` | Word of the red seal before its number, for example Reimpresión |
| `scenes[].props.objects[].poster.notes` | object[] (minItems 4, maxItems 12) | no |  |  | `kind=world3d` | A wall covered with different paper signs taped on crooked, each in its own place, size and color, some worn out, that appear one by one while the camera moves in: the pain of a shop window full of old signs. Use it instead of item and prices |
| `scenes[].props.objects[].poster.notes[].title` | string | yes |  |  | `kind=world3d` | Big word of the sign, for example Liquidación, 2x1 or Nuevo horario |
| `scenes[].props.objects[].poster.notes[].detail` | string | no |  |  | `kind=world3d` | Small line under it, for example Hasta el 30/11 |
| `scenes[].props.objects[].poster.notes[].worn` | enum | no | `sun`, `corner`, `crossed` |  | `kind=world3d` | sun (faded by the sun), corner (a corner came unstuck and curls) or crossed (crossed out by hand); omit it and the sign looks new |
| `scenes[].props.objects[].map` | object | no |  |  | `kind=world3d` | Only on a map: how many pins and the counter word |
| `scenes[].props.objects[].map.pins` | integer (min 5, max 40) | no |  |  | `kind=world3d` | Branch pins on the map, they turn green one by one |
| `scenes[].props.objects[].map.label` | string | no |  |  | `kind=world3d` | Word of the counter under the map, for example locales: it reads 30/30 locales with a check |
| `scenes[].props.objects[].receta` | object | no |  |  | `kind=world3d` | Only on a receta: what the prescription says |
| `scenes[].props.objects[].receta.doctor` | string | no |  |  | `kind=world3d` | Ophthalmologist on the letterhead and the stamp, for example Dra. Paula Ríos |
| `scenes[].props.objects[].receta.patient` | string | no |  |  | `kind=world3d` | Patient name written by hand |
| `scenes[].props.objects[].receta.date` | string | no |  |  | `kind=world3d` | Date of the prescription, for example 12/11/2025 |
| `scenes[].props.objects[].receta.rows` | object[] (minItems 2, maxItems 2) | no |  |  | `kind=world3d` | OD and OI rows of the distance grid |
| `scenes[].props.objects[].receta.rows[].eye` | enum | yes | `OD`, `OI` |  | `kind=world3d` | OD right eye, OI left eye |
| `scenes[].props.objects[].receta.rows[].sph` | string | yes |  |  | `kind=world3d` | Sphere, for example -1,25 |
| `scenes[].props.objects[].receta.rows[].cyl` | string | yes |  |  | `kind=world3d` | Cylinder, for example -0,50 |
| `scenes[].props.objects[].receta.rows[].axis` | string | yes |  |  | `kind=world3d` | Axis in degrees, for example 180 |
| `scenes[].props.objects[].receta.add` | string | no |  |  | `kind=world3d` | Near addition, for example +2,00 |
| `scenes[].props.objects[].receta.faded` | boolean | no |  |  | `kind=world3d` | An old crumpled prescription with a coffee stain and the sphere unreadable: the pain of a lost or worn paper |
| `scenes[].props.objects[].receta.frame` | enum | no | `carey`, `negro`, `dorado`, `cristal`, `verde` |  | `kind=world3d` | Folded glasses resting beside the prescription |
| `scenes[].props.objects[].sobres` | object | no |  |  | `kind=world3d` | Only on sobres: the envelopes |
| `scenes[].props.objects[].sobres.items` | object[] (minItems 1, maxItems 6) | yes |  |  | `kind=world3d` | Kraft work order envelopes that drop one by one into a pile on the bench |
| `scenes[].props.objects[].sobres.items[].name` | string | yes |  |  | `kind=world3d` | Client on the work order envelope, for example Laura M. |
| `scenes[].props.objects[].sobres.items[].detail` | string | no |  |  | `kind=world3d` | Second line, for example Orden 315 |
| `scenes[].props.objects[].sobres.items[].note` | string | no |  |  | `kind=world3d` | Yellow sticky note on that envelope, for example ¿avisé? |
| `scenes[].props.objects[].estuche` | object | no |  |  | `kind=world3d` | Only on an estuche: the case and its tag |
| `scenes[].props.objects[].estuche.name` | string | no |  |  | `kind=world3d` | Client name on the tag, for example Laura Méndez |
| `scenes[].props.objects[].estuche.status` | string | no |  |  | `kind=world3d` | Green line of the tag; defaults to Listo para retirar |
| `scenes[].props.objects[].estuche.frame` | enum | no | `carey`, `negro`, `dorado`, `cristal`, `verde` |  | `kind=world3d` | Glasses inside the case |
| `scenes[].props.objects[].estuche.color` | enum | no | `brand`, `negro` |  | `kind=world3d` | Case color: brand (the brand accent) or negro |
| `scenes[].props.objects[].armazones` | object | no |  |  | `kind=world3d` | Only on armazones: the tray |
| `scenes[].props.objects[].armazones.frames` | enum[] (minItems 2, maxItems 6) | no | `carey`, `negro`, `dorado`, `cristal`, `verde` |  | `kind=world3d` | Frames on the velvet tray, in order |
| `scenes[].props.objects[].armazones.pick` | integer (min 0, max 5) | no |  |  | `kind=world3d` | Index of the frame that lifts off the tray toward the camera halfway through |
| `scenes[].props.objects[].burbujas` | object | no |  |  | `kind=world3d` | Only on burbujas: how many bubbles and their words |
| `scenes[].props.objects[].burbujas.count` | integer (min 6, max 24) | no |  |  | `kind=world3d` | How many chat bubbles pop and pile up on the counter, the pain of answering the same question many times |
| `scenes[].props.objects[].burbujas.messages` | string (maxLength 12)[] (minItems 1, maxItems 4) | no |  |  | `kind=world3d` | Short words inside the bubbles, for example ¿precio?; omit it for a question mark |
| `scenes[].props.objects[].carrito` | object | no |  |  | `kind=world3d` | Only on carrito: how many products drop in |
| `scenes[].props.objects[].carrito.items` | integer (min 1, max 4) | no |  |  | `kind=world3d` | Products that drop into the shopping cart one by one, then an amber counter pops |
| `scenes[].props.objects[].pedido` | object | no |  |  | `kind=world3d` | Only on pedido: what the order card says |
| `scenes[].props.objects[].pedido.title` | string (maxLength 24) | no |  |  | `kind=world3d` | Header of the order card, defaults to Nuevo pedido |
| `scenes[].props.objects[].pedido.time` | string (maxLength 8) | no |  |  | `kind=world3d` | Time on the card, for example 02:14 |
| `scenes[].props.objects[].pedido.name` | string (maxLength 24) | no |  |  | `kind=world3d` | Client of the order, for example Lucía G. |
| `scenes[].props.objects[].pedido.items` | string (maxLength 28)[] (minItems 1, maxItems 3) | no |  |  | `kind=world3d` | Lines of the order, for example Combo Brindis or Retiro en el local; never prices |
| `scenes[].props.objects[].paquetes` | object | no |  |  | `kind=world3d` | Only on paquetes: the boxes and whether they are ready |
| `scenes[].props.objects[].paquetes.items` | object[] (minItems 1, maxItems 6) | yes |  |  | `kind=world3d` | Kraft shipping boxes with violet tape that drop one by one onto the counter |
| `scenes[].props.objects[].paquetes.items[].name` | string (maxLength 18) | yes |  |  | `kind=world3d` | Client on the box label, for example Lucía G. |
| `scenes[].props.objects[].paquetes.items[].detail` | string (maxLength 22) | no |  |  | `kind=world3d` | Second line of the label, for example Envío a domicilio |
| `scenes[].props.objects[].paquetes.ready` | boolean | no |  |  | `kind=world3d` | Every box gets an amber check: the orders are ready to ship |
| `scenes[].props.objects[].pago` | object | no |  |  | `kind=world3d` | Only on pago: the payment method and texts |
| `scenes[].props.objects[].pago.method` | enum | no | `tarjeta`, `qr`, `transferencia` |  | `kind=world3d` | How the client pays online: tarjeta (a card taps the checkout), qr (a QR code on screen) or transferencia |
| `scenes[].props.objects[].pago.title` | string (maxLength 26) | no |  |  | `kind=world3d` | Title of the checkout, defaults to Pagá como quieras |
| `scenes[].props.objects[].pago.button` | string (maxLength 18) | no |  |  | `kind=world3d` | Pay button, defaults to Pagar |
| `scenes[].props.objects[].pago.status` | string (maxLength 22) | no |  |  | `kind=world3d` | Line under the amber check when it is paid, defaults to Pago aprobado |
| `scenes[].props.objects[].pago.name` | string (maxLength 24) | no |  |  | `kind=world3d` | Client or order under the status, for example Pedido de Lucía G. |
| `scenes[].props.objects[].chat-pago` | object | no |  |  | `kind=world3d` | Only on chat-pago: the conversation |
| `scenes[].props.objects[].chat-pago.title` | string (maxLength 28) | no |  |  | `kind=world3d` | Chat header, defaults to WhatsApp · Tu tienda |
| `scenes[].props.objects[].chat-pago.ask` | string (maxLength 34) | no |  |  | `kind=world3d` | What the client writes, for example ¿Tienen el Combo Brindis? |
| `scenes[].props.objects[].chat-pago.order` | string (maxLength 24) | no |  |  | `kind=world3d` | Title of the order the shop sends back, defaults to Pedido armado |
| `scenes[].props.objects[].chat-pago.items` | string (maxLength 26)[] (minItems 1, maxItems 2) | no |  |  | `kind=world3d` | Lines of the order; never prices |
| `scenes[].props.objects[].chat-pago.button` | string (maxLength 18) | no |  |  | `kind=world3d` | Pay link button inside the order, defaults to Pagar online |
| `scenes[].props.objects[].chat-pago.paid` | string (maxLength 14) | no |  |  | `kind=world3d` | The client answer with a check after paying, defaults to Pagado |
| `scenes[].props.objects[].checkout` | object | no |  |  | `kind=world3d` | Only on checkout: the three steps |
| `scenes[].props.objects[].checkout.steps` | string (maxLength 12)[] (minItems 3, maxItems 3) | no |  |  | `kind=world3d` | The three steps of the purchase that light up one after another, defaults to Carrito, Pago, Envío |
| `scenes[].props.objects[].editor-web` | object | no |  |  | `kind=world3d` | Only on editor-web: the blocks and the publish button |
| `scenes[].props.objects[].editor-web.blocks` | string (maxLength 14)[] (minItems 2, maxItems 3) | no |  |  | `kind=world3d` | Blocks of the editor palette; the second one is dragged into the page, for example Portada, Catálogo, WhatsApp |
| `scenes[].props.objects[].editor-web.theme` | boolean | no |  |  | `kind=world3d` | The page accent changes from violet to amber after the block is placed: editing the look in one click |
| `scenes[].props.objects[].editor-web.button` | string (maxLength 14) | no |  |  | `kind=world3d` | Publish button, defaults to Publicar |
| `scenes[].props.objects[].editor-web.done` | string (maxLength 14) | no |  |  | `kind=world3d` | Button text once published, defaults to Publicada |
| `scenes[].props.objects[].sitio` | object | no |  |  | `kind=world3d` | Only on sitio: the capture and the client |
| `scenes[].props.objects[].sitio.image` | string | yes |  |  | `kind=world3d` | Full-page capture of the website in phone size (about 390 px wide) |
| `scenes[].props.objects[].sitio.name` | string (maxLength 22) | no |  |  | `kind=world3d` | Name of the client or the website, shown on a violet tag |
| `scenes[].props.objects[].vitrina` | object | no |  |  | `kind=world3d` | Only on vitrina: the websites of the showcase |
| `scenes[].props.objects[].vitrina.sites` | object[] (minItems 2, maxItems 4) | yes |  |  | `kind=world3d` | The websites of the showcase, one phone each; they come forward one after another and scroll |
| `scenes[].props.objects[].vitrina.sites[].image` | string | yes |  |  | `kind=world3d` | Full-page capture in phone size |
| `scenes[].props.objects[].vitrina.sites[].name` | string (maxLength 22) | yes |  |  | `kind=world3d` | Name of the client or the website, shown on a violet tag |
| `scenes[].props.objects[].dispositivos` | object | no |  |  | `kind=world3d` | Only on dispositivos: the desktop and phone captures |
| `scenes[].props.objects[].dispositivos.name` | string (maxLength 22) | no |  |  | `kind=world3d` | Name of the client or the website, shown on a violet tag |
| `scenes[].props.objects[].dispositivos.desktop` | object | yes |  |  | `kind=world3d` | What the laptop shows |
| `scenes[].props.objects[].dispositivos.desktop.image` | string | yes |  |  | `kind=world3d` | Full-page capture in desktop size (about 1440 px wide) |
| `scenes[].props.objects[].dispositivos.mobile` | object | yes |  |  | `kind=world3d` | What the tablet and the phone show |
| `scenes[].props.objects[].dispositivos.mobile.image` | string | yes |  |  | `kind=world3d` | Full-page capture in phone size |
| `scenes[].props.objects[].plug` | boolean | no |  |  | `kind=world3d` | Only on a tv: the Easy Pro player is plugged into its HDMI port, marked in red, and the tv turns on. Use it with shot plug-in |
| `scenes[].props.stations` | object[] (minItems 2, maxItems 4) | no |  |  | `kind=world3d` | A tour of separate places (branches, the shop window, the checkout): the scene cuts from one to the next and in each one its tv updates from old content to its new piece with a green check. Use it instead of objects to show several screens in different places changing from the central platform |
| `scenes[].props.stations[].set` | enum | yes | `cafe`, `store`, `office`, `studio`, `butcher`, `window`, `checkout`, `branch`, `dev-desk`, `dev-team`, `optica`, `optica-taller`, `optica-gabinete`, `webs-calle`, `webs-mostrador`, `webs-taller`, `webs-escenario` |  | `kind=world3d` |  |
| `scenes[].props.stations[].label` | string | yes |  |  | `kind=world3d` | Name of that screen or branch shown under the tv and on its check, for example Vidriera or Sucursal 2 |
| `scenes[].props.stations[].sign` | string | no |  |  | `kind=world3d` | Only on set branch: the big sign on its wall, for example Sucursal 2 |
| `scenes[].props.stations[].before` | object | no |  |  | `kind=world3d` | What the tv shows before the update; defaults to a faded old screen |
| `scenes[].props.stations[].before.kind` | const captura / const pos / const menu / const schedule / const promo / const ai-promo / const list / const chalk / const chat / const publish / const off / const prices / const price-edit / const before-after / const stale / const ficha / const code / const terminal / const agent / const diff / const pipeline | yes | `captura`, `pos`, `menu`, `schedule`, `promo`, `ai-promo`, `list`, `chalk`, `chat`, `publish`, `off`, `prices`, `price-edit`, `before-after`, `stale`, `ficha`, `code`, `terminal`, `agent`, `diff`, `pipeline` |  |  |  |
| `scenes[].props.stations[].before.shots` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=captura` | Captures shown one after another with a soft fade, each for an equal part of the scene; use it on a laptop, tablet, tv or computadora to show the real system explaining a step |
| `scenes[].props.stations[].before.shots[].image` | string | yes |  |  | `kind=captura` | A real capture of the system panel or of a website made by the brand, uploaded as a project image (images/<file>.png); shown as it is, never redrawn |
| `scenes[].props.stations[].before.shots[].focus` | object | no |  |  | `kind=captura` | Zone of the capture, as 0 to 1 fractions of its width and height, that the screen slowly zooms into so the viewer reads it, for example the assistant answer or the order card |
| `scenes[].props.stations[].before.shots[].focus.x` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].before.shots[].focus.y` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].before.shots[].focus.w` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].before.shots[].focus.h` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].before.shots[].tap` | object | no |  |  | `kind=captura` | Point of the capture, as 0 to 1 fractions, where a pointer arrives and clicks with an accent ring, for example the Enviar por WhatsApp button |
| `scenes[].props.stations[].before.shots[].tap.x` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].before.shots[].tap.y` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].before.shots[].label` | string (maxLength 28) | no |  |  | `kind=captura` | Short accent chip at the bottom of the screen that names what it shows, for example Pedido por WhatsApp |
| `scenes[].props.stations[].before.title` | string / string (maxLength 48) | no |  |  | `kind=pos`, `kind=schedule`, `kind=list`, `kind=chalk`, `kind=chat`, `kind=prices`, `kind=price-edit`, `kind=before-after`, `kind=ficha`, `kind=terminal`, `kind=agent`, `kind=diff`, `kind=pipeline` | Top bar of the cash register, for example Caja · Óptica Mirada |
| `scenes[].props.stations[].before.shift` | string | no |  |  | `kind=pos` | Right of the top bar, for example Turno tarde |
| `scenes[].props.stations[].before.client` | string | no |  |  | `kind=pos` | Client of the sale, on the ticket header |
| `scenes[].props.stations[].before.items` | object[] (minItems 1, maxItems 5) / object[] (minItems 1, maxItems 6) | yes |  |  | `kind=pos`, `kind=list` | Products added to the sale one by one |
| `scenes[].props.stations[].before.items[].name` | string | yes |  |  | `kind=pos` | Product tile that is tapped and added to the ticket, for example Armazón carey |
| `scenes[].props.stations[].before.items[].detail` | string | no |  |  | `kind=pos` | Second line on the ticket, for example Con lentes graduados |
| `scenes[].props.stations[].before.items[].price` | string | no |  |  | `kind=pos` | Amount on its ticket line; omit it when the brand shows no prices and the line reads x1 |
| `scenes[].props.stations[].before.catalog` | string[] (maxItems 6) | no |  |  | `kind=pos` | Other product tiles on the grid; defaults to optical products |
| `scenes[].props.stations[].before.payment` | enum | no | `Efectivo`, `Tarjeta`, `Transferencia` |  | `kind=pos` | Payment method chosen before charging |
| `scenes[].props.stations[].before.total` | string / integer (min 2, max 500) | no |  |  | `kind=pos`, `kind=list` | Total line above the button; omit it when the brand shows no prices |
| `scenes[].props.stations[].before.button` | string | no |  |  | `kind=pos`, `kind=publish`, `kind=price-edit`, `kind=ficha`, `kind=diff` | Charge button, defaults to Cobrar |
| `scenes[].props.stations[].before.done` | string | no |  |  | `kind=pos`, `kind=publish`, `kind=price-edit`, `kind=ficha`, `kind=terminal`, `kind=agent`, `kind=diff`, `kind=pipeline` | Green confirmation after the press, defaults to Venta registrada |
| `scenes[].props.stations[].before.pages` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=menu` | Pages shown in order; each next page slides in when the clock reaches its start hour |
| `scenes[].props.stations[].before.pages[].name` | string | yes |  |  | `kind=menu` | Header of the page, for example Desayuno |
| `scenes[].props.stations[].before.pages[].hours` | string | no |  |  | `kind=menu` | Hours shown on the header, written like "07 a 12 h"; the first two numbers drive the clock |
| `scenes[].props.stations[].before.pages[].tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=menu` |  |
| `scenes[].props.stations[].before.pages[].feature` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=menu` | Big illustration of the featured dish beside the list; defaults to the first line |
| `scenes[].props.stations[].before.pages[].rows` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=menu` | Product and price lines |
| `scenes[].props.stations[].before.pages[].rows[].text` | string | yes |  |  | `kind=menu` |  |
| `scenes[].props.stations[].before.pages[].rows[].detail` | string | no |  |  | `kind=menu` |  |
| `scenes[].props.stations[].before.pages[].rows[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=menu` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.stations[].before.clock` | boolean | no |  |  | `kind=menu` | Show the clock chip that ticks to the start hour of each page. Default true when there are several pages |
| `scenes[].props.stations[].before.subtitle` | string | no |  |  | `kind=schedule`, `kind=chat`, `kind=ficha` | Line under the name, for example 30 participantes |
| `scenes[].props.stations[].before.blocks` | object[] (minItems 1, maxItems 5) | yes |  |  | `kind=schedule` |  |
| `scenes[].props.stations[].before.blocks[].name` | string | yes |  |  | `kind=schedule` |  |
| `scenes[].props.stations[].before.blocks[].hours` | string | yes |  |  | `kind=schedule` | Written like "07 a 12 h" |
| `scenes[].props.stations[].before.blocks[].tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=schedule` |  |
| `scenes[].props.stations[].before.toggle` | string | no |  |  | `kind=schedule` | Label of the switch that turns on at the end, for example Repetir todos los días |
| `scenes[].props.stations[].before.headline` | string | yes |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish` | Headline of the promo the AI creates |
| `scenes[].props.stations[].before.detail` | string | no |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish` |  |
| `scenes[].props.stations[].before.badge` | string | no |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish`, `kind=prices` | Seal on the corner, one or two short words, for example 2x1 or Promo IA |
| `scenes[].props.stations[].before.tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=promo`, `kind=ai-promo`, `kind=publish` |  |
| `scenes[].props.stations[].before.icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=promo`, `kind=ai-promo`, `kind=publish` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.stations[].before.prompt` | string / string (maxLength 90) | yes |  |  | `kind=ai-promo`, `kind=agent` | What the owner types to the AI assistant, short and natural, for example "Armame una promo para la merienda" |
| `scenes[].props.stations[].before.items[].text` | string | yes |  |  | `kind=list` |  |
| `scenes[].props.stations[].before.items[].status` | enum | no | `ok`, `off`, `pending` |  | `kind=list` |  |
| `scenes[].props.stations[].before.footer` | string | no |  |  | `kind=list` | Blue band that rises at the bottom once every row is green, for example Cada franquiciado ve solo su local |
| `scenes[].props.stations[].before.rows` | object[] (minItems 1, maxItems 5) / object[] (minItems 2, maxItems 6) / object[] (minItems 1, maxItems 2) | yes |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after`, `kind=ficha` | Lines of the digital board |
| `scenes[].props.stations[].before.rows[].text` | string | yes |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after` |  |
| `scenes[].props.stations[].before.rows[].detail` | string | no |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after` | Price as written, for example $12.900 |
| `scenes[].props.stations[].before.rows[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=chalk` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.stations[].before.rewrite` | string | no |  |  | `kind=chalk` | What is chalked again on the clean board after the eraser, one or two characters, for example ¿? |
| `scenes[].props.stations[].before.erase` | boolean | no |  |  | `kind=chalk` | An eraser sweeps the board and the lines fade, like rewriting it by hand in a hurry |
| `scenes[].props.stations[].before.messages` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=chat` | Messages that pile up faster and faster |
| `scenes[].props.stations[].before.messages[].name` | string | yes |  |  | `kind=chat` |  |
| `scenes[].props.stations[].before.messages[].text` | string | yes |  |  | `kind=chat` |  |
| `scenes[].props.stations[].before.unread` | string | no |  |  | `kind=chat` | Unread counter that climbs on the corner, for example ×29 |
| `scenes[].props.stations[].before.large` | boolean | no |  |  | `kind=chat` | Bigger bubbles for a short conversation the viewer has to read, for example the message to one client |
| `scenes[].props.stations[].before.change` | object | no |  |  | `kind=prices`, `kind=price-edit` | A line whose price is replaced with a sparkle when a phone of the scene publishes (or halfway through the scene) |
| `scenes[].props.stations[].before.change.row` | integer (min 0, max 5) | yes |  |  | `kind=prices`, `kind=price-edit` | Index of the line whose price changes |
| `scenes[].props.stations[].before.change.to` | string | yes |  |  | `kind=prices`, `kind=price-edit` | New price, for example $13.500 |
| `scenes[].props.stations[].before.before` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=before-after` | Chalk lines of the old board |
| `scenes[].props.stations[].before.before[].text` | string | yes |  |  | `kind=before-after` |  |
| `scenes[].props.stations[].before.before[].detail` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.stations[].before.before[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=before-after` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.stations[].before.beforeLabel` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.stations[].before.afterLabel` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.stations[].before.text` | string | no |  |  | `kind=stale` | Faded words on an outdated screen, for example Contenido viejo |
| `scenes[].props.stations[].before.heading` | string | no |  |  | `kind=ficha` | App section on top, for example Fichas or Órdenes de servicio; Fichas when omitted |
| `scenes[].props.stations[].before.grid` | string | no |  |  | `kind=ficha` | Word over the eye column of the grid, for example Lejos or Cerca; Lejos when omitted |
| `scenes[].props.stations[].before.rows[].eye` | string | yes |  |  | `kind=ficha` | Eye of the row, for example OD or OI |
| `scenes[].props.stations[].before.rows[].sph` | string | yes |  |  | `kind=ficha` | Sphere as written, for example -1,25 |
| `scenes[].props.stations[].before.rows[].cyl` | string | yes |  |  | `kind=ficha` | Cylinder as written, for example -0,50 |
| `scenes[].props.stations[].before.rows[].axis` | string | yes |  |  | `kind=ficha` | Axis as written, for example 90° |
| `scenes[].props.stations[].before.add` | string | no |  |  | `kind=ficha` | Near addition shown as a pill under the grid, for example +2,00 |
| `scenes[].props.stations[].before.fields` | object[] (minItems 1, maxItems 3) | no |  |  | `kind=ficha` | Cards that appear after the grid, for example Armazón, Cristal, Historial |
| `scenes[].props.stations[].before.fields[].label` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.stations[].before.fields[].value` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.stations[].before.status` | object | no |  |  | `kind=ficha` | Status pill that changes near the end, for example En taller to Listo para retirar |
| `scenes[].props.stations[].before.status.from` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.stations[].before.status.to` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.stations[].before.filled` | boolean | no |  |  | `kind=ficha` | The ficha is already complete when the scene starts: only the status and the button play |
| `scenes[].props.stations[].before.file` | string | no |  |  | `kind=code`, `kind=diff` | File name on the editor tab, for example auth.ts |
| `scenes[].props.stations[].before.language` | string | no |  |  | `kind=code` | Language on the status bar, for example TypeScript or Python; python, sh and yaml color # comments |
| `scenes[].props.stations[].before.lines` | string (maxLength 64)[] (minItems 1, maxItems 14) / object[] (minItems 2, maxItems 10) | yes |  |  | `kind=code`, `kind=diff` | Source lines, indented with spaces; keep them under 40 characters so they read on a phone |
| `scenes[].props.stations[].before.highlight` | integer (min 0, max 13) | no |  |  | `kind=code` | Index of the line that lights up with an accent band once the code is written |
| `scenes[].props.stations[].before.typing` | boolean | no |  |  | `kind=code` | The lines are typed character by character (default true); false shows the file already written |
| `scenes[].props.stations[].before.commands` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=terminal` | Commands typed one after another, each followed by its output; the terminal scrolls smoothly |
| `scenes[].props.stations[].before.commands[].run` | string (maxLength 48) | yes |  |  | `kind=terminal` | Command typed after the prompt, for example pnpm test |
| `scenes[].props.stations[].before.commands[].output` | string (maxLength 48)[] (maxItems 6) | no |  |  | `kind=terminal` | Lines printed after the command; lines with ✓, pass or listo turn green, ✗, fail or error red, warn amber |
| `scenes[].props.stations[].before.name` | string | no |  |  | `kind=agent` | Name of the agent on the header, for example Claude or Agente |
| `scenes[].props.stations[].before.steps` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=agent` | Steps the agent runs in order: each spins, then gets a green check |
| `scenes[].props.stations[].before.steps[].text` | string (maxLength 40) | yes |  |  | `kind=agent` | What the agent does, for example Lee 4 archivos or Corre los tests |
| `scenes[].props.stations[].before.steps[].detail` | string (maxLength 16) | no |  |  | `kind=agent` | Result shown in green when the step ends, for example 12/12 or #128 |
| `scenes[].props.stations[].before.steps[].tool` | enum | no | `read`, `edit`, `test`, `run`, `search`, `pr`, `deploy` |  | `kind=agent` | Tag of the step (leer, editar, tests, terminal, buscar, git, deploy); inferred from the text when omitted |
| `scenes[].props.stations[].before.number` | string | no |  |  | `kind=diff` | Number of the pull request, for example #128 |
| `scenes[].props.stations[].before.branch` | string | no |  |  | `kind=diff` | Branch merged into main, for example feat/login-google |
| `scenes[].props.stations[].before.repo` | string | no |  |  | `kind=diff` | Window title, for example mi-app · Pull request |
| `scenes[].props.stations[].before.lines[].text` | string (maxLength 64) | yes |  |  | `kind=diff` |  |
| `scenes[].props.stations[].before.lines[].change` | enum | no | `add`, `remove` |  | `kind=diff` | add (green, +) or remove (red, −); omit for an unchanged line |
| `scenes[].props.stations[].before.checks` | string | no |  |  | `kind=diff` | Green line before the button; Todos los checks pasaron when omitted |
| `scenes[].props.stations[].before.stages` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=pipeline` | Stages that go from queued to running (amber) to passed (green) one after another |
| `scenes[].props.stations[].before.stages[].name` | string (maxLength 18) | yes |  |  | `kind=pipeline` | Stage name, for example Tests |
| `scenes[].props.stations[].before.stages[].detail` | string (maxLength 16) | no |  |  | `kind=pipeline` | Small line under the name, for example 42 s |
| `scenes[].props.stations[].before.fail` | integer (min 0, max 5) | no |  |  | `kind=pipeline` | Index of the stage that fails in red and stops the rest: the pain before the fix |
| `scenes[].props.stations[].screen` | object | no |  |  | `kind=world3d` | What the tv shows after the update; omit it and the tv keeps showing `before`, with no update, to show a branch out of control |
| `scenes[].props.stations[].screen.kind` | const captura / const pos / const menu / const schedule / const promo / const ai-promo / const list / const chalk / const chat / const publish / const off / const prices / const price-edit / const before-after / const stale / const ficha / const code / const terminal / const agent / const diff / const pipeline | yes | `captura`, `pos`, `menu`, `schedule`, `promo`, `ai-promo`, `list`, `chalk`, `chat`, `publish`, `off`, `prices`, `price-edit`, `before-after`, `stale`, `ficha`, `code`, `terminal`, `agent`, `diff`, `pipeline` |  |  |  |
| `scenes[].props.stations[].screen.shots` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=captura` | Captures shown one after another with a soft fade, each for an equal part of the scene; use it on a laptop, tablet, tv or computadora to show the real system explaining a step |
| `scenes[].props.stations[].screen.shots[].image` | string | yes |  |  | `kind=captura` | A real capture of the system panel or of a website made by the brand, uploaded as a project image (images/<file>.png); shown as it is, never redrawn |
| `scenes[].props.stations[].screen.shots[].focus` | object | no |  |  | `kind=captura` | Zone of the capture, as 0 to 1 fractions of its width and height, that the screen slowly zooms into so the viewer reads it, for example the assistant answer or the order card |
| `scenes[].props.stations[].screen.shots[].focus.x` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].screen.shots[].focus.y` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].screen.shots[].focus.w` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].screen.shots[].focus.h` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].screen.shots[].tap` | object | no |  |  | `kind=captura` | Point of the capture, as 0 to 1 fractions, where a pointer arrives and clicks with an accent ring, for example the Enviar por WhatsApp button |
| `scenes[].props.stations[].screen.shots[].tap.x` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].screen.shots[].tap.y` | number (min 0, max 1) | yes |  |  | `kind=captura` |  |
| `scenes[].props.stations[].screen.shots[].label` | string (maxLength 28) | no |  |  | `kind=captura` | Short accent chip at the bottom of the screen that names what it shows, for example Pedido por WhatsApp |
| `scenes[].props.stations[].screen.title` | string / string (maxLength 48) | no |  |  | `kind=pos`, `kind=schedule`, `kind=list`, `kind=chalk`, `kind=chat`, `kind=prices`, `kind=price-edit`, `kind=before-after`, `kind=ficha`, `kind=terminal`, `kind=agent`, `kind=diff`, `kind=pipeline` | Top bar of the cash register, for example Caja · Óptica Mirada |
| `scenes[].props.stations[].screen.shift` | string | no |  |  | `kind=pos` | Right of the top bar, for example Turno tarde |
| `scenes[].props.stations[].screen.client` | string | no |  |  | `kind=pos` | Client of the sale, on the ticket header |
| `scenes[].props.stations[].screen.items` | object[] (minItems 1, maxItems 5) / object[] (minItems 1, maxItems 6) | yes |  |  | `kind=pos`, `kind=list` | Products added to the sale one by one |
| `scenes[].props.stations[].screen.items[].name` | string | yes |  |  | `kind=pos` | Product tile that is tapped and added to the ticket, for example Armazón carey |
| `scenes[].props.stations[].screen.items[].detail` | string | no |  |  | `kind=pos` | Second line on the ticket, for example Con lentes graduados |
| `scenes[].props.stations[].screen.items[].price` | string | no |  |  | `kind=pos` | Amount on its ticket line; omit it when the brand shows no prices and the line reads x1 |
| `scenes[].props.stations[].screen.catalog` | string[] (maxItems 6) | no |  |  | `kind=pos` | Other product tiles on the grid; defaults to optical products |
| `scenes[].props.stations[].screen.payment` | enum | no | `Efectivo`, `Tarjeta`, `Transferencia` |  | `kind=pos` | Payment method chosen before charging |
| `scenes[].props.stations[].screen.total` | string / integer (min 2, max 500) | no |  |  | `kind=pos`, `kind=list` | Total line above the button; omit it when the brand shows no prices |
| `scenes[].props.stations[].screen.button` | string | no |  |  | `kind=pos`, `kind=publish`, `kind=price-edit`, `kind=ficha`, `kind=diff` | Charge button, defaults to Cobrar |
| `scenes[].props.stations[].screen.done` | string | no |  |  | `kind=pos`, `kind=publish`, `kind=price-edit`, `kind=ficha`, `kind=terminal`, `kind=agent`, `kind=diff`, `kind=pipeline` | Green confirmation after the press, defaults to Venta registrada |
| `scenes[].props.stations[].screen.pages` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=menu` | Pages shown in order; each next page slides in when the clock reaches its start hour |
| `scenes[].props.stations[].screen.pages[].name` | string | yes |  |  | `kind=menu` | Header of the page, for example Desayuno |
| `scenes[].props.stations[].screen.pages[].hours` | string | no |  |  | `kind=menu` | Hours shown on the header, written like "07 a 12 h"; the first two numbers drive the clock |
| `scenes[].props.stations[].screen.pages[].tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=menu` |  |
| `scenes[].props.stations[].screen.pages[].feature` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=menu` | Big illustration of the featured dish beside the list; defaults to the first line |
| `scenes[].props.stations[].screen.pages[].rows` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=menu` | Product and price lines |
| `scenes[].props.stations[].screen.pages[].rows[].text` | string | yes |  |  | `kind=menu` |  |
| `scenes[].props.stations[].screen.pages[].rows[].detail` | string | no |  |  | `kind=menu` |  |
| `scenes[].props.stations[].screen.pages[].rows[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=menu` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.stations[].screen.clock` | boolean | no |  |  | `kind=menu` | Show the clock chip that ticks to the start hour of each page. Default true when there are several pages |
| `scenes[].props.stations[].screen.subtitle` | string | no |  |  | `kind=schedule`, `kind=chat`, `kind=ficha` | Line under the name, for example 30 participantes |
| `scenes[].props.stations[].screen.blocks` | object[] (minItems 1, maxItems 5) | yes |  |  | `kind=schedule` |  |
| `scenes[].props.stations[].screen.blocks[].name` | string | yes |  |  | `kind=schedule` |  |
| `scenes[].props.stations[].screen.blocks[].hours` | string | yes |  |  | `kind=schedule` | Written like "07 a 12 h" |
| `scenes[].props.stations[].screen.blocks[].tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=schedule` |  |
| `scenes[].props.stations[].screen.toggle` | string | no |  |  | `kind=schedule` | Label of the switch that turns on at the end, for example Repetir todos los días |
| `scenes[].props.stations[].screen.headline` | string | yes |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish` | Headline of the promo the AI creates |
| `scenes[].props.stations[].screen.detail` | string | no |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish` |  |
| `scenes[].props.stations[].screen.badge` | string | no |  |  | `kind=promo`, `kind=ai-promo`, `kind=publish`, `kind=prices` | Seal on the corner, one or two short words, for example 2x1 or Promo IA |
| `scenes[].props.stations[].screen.tone` | enum | no | `gold`, `brown`, `purple`, `green`, `blue`, `red`, `brand` |  | `kind=promo`, `kind=ai-promo`, `kind=publish` |  |
| `scenes[].props.stations[].screen.icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=promo`, `kind=ai-promo`, `kind=publish` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.stations[].screen.prompt` | string / string (maxLength 90) | yes |  |  | `kind=ai-promo`, `kind=agent` | What the owner types to the AI assistant, short and natural, for example "Armame una promo para la merienda" |
| `scenes[].props.stations[].screen.items[].text` | string | yes |  |  | `kind=list` |  |
| `scenes[].props.stations[].screen.items[].status` | enum | no | `ok`, `off`, `pending` |  | `kind=list` |  |
| `scenes[].props.stations[].screen.footer` | string | no |  |  | `kind=list` | Blue band that rises at the bottom once every row is green, for example Cada franquiciado ve solo su local |
| `scenes[].props.stations[].screen.rows` | object[] (minItems 1, maxItems 5) / object[] (minItems 2, maxItems 6) / object[] (minItems 1, maxItems 2) | yes |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after`, `kind=ficha` | Lines of the digital board |
| `scenes[].props.stations[].screen.rows[].text` | string | yes |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after` |  |
| `scenes[].props.stations[].screen.rows[].detail` | string | no |  |  | `kind=chalk`, `kind=prices`, `kind=price-edit`, `kind=before-after` | Price as written, for example $12.900 |
| `scenes[].props.stations[].screen.rows[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=chalk` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.stations[].screen.rewrite` | string | no |  |  | `kind=chalk` | What is chalked again on the clean board after the eraser, one or two characters, for example ¿? |
| `scenes[].props.stations[].screen.erase` | boolean | no |  |  | `kind=chalk` | An eraser sweeps the board and the lines fade, like rewriting it by hand in a hurry |
| `scenes[].props.stations[].screen.messages` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=chat` | Messages that pile up faster and faster |
| `scenes[].props.stations[].screen.messages[].name` | string | yes |  |  | `kind=chat` |  |
| `scenes[].props.stations[].screen.messages[].text` | string | yes |  |  | `kind=chat` |  |
| `scenes[].props.stations[].screen.unread` | string | no |  |  | `kind=chat` | Unread counter that climbs on the corner, for example ×29 |
| `scenes[].props.stations[].screen.large` | boolean | no |  |  | `kind=chat` | Bigger bubbles for a short conversation the viewer has to read, for example the message to one client |
| `scenes[].props.stations[].screen.change` | object | no |  |  | `kind=prices`, `kind=price-edit` | A line whose price is replaced with a sparkle when a phone of the scene publishes (or halfway through the scene) |
| `scenes[].props.stations[].screen.change.row` | integer (min 0, max 5) | yes |  |  | `kind=prices`, `kind=price-edit` | Index of the line whose price changes |
| `scenes[].props.stations[].screen.change.to` | string | yes |  |  | `kind=prices`, `kind=price-edit` | New price, for example $13.500 |
| `scenes[].props.stations[].screen.before` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=before-after` | Chalk lines of the old board |
| `scenes[].props.stations[].screen.before[].text` | string | yes |  |  | `kind=before-after` |  |
| `scenes[].props.stations[].screen.before[].detail` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.stations[].screen.before[].icon` | enum | no | `coffee`, `croissant`, `toast`, `salad`, `milanesa`, `cake`, `juice`, `pizza`, `burger`, `pasta`, `icecream` |  | `kind=before-after` | Illustration drawn next to the item; omit it and the studio picks one from the words (café, medialunas, tostado, ensalada, milanesa, torta, jugo, pizza, hamburguesa, pasta, helado) |
| `scenes[].props.stations[].screen.beforeLabel` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.stations[].screen.afterLabel` | string | no |  |  | `kind=before-after` |  |
| `scenes[].props.stations[].screen.text` | string | no |  |  | `kind=stale` | Faded words on an outdated screen, for example Contenido viejo |
| `scenes[].props.stations[].screen.heading` | string | no |  |  | `kind=ficha` | App section on top, for example Fichas or Órdenes de servicio; Fichas when omitted |
| `scenes[].props.stations[].screen.grid` | string | no |  |  | `kind=ficha` | Word over the eye column of the grid, for example Lejos or Cerca; Lejos when omitted |
| `scenes[].props.stations[].screen.rows[].eye` | string | yes |  |  | `kind=ficha` | Eye of the row, for example OD or OI |
| `scenes[].props.stations[].screen.rows[].sph` | string | yes |  |  | `kind=ficha` | Sphere as written, for example -1,25 |
| `scenes[].props.stations[].screen.rows[].cyl` | string | yes |  |  | `kind=ficha` | Cylinder as written, for example -0,50 |
| `scenes[].props.stations[].screen.rows[].axis` | string | yes |  |  | `kind=ficha` | Axis as written, for example 90° |
| `scenes[].props.stations[].screen.add` | string | no |  |  | `kind=ficha` | Near addition shown as a pill under the grid, for example +2,00 |
| `scenes[].props.stations[].screen.fields` | object[] (minItems 1, maxItems 3) | no |  |  | `kind=ficha` | Cards that appear after the grid, for example Armazón, Cristal, Historial |
| `scenes[].props.stations[].screen.fields[].label` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.stations[].screen.fields[].value` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.stations[].screen.status` | object | no |  |  | `kind=ficha` | Status pill that changes near the end, for example En taller to Listo para retirar |
| `scenes[].props.stations[].screen.status.from` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.stations[].screen.status.to` | string | yes |  |  | `kind=ficha` |  |
| `scenes[].props.stations[].screen.filled` | boolean | no |  |  | `kind=ficha` | The ficha is already complete when the scene starts: only the status and the button play |
| `scenes[].props.stations[].screen.file` | string | no |  |  | `kind=code`, `kind=diff` | File name on the editor tab, for example auth.ts |
| `scenes[].props.stations[].screen.language` | string | no |  |  | `kind=code` | Language on the status bar, for example TypeScript or Python; python, sh and yaml color # comments |
| `scenes[].props.stations[].screen.lines` | string (maxLength 64)[] (minItems 1, maxItems 14) / object[] (minItems 2, maxItems 10) | yes |  |  | `kind=code`, `kind=diff` | Source lines, indented with spaces; keep them under 40 characters so they read on a phone |
| `scenes[].props.stations[].screen.highlight` | integer (min 0, max 13) | no |  |  | `kind=code` | Index of the line that lights up with an accent band once the code is written |
| `scenes[].props.stations[].screen.typing` | boolean | no |  |  | `kind=code` | The lines are typed character by character (default true); false shows the file already written |
| `scenes[].props.stations[].screen.commands` | object[] (minItems 1, maxItems 4) | yes |  |  | `kind=terminal` | Commands typed one after another, each followed by its output; the terminal scrolls smoothly |
| `scenes[].props.stations[].screen.commands[].run` | string (maxLength 48) | yes |  |  | `kind=terminal` | Command typed after the prompt, for example pnpm test |
| `scenes[].props.stations[].screen.commands[].output` | string (maxLength 48)[] (maxItems 6) | no |  |  | `kind=terminal` | Lines printed after the command; lines with ✓, pass or listo turn green, ✗, fail or error red, warn amber |
| `scenes[].props.stations[].screen.name` | string | no |  |  | `kind=agent` | Name of the agent on the header, for example Claude or Agente |
| `scenes[].props.stations[].screen.steps` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=agent` | Steps the agent runs in order: each spins, then gets a green check |
| `scenes[].props.stations[].screen.steps[].text` | string (maxLength 40) | yes |  |  | `kind=agent` | What the agent does, for example Lee 4 archivos or Corre los tests |
| `scenes[].props.stations[].screen.steps[].detail` | string (maxLength 16) | no |  |  | `kind=agent` | Result shown in green when the step ends, for example 12/12 or #128 |
| `scenes[].props.stations[].screen.steps[].tool` | enum | no | `read`, `edit`, `test`, `run`, `search`, `pr`, `deploy` |  | `kind=agent` | Tag of the step (leer, editar, tests, terminal, buscar, git, deploy); inferred from the text when omitted |
| `scenes[].props.stations[].screen.number` | string | no |  |  | `kind=diff` | Number of the pull request, for example #128 |
| `scenes[].props.stations[].screen.branch` | string | no |  |  | `kind=diff` | Branch merged into main, for example feat/login-google |
| `scenes[].props.stations[].screen.repo` | string | no |  |  | `kind=diff` | Window title, for example mi-app · Pull request |
| `scenes[].props.stations[].screen.lines[].text` | string (maxLength 64) | yes |  |  | `kind=diff` |  |
| `scenes[].props.stations[].screen.lines[].change` | enum | no | `add`, `remove` |  | `kind=diff` | add (green, +) or remove (red, −); omit for an unchanged line |
| `scenes[].props.stations[].screen.checks` | string | no |  |  | `kind=diff` | Green line before the button; Todos los checks pasaron when omitted |
| `scenes[].props.stations[].screen.stages` | object[] (minItems 2, maxItems 6) | yes |  |  | `kind=pipeline` | Stages that go from queued to running (amber) to passed (green) one after another |
| `scenes[].props.stations[].screen.stages[].name` | string (maxLength 18) | yes |  |  | `kind=pipeline` | Stage name, for example Tests |
| `scenes[].props.stations[].screen.stages[].detail` | string (maxLength 16) | no |  |  | `kind=pipeline` | Small line under the name, for example 42 s |
| `scenes[].props.stations[].screen.fail` | integer (min 0, max 5) | no |  |  | `kind=pipeline` | Index of the stage that fails in red and stops the rest: the pain before the fix |
| `scenes[].props.people` | object | no |  |  | `kind=world3d` | People in the set; omit for a scene with no people |
| `scenes[].props.people.count` | integer (min 1, max 6) | yes |  |  | `kind=world3d` |  |
| `scenes[].props.people.action` | enum | yes | `wait`, `look-phone`, `turn`, `celebrate` |  | `kind=world3d` | wait (they stand looking at the main object, breathing and swaying), look-phone (one of them checks the phone until the screen changes), turn (one turns the head as if asking), celebrate (they raise their arms when the screen changes) |
