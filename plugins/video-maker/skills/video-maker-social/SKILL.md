---
name: video-maker-social
description: Create, review, approve and plan social media pieces (Instagram feed, carousel and story; Facebook feed, multi-photo and story; LinkedIn image and PDF document) with Video Maker, and load the approved plan into Meta Business Suite and LinkedIn from the user's Chrome. Use it when the user asks for posts, carousels, stories or LinkedIn documents for a brand, for a content calendar or publication plan, or to schedule pieces or videos in Instagram, Facebook or LinkedIn.
---

# Video Maker social pieces and planner

Video Maker designs the pieces with the brand of the project, keeps one planner per brand (social pieces
next to that brand's YouTube videos) and hands each approved item to the network's own scheduler. It never
publishes by itself and it never stores passwords or tokens.

Talk to the user in their language. Show pieces as images, never as JSON.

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
   control (the brand colors are CSS variables and the brand logo footer is added). A design already
   finished elsewhere goes in as an `image` slide with its local path: it is uploaded and shown full bleed,
   without the footer, so export it at the format size.
3. Copy rules: hook in the first line of the caption, no prices, no links in the LinkedIn post body (the
   link goes in the first comment), hashtags within the format limit.
4. `create_social_piece`, then `render_social_piece`: it returns the slides as images. Look at every
   image: text inside the frame, readable contrast, logo visible, nothing cut. Fix with
   `patch_social_piece` (only the slide or text that changes) and render again.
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
3. Check in the network's calendar that the post is there at the right day and time, then
   `confirm_social_scheduled`.

Never press "Publish now" or "Post". Never edit, move or delete posts you did not create in this task. If
something fails (upload, date picker, text), stop, leave the item as planned and tell the user what failed.

An item marked `outOfSync` changed after it was scheduled in the network: edit or recreate that post in the
network (ask the user first), then confirm it again. When a post is live, record its URL with
`update_social_schedule_item` (status `published`).
