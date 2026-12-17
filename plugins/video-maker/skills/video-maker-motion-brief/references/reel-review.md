# Short reels with real product screens: material, scenes and review

Generic rules learned producing vertical reels (30 s target, up to 40 s; never trimmed just to hit 30 s) of a web app. Brand rules (colors, voice, contacts, prices)
belong to the brand's own skill, not here.

## Material from existing recordings

1. Find each moment in a recorded tutorial (`raw/aroll/*.mp4`); the `[m:ss]` marks of its script point at it.
2. `scripts/contact-sheet.sh <aroll.mp4> <dir> <sec...>` → full-size PNGs + `sheet.jpg`. Drop frames caught in a
   transition (half-open modals, blur).
3. Redact what must not show: localhost or development URLs, real emails or phones, tokens, customer names.
   `scripts/redact-zone.sh img x y w h`, then check a crop of the result.
4. Copy the PNGs with descriptive ASCII names to the project images, then `view_images` and `review_material`
   (mark risky ones `doubtful` and say why).

## Scene choice

| To show | Use | Avoid |
| --- | --- | --- |
| A real app screen | `ui-walkthrough` with `frame: "browser"`, measured `boxes` and `highlight`/`click` steps with a `cue` | `feature`/`step`/`gallery` with a 16:9 capture: it gets cropped |
| Small text inside the capture | an extra `zoom` step on a small box (≈ 0.25–0.4 wide) | huge boxes (they do not zoom) |
| Content changed from a phone | `remote-update`, or a `phone` visual with `status` or `promo` screens | `type: "list"` (draws wifi icons on every row) |
| Analytics | `ui-walkthrough` over the real capture, zoomed on the cards | `dashboard`: raw numbers without format |
| A screen, a plug or the AI designing | `feature` + `visual: {kind: "animation"}` (`old-screen`, `hdmi-plug`, `ai-design`) with `labels` for the business and `motif` for its product image | cropped product photos |
| Hook | `hook` with `lines` + `screen` | lines only (empty screen) |

Measure boxes on the capture at 1280×720 and divide (x/1280, y/720). The box covers exactly what the voice names.

## Storyboard rules

- `cue` is case sensitive and must match the voice word exactly, or the element never shows.
- A zoom that lasts: put the last step's `cue` on an early word and add `direction.pauseAfterMs` 700–1000.
- Never a zoom followed by a highlight in another zone: the highlight falls off frame. One step, or highlight first
  and zoom last.
- Accent words take the brand highlight color; set `accentColor: "brand"` on a title that must stay in the brand
  gradient. A title without `accent` is valid and renders all in the text color.
- Check every `vo` against the approved script: the storyboard generator adds claims.

## Review (mandatory)

1. `get_render_review` and fix every critical finding.
2. `view_images` of every scene frame, plus `extract_frames` at 2–3 moments of each `ui-walkthrough` (start and
   after each `cue`) and one frame from the last second (the CTA button enters with its cue).
3. Per scene: understood without sound? readable on a phone? capture whole and well framed? nothing that must not
   show? highlight on what the voice names? brand colors right?
4. The project `storyboard.json` can be stale: judge the render (`script.json`, `words.json`, frames), not the file.
5. `record_visual_review` honestly on the final render.
