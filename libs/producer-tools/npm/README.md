# @e-burgos/video-maker-mcp

MCP server for [Video Maker](https://github.com/e-burgos/video-maker). It talks to a studio running on your machine: the Video Maker desktop app, or `pnpm studio` in the video-maker repository.

```
npx -y @e-burgos/video-maker-mcp
```

## How it finds the studio

1. `VIDEO_MAKER_API_URL` (and `VIDEO_MAKER_API_TOKEN` when the studio needs one) forces a studio.
2. Otherwise it reads `~/.video-maker/studio.desktop.json`, then `~/.video-maker/studio.dev.json` (`VIDEO_MAKER_HOME` changes the folder), skips stale files and checks `GET /health`.

If none answers, tools fail with a message asking to open the Video Maker app or run `pnpm studio`.

## Tools

Guide: `describe_studio` explains how the studio works end to end (architecture, models and prices, video modes, social formats, how pieces and videos reach each network); the same guide is the resource `video-maker://studio-guide`.

Studio: `studio_status`, `get_capabilities` (engine catalog, social formats, Gemini models, prices and budget, rules per mode), `list_projects`, `list_folders`, `create_project`, `place_project`, `list_brands`, `get_brand`, `create_brand`, `update_brand`, `upload_brand_file`, `import_brand_music`, `list_voices`, `get_motion_brands`.

Per video project (all take a required `slug`): `upload_asset`, `get_project_overview`, `probe_media`, `extract_frames`, `view_images`, `copy_asset`, `read_project_text`, `write_project_text`, `start_job`, `wait_for_job`, `cancel_job`, `get_timeline`, `put_timeline`, `patch_timeline`, music and free media search and import, the motion brief and storyboard tools, `set_voice_direction`, `review_material`, `propose_production`, `approve_production`, `get_render_review`, `record_visual_review`, `get_reference_brief`, `list_publications`, `quote_generative_shots` (prices Gemini shots, spends nothing) and `generate_generative_shot` (spends: needs a quote from the last hour and the user's yes to that amount, quoted verbatim; never over the quote or the daily budget).

Social pieces: `list_social_formats`, `list_social_connections`, `create_social_connection`, `link_brand_social`, `list_social_pieces`, `create_social_piece`, `patch_social_piece`, `render_social_piece`, `approve_social_piece`, `generate_piece_photo`, `schedule_social_item`, `list_social_schedule`, `update_social_schedule_item`, `get_social_handoff`, `confirm_social_scheduled`.

Publishing, queueing on YouTube and deleting are never exposed: the user does them in the studio. Nothing is posted to a social network by this server.

Requires Node 22 or newer.
