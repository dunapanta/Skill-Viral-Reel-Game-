# Publishing & scheduling

How the rendered MP4 reaches Facebook, Instagram and YouTube automatically. All publishers share one lib used by both the manual endpoint and the cron.

## Per-platform mechanics

### Instagram Reels (Graph API, async!)
1. `POST {graph}/{igUserId}/media` with `{ media_type: "REELS", video_url: <presigned URL>, caption }` → returns `containerId`.
2. Poll `GET {graph}/{containerId}?fields=status_code` until `FINISHED` (can take minutes).
3. `POST {graph}/{igUserId}/media_publish` with `creation_id=containerId`.
4. Fetch `permalink` for the result URL.

**The container often isn't ready in one pass.** Persist `{ containerId, status: "processing" }` and resume on the next cron tick — do NOT create a new container (duplicates the reel). Needs an IG Business account linked to the Facebook Page; token from the FB Page connection.

### Facebook Page video
Single call: `POST {graph}/{pageId}/videos` with `{ file_url: <presigned URL>, title, description, access_token: <page token> }`. Then fetch `permalink_url`.

### YouTube Shorts (resumable upload)
1. Refresh the OAuth access token from the stored refresh token.
2. Download the MP4 from storage into memory.
3. `POST https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status` with snippet `{title, description, tags, categoryId: "20"}` and status `{privacyStatus: "public", selfDeclaredMadeForKids: false}` → upload URL from `Location` header.
4. `PUT` the bytes. A vertical ≤ 3 min video with `#Shorts` in the title is treated as a Short.

### X (video post)
Chunked media upload (INIT → APPEND 4 MB chunks → FINALIZE → poll STATUS until `succeeded`) with an OAuth2 user token carrying `media.write`, then `POST /2/tweets { text, media: { media_ids } }`. X rotates refresh tokens — persist the new one after every refresh.

## Caption mapping (from the stored per-platform captions)

| Platform | Fields used |
|---|---|
| instagram | `caption` |
| facebook | `title`, `description` |
| youtube | `title`, `description`, `tags[]`, `privacyStatus` (**force "public"**) |
| x | `text` |

## Scheduling model

On the reel job: `publishSchedule: { scheduledAt (unix s), platforms[], captions, attemptCount, previousStatus }` + `status: "publish-scheduled"`.

Cron every 10 min:
```
due = query(status == "publish-scheduled").filter(scheduledAt <= now)
for reel in due:
  for platform in platforms where not yet published:
    try publish → record result (publishedAt | processing containerId)
    catch → record error, continue with next platform     # isolation!
  done → "published" · ig-processing → stay scheduled · attempts ≥ 6 → "publish-failed"
```

Rules that matter:
- **Idempotency**: check `publishResults[platform].publishedAt` before publishing — a cron retry must never double-post.
- **Fresh presigned URLs** each attempt (they expire in minutes).
- Post-publish, the platforms host the video; your S3 copy can expire on TTL.
- Timing defaults that perform well: ~08:00 and ~17:00 local audience time, ≥ 2 posts/day cadence.

## Metrics loop (the A/B engine)

Store `templateId` on every published reel. Periodically pull per-platform metrics (IG insights: plays/reach/saves/shares; YT: views/likes; FB: views) into `metricsResults` on the job. Compare **by templateId**: the template with better median retention/shares wins the next slot. Kill hooks under ~25% hook rate after 48 h (platform analytics) and ship a new variant — the pipeline makes variants nearly free.

## Operational notes

- OAuth connections live in a small table (one item per platform) with refresh tokens; every publisher refreshes lazily.
- Publish lambdas need ≥ 120 s timeouts (YouTube byte upload, IG polling) — run them from the cron, not behind a 30 s HTTP gateway. The manual HTTP publish endpoint is best-effort for small files.
- Log every platform result (id + URL) on the job — those URLs are your verification evidence.
