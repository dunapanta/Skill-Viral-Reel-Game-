# Reference implementation map (Swipe2Play)

Where every piece of this skill lives in the original production repos (private repos of `dunapanta`). Use this when working inside those projects; in a new project, re-create the pieces following the skill.

## Frontend / Remotion — `Portfolio-du`

| Piece | Path |
|---|---|
| Remotion entry (registerRoot) | `src/remotion/index.ts` |
| Compositions registry + calculateMetadata | `src/remotion/Root.tsx` |
| Template 1 (hook+gameplay, generic) | `src/remotion/Swipe2PlayTemplateOne.tsx` |
| Template 2 (challenge countdown, chaos register) | `src/remotion/Swipe2PlayTemplateTwo.tsx` |
| Template 3 (cozy dive — the reference in this skill) | `src/remotion/Swipe2PlayTemplateThree.tsx` |
| Props types + defaults | `src/remotion/swipe2playReelTypes.ts` |
| Bundled music/SFX | `public/audio/cozy-lofi-20s.mp3`, `public/audio/water-splash.mp3` |
| Store badges | `public/images/swipe2play/download-*.png` |
| Reel-maker UI (template picker, uploads, render, publish) | `src/pages/10000-offline-games/reel-maker/index.tsx` |
| Backend client lib | `src/lib/swipe2playReelBackend.ts` |
| Local catalog doc (Spanish) | `REEL_TEMPLATES.md` |

Remotion site deploy: `npx remotion lambda sites create src/remotion/index.ts --site-name=swipe2play-reels`.

## Backend — `Portfolio-API` (Serverless Framework v4, AWS)

| Piece | Path |
|---|---|
| Template registry + render endpoint | `src/functions/createTemplateReelRender/index.ts` |
| Render progress endpoint | `src/functions/getTemplateReelRender/index.ts` |
| Remotion Lambda client (compositions via env vars) | `src/libs/remotionLambda.ts` |
| Cozy script generation (OpenAI) | `src/libs/reelScript.ts` |
| Challenge phrase generation (OpenAI) | `src/libs/gameReelPhrase.ts` |
| Per-platform captions (OpenAI) | `src/libs/reelCaptions.ts` |
| ElevenLabs TTS | `src/libs/elevenLabs.ts` |
| Platform publishers (FB/IG/YT/X) + orchestrator | `src/libs/reelPublishing.ts` |
| Manual publish endpoint | `src/functions/publishReel/index.ts` |
| Schedule endpoint | `src/functions/scheduleReelPublish/index.ts` |
| Publish cron (rate 10 min) | `src/functions/autoPublishDueReels/index.ts` |
| Game contexts | `src/libs/gameContexts.ts` + `listGameContexts`/`upsertGameContext` |
| Media assets (presigned upload) | `src/libs/gameMedia.ts` + `gameMediaAssets` function |
| Dynamo helper (reserved-word-safe queries) | `src/libs/dynamo.ts` |
| Infra (tables, buckets, env, crons) | `serverless.ts`, `serverless/functions.ts`, `serverless/dynamoResources.ts` |

Key env vars: `REMOTION_SERVE_URL`, `REMOTION_LAMBDA_FUNCTION_NAME`, `REMOTION_TEMPLATE_{ONE,TWO,THREE}_COMPOSITION`, OpenAI/ElevenLabs keys via SSM.

## Template IDs in production

| templateId | Composition | Register |
|---|---|---|
| `swipe2play-hook-gameplay-v1` | `Swipe2PlayHookGameplayTemplate` | generic |
| `swipe2play-challenge-countdown-v1` | `Swipe2PlayChallengeCountdownTemplate` | chaos |
| `swipe2play-cozy-dive-v1` | `Swipe2PlayCozyDiveTemplate` | cozy |

## API surface (paths only; base URL lives in the projects' env)

- `GET/POST /swipe2play/games` · `PATCH /swipe2play/games/{gameId}` — game contexts
- `GET/POST/PATCH/DELETE /swipe2play/games/{gameId}/media…` — clip uploads (presigned)
- `POST /swipe2play/reels/render-template` — start a template render (202 + reelId)
- `GET /swipe2play/reels/{reelId}/render` — poll render progress
- `POST /swipe2play/reels/{reelId}/publish` — manual publish `{platform, …captions}`
- `POST /swipe2play/reels/{reelId}/schedule` — schedule `{scheduledAt, platforms[], captions?}` / `{cancel:true}`
- `GET /swipe2play/reels?templateId=…` — history per template (A/B)
