---
name: video-maker-social
description: Create, review, approve and plan social media pieces (Instagram feed, carousel and story; Facebook feed, multi-photo and story; LinkedIn image and PDF document) with Video Maker, and load the approved plan into Meta Business Suite and LinkedIn from the user's Chrome. Use it when the user asks for posts, carousels, stories or LinkedIn documents for a brand, for a content calendar or publication plan, to schedule pieces or videos in Instagram, Facebook or LinkedIn, to plan the weekly rhythm of a brand with briefs, to sync briefs with an external sales-plan artifact, or to build or maintain a publication plan inside a Claude artifact (previews, space, monthly cleanup).
---

# Video Maker social pieces and planner

Video Maker designs the pieces with the brand of the project, keeps one planner per brand (social pieces
next to that brand's YouTube videos) and hands each approved item to the network's own scheduler. It never
publishes by itself and it never stores passwords or tokens.

Talk to the user in their language. Show pieces as images, never as JSON.

## 0. Brand rules, briefs and weekly rhythm

**Reel length:** 30 s is the target; up to 40 s is accepted when the story needs it (the brand's `social.reels.maxSeconds` is 40). Reels are never trimmed just to reach 30 s: if a reel runs 30–40 s and works, it ships as is. Over 40 s, tighten pauses or lines.

Every brand keeps its social rules in `brand.json` → `social` (`get_brand` shows them): slogan, WhatsApp
and its wa.me link, closing, `social.rules.never` (phrases the brand never uses), `social.rules.noPromise`,
`social.rules.notes`, reel rules (`reels`: length, structure, voice, visuals), UTM, `crossPost` (for example
everything on Instagram also goes to Facebook), `weeklyTargets` per network (with `videos`, how many of that total must be reels or videos) and `publishFrom` (a line that
does not publish before that date). Read them before writing any brief, script or caption, and apply them
without the user having to repeat them. All pieces of every brand are produced with AI in Video Maker
(images, video, motion, voice and music): never add a rule against AI images. WhatsApp is the destination
of every closing, not a network where statuses are published.

A **brief** is the planning card of one piece: brand, format (`reel`, `video`, `carousel`, `post`, `story`,
`short`), networks, audience, pain, hook, scenes, closing, caption, A/B titles, the request for the AI,
attachments, author, desired date, stage (`idea` or `script-ready`) and casting (`terminado`, `finalista`,
`prueba-de-concepto`, `descartado`). Tools: `list_social_briefs`, `create_social_brief`,
`update_social_brief`, `delete_social_brief`.

- When production starts, link the brief to what produces it: `update_social_brief` with `pieceId` (a
  carousel or post) or `videoSlug` (a reel, short or video project).
- Its status is computed, never typed: Idea → Guion listo → En producción (linked) → Aprobada (piece
  approved or video rendered) → Programada (schedule item confirmed) → Publicada (URL recorded).
- `get_social_rhythm` gives, for a week, scheduled vs target per brand and network. When planning a week,
  fill what is missing first and say what still falls short.
- `schedule_social_item` on a network that has a `crossPost` rule also creates the twin item (for example
  Facebook at the same time) and reports it as `crossPosted`. Load both in Business Suite.

## 1. Accounts (once per business)

1. `list_social_connections`. Accounts are shared: several brands of the same business (for example the
   four lines of one company) use the same Instagram, Facebook and LinkedIn.
2. Missing one? Ask the user for the data and `create_social_connection`:
   - Instagram and Facebook: method `business-suite`, with the Business Suite portfolio id (`businessId`)
     and the asset id of the page or profile (`assetId`), both visible in the Business Suite URL.
   - LinkedIn company page: method `linkedin-page` with `pageUrl` (the `/admin/` URL of the page).
   - LinkedIn personal profile: method `linkedin-profile` with `profileUrl`.
3. `link_brand_social` for every brand that publishes with it.

## 2. Design a piece

1. `list_social_formats` and pick the format: Instagram feed 4:5, carousel 2-10 slides 4:5, story 9:16
   (250 px safe area top and bottom, no caption), Facebook feed and multi-photo, LinkedIn image (JPG of
   300 KB or less) and LinkedIn document (PDF, 2-20 pages).
2. Every slide explains its idea with a visual, never a block of text over an empty background. One idea
   per slide. Template slides (`cover`, `statement`, `list`, `cta`) are quick; an `html` slide gives full
   control (the brand colors are CSS variables and the brand logo footer is added; the template classes
   such as `cta` or `title` do not reach it, so its own CSS rules). A design already
   finished elsewhere goes in as an `image` slide with its local path: it is uploaded and shown full bleed,
   without the footer, so export it at the format size.
3. Copy rules: hook in the first line of the caption, no prices, no links in the LinkedIn post body (the
   link goes in the first comment), hashtags within the format limit.
4. `create_social_piece`, then `render_social_piece`: it returns the slides as images. Look at every
   image: text inside the frame, readable contrast, logo visible, nothing cut. Fix with
   `patch_social_piece` (only the slide or text that changes; to swap the picture of an `image` slide,
   send `slideChanges: [{index, changes: {path}}]` with the new local file) and render again.
5. Show the images and the caption to the user and ask for approval of that exact version.
6. Only after the user's explicit yes in the chat: `approve_social_piece` quoting that message. Any later
   change drops the approval.

## 3. Plan

1. `schedule_social_item` for each approved piece, or for a rendered video (`video` with project slug,
   file and network), at the date and time the user agreed. Times are Buenos Aires local time.
2. `list_social_schedule` to show the plan of a brand by week or month, together with its YouTube
   publications. Move or cancel with `update_social_schedule_item`.
3. The user sees and edits the same plan in the studio (Social and Planner pages).
4. A video made for a network other than YouTube (a 9:16 reel for Instagram and Facebook, for example)
   gets its target networks with `place_project` (`networks`) as soon as it is made, even before it is
   scheduled. It then shows up as a card next to the pieces in the folder Redes tab, and both Redes and
   Videos filter it by network. Networks where the video is in the schedule count on their own.

## 4. Load the plan into the networks (Chrome)

Only when the user asks to schedule now. Use the Claude in Chrome tools, loading them in one ToolSearch
call. The user must already be signed in to Meta Business Suite and LinkedIn in that Chrome.

For each item with `ready: true`, in date order:

1. `get_social_handoff`: where to open, local date and time, post type, final text with hashtags, first
   comment, alt text and the absolute paths of the files.
2. Follow the recipe of the network:
   - Instagram and Facebook: `references/meta-business-suite.md`.
   - LinkedIn: `references/linkedin.md`.
   - YouTube: it is not loaded by hand; it is uploaded scheduled through the studio queue and checked in
     YouTube Studio, switching channel from the avatar: `references/youtube-studio.md`.
3. Check in the network's calendar that the post is there at the right day and time, then
   `confirm_social_scheduled`.

Never press "Publish now" or "Post". Never edit, move or delete posts you did not create in this task. If
something fails (upload, date picker, text), stop, leave the item as planned and tell the user what failed.

An item marked `outOfSync` changed after it was scheduled in the network: edit or recreate that post in the
network (ask the user first), then confirm it again. When a post is live, record its URL with
`update_social_schedule_item` (status `published`).

## 5. Plan inside a Claude artifact

**Every brand whose plan lives in an artifact works the same way:** compressed previews of videos and images go in the
artifact, each published piece keeps its links, and once a quarter has passed the files of the oldest month are deleted
every month, with the user's yes, leaving the links. Read `references/plan-in-artifact.md` before uploading a file to a
plan, cleaning it up or creating a new one.

### Sync with the sales plan

Some businesses plan their pieces in a shared Claude artifact (a sales plan whose `piezas` collection is
written by the commercial team). Video Maker is the source of truth from production on; the artifact only
owns the brief.

1. Read the collection with the artifact tools (`db_list` on `piezas`) and pass the raw records to
   `import_social_briefs`. Each record's `ml` (or `marca` + `linea`) is matched against
   `social.planLabel`; records that do not match come back in `skipped` with the reason. Import never
   touches the links to pieces or videos.
2. `export_social_briefs` returns, per artifact id, `est`, `fecha`, `vm`, `pub` and `cast` as the studio
   computes them.
3. Writing those values back to the artifact is visible to the other people who share it: show the user
   what changes and write it only after their explicit yes in the chat, touching only those five fields.
   Attachments follow `references/plan-in-artifact.md`.
