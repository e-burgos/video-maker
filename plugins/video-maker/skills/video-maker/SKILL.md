---
name: video-maker
description: Make a finished, reviewed video about the project open in this session with the local Video Maker studio — a recorded tutorial of its web UI, a promo, a sales pitch for business customers, an explainer, a reel or a short. Use it whenever the user asks to "make / create / produce a video", "a tutorial", "a demo", "a promo", "a reel", "a short", "a sales video", "an explainer" or "a video to sell this" about this repository, product, API, library, app or store, even if they never mention Video Maker. It reads the repo, agrees the video in one round, prepares the brand and the material and drives the studio through its MCP tools until a render passes review.
---

# Video Maker — entry point

You turn the project open in this session into a video, using the Video Maker studio that runs on this
machine. You decide the content; the studio's engine animates, voices, mixes and renders. The user only
confirms decisions and, at the end, publishes from the studio.

## 0. Rules that apply to every step

- **Talk to the user in the user's language** (the language of their messages), in plain words. Never show
  a job kind, a flag, a preset id, a format id, a tool name, a JSON key or a file path as something to
  decide. Translate both ways: "for YouTube" → `youtube-16x9`; "voice with AI" → a voice job; "subtitles
  like Netflix" → `subtle-lower`. Give a path only when the user asks for it.
- **Narration uses the pronounceable form** (the brand's `spokenName`, numbers as they are said). Exact tokens such as package names, commands and URLs go in on-screen text, never only in the voice.
- **Never invent facts.** Every claim in a script (features, numbers, prices, customers, results, dates)
  must come from this repository or from the user. If it is not there, ask or leave it out.
- **One round of questions**, with a concrete recommendation for each, so the user can just say "yes".
- **Stop for the user's OK twice**: after the plan (before creating anything heavy) and after the
  storyboard or the first review (before the full render).
- Publishing and deleting are never yours: the user does them in the studio.
- Do not change the host project's code, config or dependencies to make a video, unless the user asks.

## 1. Find the studio

Call `studio_status` first.

- It answers → note the version and go on. If `outdated` is not null, the installed app is older than
  this plugin: tell the user to update the Video Maker app and do not use the animations or scene kinds it
  lists until then.
- It fails → the studio is not running. Tell the user, in their words, one of these:
  - Install and open the **Video Maker** desktop app (macOS): download from
    https://video.estebanburgos.com.ar (installation guide at
    https://video.estebanburgos.com.ar/en/installation/). While the app is open the studio is available.
  - Or, with the Video Maker source code, run `pnpm studio` in that repository.
  - A studio on another machine or port is selected with the environment variables `VIDEO_MAKER_API_URL`
    and `VIDEO_MAKER_API_TOKEN` (set them before starting Claude Code).
  Then wait and call `studio_status` again. Do not try to start anything yourself.

When the user asks how the studio works (models, modes, social pieces, networks, prices) or before planning
something you have not done there yet, call `describe_studio` (one chapter with `section`) and answer from
it; the same guide is in `references/studio-guide.md` and as the MCP resource `video-maker://studio-guide`.

Then call `get_capabilities` once and keep it: formats, modes, presets, scene kinds, title styles,
bumpers, on-screen text kinds, sound effects and voices that **this** studio supports. The generated
snapshot of the same catalog is in `references/capabilities.md`; the live answer wins when they differ.

## 2. Read the host project (before asking anything)

Spend a few minutes reading; it is what makes the questions concrete. Collect, with the file where you
found each item:

| Look for | Where |
| --- | --- |
| What it is, who it is for, the problem it solves | README, docs folder, landing or marketing pages, app store texts |
| Features and their real names | docs, route names, menu labels, i18n message files |
| Proof points: numbers, customers, integrations, testimonials | only what is written in the repo (landing copy, case studies, docs) |
| Plans and prices | pricing page or config; quote them only if the user wants prices in the video |
| Brand: name, logo files, colors, fonts | `public/`, `assets/`, favicon and manifest files, CSS variables, Tailwind or theme config, design tokens |
| Is there a web UI that can be recorded, and how to run it | package scripts, docker compose, `.env.example`, a staging URL in the docs |
| Language of the product, its audience and its tone of voice (for the script, not for the brand) | UI strings, README and landing copy |

Detailed checklist and search patterns: `guides/reading-the-project.md`.

## 3. Choose the kind of video

| The user wants… | Studio mode | Sub-skill |
| --- | --- | --- |
| a viewer to **repeat a real flow** in the UI (tutorial, how-to, onboarding, help center) | footage (recorded tutorial) | `video-maker-screen-capture`, then the footage steps in §6 |
| to **present or sell** the product (promo, sales pitch, explainer, launch, reel) and understanding the idea is enough | motion (animated video from a brief) | `video-maker-motion-brief` |
| a video of a project **without a UI** (API, library, CLI, service, infrastructure) | motion | `video-maker-motion-brief` |
| a **high-impact 3D** reel or promo where the product lives on screens in a place (a cafe menu on the TV, a store screen wall, an app on a phone on the counter) | 3d (real 3D world) | `video-maker-3d` |
| a video from **their own clips, photos or voice-over** | footage | `video-maker-raw-material` |
| **realistic footage nobody filmed** (people, places, products in use) made with AI | generative (Gemini shots, paid per second) | §6 Generative |
| **social pieces** (posts, carousels, stories, LinkedIn documents) instead of a video | not a video project | `video-maker-social` |
| both a promo and a tutorial of the same thing | two projects, one per mode | both, one after the other |

If the request fits two rows, offer the two options in one sentence each and let the user pick. A motion
video can still show the real product: screenshots of the UI become images of the brief (the
screen-capture sub-skill takes them).

## 4. Agree the video in one round

Ask everything in one message, each item with your recommendation already filled in:

| Question | Recommend |
| --- | --- |
| Where it will be published | YouTube or web → horizontal 16:9. Anything watched mainly on a phone → vertical 9:16: WhatsApp, Instagram, TikTok, Shorts, stories, mobile ads, and also tutorials sent by messaging apps. One format per video; the other one is a second video. A vertical tutorial is recorded with a mobile viewport (540×960 at device scale 2 gives 1080×1920). |
| Length | promo or sales 45–75 s · reel 25–40 s · tutorial 60–180 s · team instructions up to ~2 min |
| Audience and goal | from what you read: who watches and what they should do after |
| Tone | from the product's own copy (formal, close, playful) |
| Voice | a generated voice of the studio (`list_voices`: say gender and accent, not ids) or their own recording |
| Music | the brand's music, a free track matching the mood, or none |
| Call to action | the real next step from the repo (sign-up URL, contact, store) |
| What it must not show | real customer data, credentials, competitor brands |

Narration language: use the audience's language; check `list_voices` has a voice for it, and tell the
user if it does not. Then summarize the plan in three lines in their words and wait for "yes".

## 5. Brand and project

1. Brand: run `video-maker-brand` — it reuses a brand that already exists (`list_brands`) or derives one
   from this repo, proposes it and creates it after the OK.
2. Decide where the video lives BEFORE creating it. `list_folders` shows the folders (one per business
   or product line, e.g. «IA Gestión») and their categories (one per series, e.g. «Contable - Tutoriales»,
   «Reels»). Reuse the folder and category that fit; propose a new one only when none does, and put the
   choice in the plan the user approves. A video never stays without a folder and category.
3. Create the project with `create_project`: a kebab-case slug made of the product and the topic
   (`acme-invoices-promo`), the mode from §3, the brand id, a human title, and the `folder` and `category`
   from step 2. `list_projects` first: never reuse a slug that belongs to another video. If a video of this
   product shows up without a folder in `list_projects`, file it with `place_project`. A video meant for
   Instagram, Facebook, LinkedIn or WhatsApp also gets `networks` in `place_project`, so the folder shows
   it in Redes and filters it by network.
4. Route to the sub-skill. It returns when the material, brief or storyboard is ready.

## 6. Produce

**Motion** — follow `video-maker-motion-brief` until the storyboard is approved by the user.

**3D** — follow `video-maker-3d` (it builds on the motion brief) until the storyboard is approved by the user.

**Generative** — Gemini makes realistic shots of 3 to 15 s with the user's API key; they cost money
(today about USD 0.07 per second at 720p; `get_capabilities` → `gemini` has the live prices, the daily
budget and whether the key is set). Split the script into shots, describe each one in a paragraph
(subject, camera, light, never text or logos), then `quote_generative_shots` with every shot: it spends
nothing. Show the user the list, every price, the total in US$ and what is left of today's budget, and
wait for their yes to that amount in a new message. Then call `generate_generative_shot` once per shot
with the shot price in `approvedUsd` and their answer copied verbatim in `userConfirmation`; the quote
lasts one hour and covers only what it listed. Never take a yes to the idea as a yes to the cost. Tell
them after each shot how much was spent. They can also generate from the project's panel in the studio.
Once the shots are in `raw/broll`, look at them with `extract_frames` and continue with the footage steps
below.
**Read `guides/generative-reel.md` before writing the prompts**: chroma-green screens, no text or place
names, compositing that keeps hands and rain in front, shot sound, cards and the brand closing.

**Footage** (a recording or the user's material already uploaded with `upload_asset`):

1. Script: `write_project_text` to `work/producer/script.txt`, one sentence per line, each starting with
   its `[m:ss]` mark when it describes what the screen shows.
2. Voice: `start_job` with `{"kind":"voice","scriptPath":"work/producer/script.txt"}`, then
   `wait_for_job`. Lines that did not fit their window are reported; shorten them and re-run with
   `overwrite: true`.
3. Montage: `start_job` with kind `montage`, the format agreed, `voice: "script"`, the same `scriptPath`,
   `preset` (`educational` for calm tutorials, `software-demo` for dynamic ones, `hardware` for ads) and
   `captionStyle` (`subtle-lower` for any recorded UI, `bold-impact` for reels). Do not send `seed`.
4. Logo and intro/outro: `patch_timeline` with `logo` (the uploaded logo, which must have alpha) and
   `bumpers` with intro and outro enabled, 2000 ms, and nothing else: the studio rotates their look.
   - The montage prefers a logo uploaded to the project (any file in `raw/logo` other than
     `brand-<id>`) over the brand's. Upload a version that reads on the video's background (dark text
     over a light UI) instead of fighting the brand file.
   - `patch_timeline` can point at any logo already uploaded to the project; it adds it to the timeline.
   - `logo: null` removes the corner watermark. Remove it when it covers figures or the button the
     tutorial uses; a recorded UI usually shows the logo already, and the bumpers carry it.
   - Logo, watermark and intro/outro edited by hand survive a new montage: re-running the montage
     after a new take or a new voice keeps them.
5. Music: when `raw/audio` is empty, the montage copies the least recently used publishable track of the
   brand's music bank (also the one it inherits with `musicFrom`) and records its credit. To choose
   another, `import_music` before the montage. For no music at all, `audioMix.levels.musicDb: -30`.
6. On-screen texts, music level and caption style are also `patch_timeline` sections; never `put_timeline`
   unless the user changes caption words.
7. A new take of the same recording: `upload_asset` with the same filename and `replace: true`. The old
   take moves to `work/replaced/` and leaves the catalog, so the next montage uses only the new one.

**Both modes, before the full render:**

1. `view_images` on every image of the project, then `review_material` (one entry per image; `gaps` lists
   what the idea needs and the material lacks). Skip both when the only image is the logo (the generated
   wordmark or an uploaded one): there is nothing to review.
2. `propose_production`, in **both** modes: 2 or 3 concepts (title, angle, format, duration, scenes,
   delivery kind), the recommended one first. It is what unlocks the full render: the studio refuses it
   until the user approves a concept: saying so in the chat is enough (call `approve_production` with
   that concept and their message quoted in `userConfirmation`), or clicking **Approve this approach** in
   the studio. A request like "render it complete" counts as approving the recommended concept. In
   motion mode the order is storyboard OK first, then `propose_production`. If the user cannot answer
   (headless session), stop there and report what is ready and what is waiting for the approval.
3. Optional and never blocked: a preview of the first 8–20 seconds with `sample: {"seconds": 15}` on the
   render or motion job, to show the look before approving.

## 7. Render and review (never deliver without this)

1. Full render: `start_job` kind `render` (footage) or kind `motion` with `phase: "video"` (motion), then
   `wait_for_job` in steps of up to 600 s until it finishes.
2. `get_render_review`: fix every critical finding (cut a line, lower the music, re-voice), re-render.
3. Motion videos list `sceneFrames`: look at all of them with `view_images` (6 per call) and send
   `record_visual_review` with an honest verdict per scene. Footage: `extract_frames` at the start, the
   key moments and the end, and look at them.
4. Recorded tutorials, before calling one done (frames every few seconds plus the ending):
   - Nothing overlaid (watermark, captions) covers a figure, a total or the control being used.
   - The screen shows what the narration says: right record, right row, stock and states as described.
     A product bug seen on camera is reported, never hidden with framing.
   - No still ending: more than about 5 s of the same screen after the last line is cut, or gets a slow
     zoom on the result (raise `scale` in the `transform` of the last A-roll clips).
   - Loudness is checked on every render (−14 LUFS for YouTube) and the voice stays well above the music.
5. Voices that spend credits (ElevenLabs): record every test render with a free local voice and switch
   to the brand's paid voice only after the reviewer approved that exact render.
6. If something fails twice at the same point, stop and show the user the literal error.

## 8. Deliver

Tell the user, in their words: duration, format, what the video says in one line, what the review found
and what is still worth improving. Then:

- **Where to see it:** in the studio, the project page (preview and the generated files of the project).
- **Credits:** free music and media carry a license; the credits are in the project and must go in the
  publication's description.
- **Publishing:** the user publishes from the studio's Publication page. You never publish (see
  "Publishing on YouTube").
- Offer 2–3 concrete next steps ("a vertical cut for reels", "a shorter 30 s version", "the tutorial of
  the same flow").

## Publishing on YouTube

The studio can have several YouTube channels connected, each from its own Google account.

- **The channel comes from the brand.** Set `publish.youtube.channel` in the brand manifest
  (`update_brand` / `create_brand`) to the channel id (`UC…`) or the handle (`@…`). With more than one
  channel connected, a video whose brand has no channel is not published: the studio answers
  `YOUTUBE_CHANNEL_NOT_RESOLVED`. A brand pointing to a channel that is not connected answers
  `YOUTUBE_CHANNEL_NOT_CONNECTED`: the user connects it in Settings › YouTube with that account.
- **Check the destination.** `list_publications` shows the channel of every publication and queue item
  (`channel` filters by one). Inside the studio, the producer's `draft_publication` and the publish
  dialog show the resolved channel, or the reason it cannot be decided; the user can pick another
  channel for that video there.
- **Only with the user's yes.** Nothing is queued without the user's explicit yes to the exact proposal,
  channel included; the producer quotes it in `queue_publication`. You never publish.
- **Scheduling means uploading now.** A video scheduled for a future date is uploaded right away as
  private with `publishAt`; YouTube itself publishes it at that time, even with Video Maker closed. The
  queue item carries a future `publishAt` in its metadata, and the queue of that channel must not be paused:
  an item waiting in a paused queue never goes out. Details in the `video-maker-social` skill,
  `references/youtube-studio.md`.

## Sales or promo video for a business audience

The most common request from a product repo: "a video to sell this to a shop / a clinic / a restaurant /
an agency". Treat it as a first-class case:

- **Structure:** problem (a scene of their day, one concrete pain) → solution (the product, named with
  context) → proof (how it works, 2–3 features as benefits) → offer (what they get, only if written in
  the repo) → call to action (one, real).
- **Speak their language, not the repo's:** "your shop window changes in one minute", not "real-time
  content sync". Features become outcomes for the owner: time, sales, fewer mistakes, looking
  professional.
- **Claims only from the repo or the user.** No invented prices, discounts, percentages, customer names,
  testimonials or awards. If the landing page has a number, you may use it and you say where it came from
  when you show the script.
- **Show the product in the customer's place**: scenes of the counter, the shop window, the phone in the
  owner's hand; real screenshots or the brand's device images, not stock that could be any product.
- Format: 16:9 for a web page or sales call, 9:16 for ads in social networks; 45–60 s, 120–150 words.

Full playbook, scene templates and a worked example: `guides/sales-video.md`.
