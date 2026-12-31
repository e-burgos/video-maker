# Planning inside a Claude artifact

General rule for **every** brand or project whose publication plan lives in a Claude artifact, existing or new.
The artifact is a preview of the plan, not an archive: compressed files while they are recent, links afterwards.

## What goes in

- **Videos:** a light copy of 1 to 3 MB with its cover image, never the final render:
  `ffmpeg -i final.mp4 -vf scale=540:-2 -c:v libx264 -preset slow -crf 29 -pix_fmt yuv420p -c:a aac -b:a 64k -movflags +faststart light.mp4`
  (for a horizontal video, `scale=960:-2`). Look at one frame: the text must still be readable.
- **Images:** optimized JPG of about 100 KB, at most 250 KB each.
- The final files stay in Video Maker. YouTube is only for publishing: do not upload a video there just to preview it.

## Space

- The artifact holds 1,074 MB and 5,000 files. Target: **150 MB per month** adding every brand; maximum 250 MB.
- After each upload measure it (`list_assets` → `usage`) and tell the user the number. Warn when a month goes over
  the target, and stop and warn when the artifact reaches half of its limit.

## Links, from day one

When a piece is published, record its link in the plan at that moment, one per network (Instagram, Facebook, LinkedIn,
YouTube). The card shows them as "Ver publicación". Stories have no lasting link: they disappear after 24 hours.

## Monthly cleanup

Once a full quarter has passed, at the start of each month the files of the **oldest month** go away: in early April,
those of December. The card stays, with its texts and its links.

1. List the pieces of that month with their files, their size and the link of each published piece.
2. Any published piece without its link? Find it and record it first. If it cannot be found, or a piece was never
   published, say so and let the user decide.
3. Show the list and wait for the user's explicit yes in the chat: deleting a file cannot be undone.
4. First replace the attachment by the link to the publication, keeping the cover; check that the card opens it; then
   delete the files, only those no other card uses.
5. Measure again and tell the user how much was freed.

## In the `piezas` collection of a sales plan

- Attachment (`adj`) of a video: `u` light copy, `p` cover, `t` `video/mp4`, `y` YouTube id when it is there, `yd`
  (YYYY-MM-DD) while it is scheduled. After the cleanup `u` is the link to the publication.
- `pub` is the link to the publication; the links of the other networks go in `nota`.
- Read a card again right before writing it and keep the fields you do not change.
- A page can play a YouTube video only through `https://www.youtube-nocookie.com/embed/<id>`, and only once it is public
  or unlisted. Instagram and images hosted elsewhere do not show: use a link and a cover.

A new plan in an artifact starts with all of this: compressed attachments, a link per network on each card and the
monthly cleanup.
