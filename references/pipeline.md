# The automated reel pipeline

Goal: from **(game context + uploaded clips)** to **(scheduled, published reel)** with zero manual editing. This document is stack-agnostic (any serverless/queue stack works); the reference implementation uses AWS Lambda + DynamoDB + S3 + Remotion Lambda.

## Data model

### GameContext (one per game — the master input)
```jsonc
{
  "gameId": "game_whisker_depths",
  "title": "Whisker Depths",
  "name": "whisker_depths",
  "color": "#16465A",              // accent color used by templates
  "theme": "cozy cat fishing",
  "gameplaySummary": "1-2 sentences of what the player actually does",
  "coreMechanics": ["dodge fish going down", "one touch hooks", "catch everything going up"],
  "playerGoal": "…",
  "obstacles": ["darkness below 330m", "ambush predators"],
  "hookAngles": ["How deep can this cozy cat actually go?"],
  "keywords": ["fishing", "cozy", "cat", "collection"],
  "leaderboardMetric": "best depth",
  "targetAudience": "cozy game and collection players"
}
```
The richer this record, the better every AI output. **Never let scripts invent features not present here.**

### MediaAsset (uploaded clips)
```jsonc
{
  "id": "uuid",
  "gameId": "game_…",
  "mediaKind": "hook" | "gameplay",   // extend with "reaction", "fail" for other templates
  "key": "s3/key.mp4",
  "durationSeconds": 5.0,             // REQUIRED: drives durationInFrames
  "status": "ready"
}
```
Upload flow: `POST /media {fileName, contentType, sizeBytes}` → `{asset, uploadUrl}` → browser/script `PUT` to presigned URL → `PATCH /media/{id} {status:"ready", durationSeconds}`.

### ReelJob (one per render)
```jsonc
{
  "id": "uuid",
  "gameId": "…",
  "templateId": "swipe2play-cozy-dive-v1",
  "status": "rendering" | "rendered" | "failed" | "publish-scheduled" | "publishing" | "published" | "publish-failed",
  "render": { "inputProps": {…}, "script": {…}, "voiceText": "…", "lambda": { "renderId": "…", "progress": 0.8 } },
  "assets": [{ "kind": "rendered-reel", "key": "…", "contentType": "video/mp4" }],
  "publishSchedule": {                 // present only while scheduled
    "scheduledAt": 1783738800,         // unix seconds
    "platforms": ["facebook", "instagram", "youtube"],
    "captions": { /* per-platform copy, see publishing.md */ },
    "attemptCount": 0,
    "previousStatus": "rendered"
  },
  "publishResults": { "youtube": { "id": "…", "url": "…", "publishedAt": "…" } },
  "expiresAt": 1785000000              // TTL — reels are ephemeral records
}
```
Index needs: query by `templateId` (history/A-B comparison) and by `status` (the publish cron). **Remember: `status` is a reserved word in DynamoDB — alias it.**

## Template registry (backend)

One render endpoint, N templates. Each entry declares what it needs and how to build props:

```ts
const templates = {
  "swipe2play-cozy-dive-v1": {
    label: "Template 3",
    requiresHook: true,            // validation
    getComposition: () => process.env.REMOTION_TEMPLATE_THREE_COMPOSITION, // composition id
    // buildInputProps(game, assets, script, urls) → props object
  },
  // …
};
```

Adding a template = 1 registry entry + 1 Remotion composition + 1 env var + site redeploy. Keep template IDs versioned (`…-v1`) so prop changes can ship as `-v2` without breaking history.

## Render flow (the render endpoint, ≤ 30 s budget)

1. Validate template + assets (`mediaKind`, `gameId` ownership).
2. **Script**: one OpenAI call (see script-openai.md). Allow a `phrase` override in the request body so retries reuse the exact same script (A/B comparability, cheaper).
3. **Voiceover**: ElevenLabs TTS → upload MP3 to the render-assets bucket.
4. Presign fresh GET URLs for every clip + the voiceover (they expire; never reuse old ones).
5. Compute `durationInFrames = round(durationSeconds * 30)` per clip.
6. `renderMediaOnLambda({ composition, inputProps, outName })` → returns `renderId` immediately.
7. Persist the ReelJob (`status: "rendering"`, everything embedded) and return **202**.
8. A `GET /render` endpoint polls `getRenderProgress` and flips status to `rendered` (attaching the output S3 asset) or `failed` (with the error).

**Retry rule**: Remotion Lambda occasionally fails a chunk with `Runtime.TruncatedResponse`. Start a fresh render with the same inputs + `phrase` override. One retry almost always succeeds.

## Scheduling flow

`POST /reels/{id}/schedule { scheduledAt, platforms?, captions? }`
- Reject if the reel has no rendered video asset.
- If `captions` missing → generate per-platform copy with OpenAI from the game context (+ the reel's voice line as flavor).
- Save `publishSchedule` on the job, set `status: "publish-scheduled"`, remember `previousStatus` for cancel.
- `{ cancel: true }` restores the previous status.

## Publish cron (every 10 min)

```
query status == "publish-scheduled"           (via the by-status index, aliased)
  filter scheduledAt <= now
  for each reel:
    for each platform not already published:
      publishToPlatform(reel, platform, captionsFor(platform))   // shared lib with the manual endpoint
    all done            → status "published"
    instagram pending   → keep "publish-scheduled" (container resumes next tick via stored containerId)
    errors, attempts<6  → keep "publish-scheduled", attemptCount++
    errors, attempts>=6 → status "publish-failed"
```

Per-platform failures are isolated — one bad platform never blocks the others. **Share the publisher functions between the manual publish endpoint and the cron** (extract to a lib) so behavior is identical.

## Cost profile (reference)

- Remotion Lambda render (13 s, 1080×1920, 14 chunks × 2 GB): ≈ $0.02/reel.
- OpenAI (script + captions, small model): < $0.01/reel.
- ElevenLabs TTS: ~1 credit-cheap line; music generated **once** and bundled → zero per-reel cost.
- Storage: TTL/lifecycle everything (7–15 days); rendered reels live on the platforms, not in your bucket.

## Ops checklist after deploying pipeline changes

1. Redeploy the Remotion site if compositions/static assets changed.
2. Deploy the backend.
3. `aws lambda invoke` the publish cron directly — expect a clean `{processed: 0}` (a scheduler that throws looks identical to "nothing due" from the outside).
4. Render one real reel end-to-end and run the verification checklist from SKILL.md.
