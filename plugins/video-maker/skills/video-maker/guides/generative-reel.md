# Generative reel: from Gemini shots to a finished video

What we learned producing a real 9:16 reel with Gemini shots, a screen inside the scene, ambient sound
and a brand closing. Read it before writing the shot prompts and again before compositing.

## 0. Piece type

**Reel length:** 30 s is the target; up to 40 s is accepted when the story needs it (the brand's `social.reels.maxSeconds` is 40). Reels are never trimmed just to reach 30 s: if a reel runs 30–40 s and works, it ships as is. Over 40 s, tighten pauses or lines.

A generative video carries a **piece type** that says what it is, apart from how it is made:

- `ad-spot` (Spot publicitario): sells a product or service. Open on the customer's concrete pain in the
  first 3 seconds, show the product solving it with its real flow, close on the logo, one promise and
  one call to action.
- `brand-story` (Historia de marca): who is behind the brand; a person or a place first, the brand as
  the answer near the end, calmer pace.
- `explainer` (Explicativo): one concept, step by step, every shot illustrating what the voice says.

The user sets it in Biblioteca › Montaje (`PUT /projects/:slug/piece-type`) and it shows in the video
table. The studio producer reads it and follows the matching guidance. The footage auto-montage presets
(«Tutorial de software», «Publicidad de producto»…) never apply to a generative video: running one
overwrites the timeline built with the producer, so the studio hides it there.

## 1. Prompts that do not waste credits

- One paragraph per shot: subject, action, camera (fixed or slow move), light, place. Repeat the same
  description of the person and the place in every shot for continuity.
- **No text, logos or place names** in any prompt. Gemini paints them as garbage letters (a prompt that
  said "Buenos Aires" put «Biueños» on a shop window). Describe the style of the place instead.
- **Spell out the layout** when it matters: «the door on the left, the shop window with the screen on the
  right», «one single metal shutter covering the whole front».
- **Screens are solid chroma green.** Any phone, monitor or sign that must show the product is asked as
  «a flat, evenly lit chroma-green screen, fully visible, nothing drawn on it, static camera». The real
  interface or promo is composited afterwards. Asking Gemini to draw the content gives content that
  escapes the screen and letters that do not exist.
- Ask for no dialogue when the voice-over carries the story.
- Quote, wait for the yes to the amount, generate. Look at every shot with `extract_frames` before
  composing anything; regenerate only the shots that fail, with a prompt that names the failure.

## 2. Compositing the green screens (outside the studio)

The studio has no positioned image overlays, so screen content is composed with ffmpeg and uploaded with
`upload_asset` (role `broll`) as a new file (`v2-…`, `v3-…`: never overwrite the one in the timeline).

- Measure the green area (bounding box) on a frame; check that the camera is static.
- Layers, bottom to top: the original shot → the content (app screen, promo video) placed on the box →
  the original shot again with the green made transparent. Hands, umbrellas and rain then stay in front.
- **Matte by green dominance, not by a wide colorkey.** Skin and objects over the screen catch green
  spill; `colorkey` with a similarity of 0.30 made a finger half transparent. Use
  `geq=…:a='clip((55-(g(X,Y)-max(r(X,Y),b(X,Y))))*255/40,0,255)'` with `g='min(g(X,Y),max(r(X,Y),b(X,Y)))'`
  as despill, then `erosion` and `gblur=sigma=1.2` on the alpha. For a screen behind glass
  `colorkey=<green>:0.22:0.06` plus a `despill` limited to the screen region also works.
- Green light bounces onto floors and frames: neutralize those regions with `colorchannelmixer`.
- **Rain in front of a composited screen:** take the luminance high-pass of the original green region
  (`gray − gblur(gray, 3)`, ×6), add the streams from the strip just above the screen stretched down, and
  `blend=all_mode=addition` it over the composite. Check three consecutive frames: lines that do not move
  are the screen frame, not rain; drop that source.
- Text for screens and promos: render PNGs with ImageMagick (this ffmpeg has no `drawtext`) and animate
  them with `overlay` + `fade`. Keep the content inside the screen.
- Look at every composite at the key moments (finger touching, rain, person passing) before uploading.

## 3. Sound

- Gemini shots carry ambient sound, usually quiet (−26 to −44 LUFS). Do not normalize them by hand: the
  studio measures every unmuted video clip at render time and brings it to `audioMix.videos.targetLufs`
  (−24 LUFS by default, at most +12 dB of boost so silence is not lifted into noise).
- A video clip sounds in the render only when the timeline has `muted: false` on it; the producer must
  leave it that way. The browser preview stays muted: judge the sound on the rendered file.
- **Three volume controls**, in `audioMix.levels` (dB, −30 to +6, 0 neutral, −30 silences the
  channel), applied after normalization: `voiceDb`, `musicDb` and `videosDb`. The preview plays the three
  channels at their levels, so the user tunes them by ear in Vista previa › Volumen, saves and renders; or
  asks the producer («bajá la voz 3 dB»), who sends them with `patch_timeline`. The master is normalized
  afterwards, so the levels change the balance between channels, not the final loudness. Never move
  `voice.integratedLufs` to change the voice, and never rely on the music clip's `gainDb` when the
  timeline has ducking automation: it is ignored; use `musicDb`.
- Calm stories want a calm track and a low bed. Offer the user a few candidates as 20 s samples at the
  same loudness before choosing.
- Measure the mix by sections (`ebur128`, and a `highpass=f=2500` pass to hear rain and shutters).

## 4. On-screen text and branding

- Few cards, only for what the image and voice do not already say. In 9:16 use `lower-third` with the
  `accent-bar` variant, bottom-left; the studio wraps them in two lines.
- No small corner logo on a reel: it is unreadable and competes with the account name.
- A logo over the last shot: composite the transparent logo with a soft shadow and check that every
  line of it (the small subtitle too) reads over that background.
- Use the brand's current logo; ask the brand's own project which file is the official one.

## 5. Closing like the motion videos

1. Create a motion project with the same brand and a storyboard of two scenes, `brand-reveal` and `cta`
   (offer as `tagline`, the contact as `button` and `url`), with `voice` set to a free voice.
2. Render it as a `sample` (no proposal needed), then cut from the first frame where only the `cta`
   logo is visible: the previous scene leaks about half a second; check the frames.
3. Upload the cut as `broll`, put it last with `muted: true`, and let the reel's own voice say the closing
   line over it. No white logo bumper on top of it.

## 6. Order of work

1. Test everything with the free voice; switch to the brand's paid voice only when the user says so.
2. Ask the producer for each change in the studio chat, one message per round, naming the exact files.
3. After each render: review JSON, a frame sheet of every shot and the section loudness, then show the
   user the video. A change of length against the approved proposal fails the review: ask the user.
