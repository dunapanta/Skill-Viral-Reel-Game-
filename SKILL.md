---
name: viral-game-reels
description: Build and automate viral short-form game reels (TikTok / Instagram Reels / YouTube Shorts) with Remotion, ElevenLabs and OpenAI. Use this skill whenever the task involves creating a reel template, generating a promo reel for a mobile game, adding music/voiceover to a reel, or scheduling automated reel publishing. Covers the full pipeline — assets, script, voice, music, Remotion composition, cloud render, verification, per-platform captions and scheduled publishing — replicable for ANY game from a hook clip + 1-2 gameplay clips.
---

# Viral Game Reels — Skill

You are building a **vertical 9:16 promo reel for a mobile game**, or a **reusable Remotion template** that generates such reels automatically. The reel is assembled from: a hook clip, 1–2 raw gameplay clips, an AI-written script, an AI voice (ElevenLabs), AI music (ElevenLabs), and a store CTA — rendered with Remotion (locally or on Remotion Lambda).

**Read order:** this file end-to-end first. Then open the reference that matches your current step. Do not skip the verification gates.

## The 8 non-negotiable virality rules

Every template must satisfy these (research-backed; see [references/virality-rules.md](references/virality-rules.md) for sources and the full hook taxonomy):

1. **First 1.5 s decides delivery.** The hook (visual + on-screen text) must be fully visible before frame 45 @30fps. Platforms measure 1-second retention to decide reach.
2. **A visual change every 0.5–1.5 s.** Single-take clips need simulated cuts: punch-zooms, text pops, flashes, transitions.
3. **Text on screen at all times**, max 5–10 words/second. Word-by-word kinetic captions beat static text.
4. **Raw screen recording beats cinematic.** Never over-produce the gameplay itself; produce the *frame around it*.
5. **Fails outperform perfect runs** (hypercasual especially). Near-misses and deaths drive comments.
6. **Skill-challenge messaging** ("Only 1% can…") is the top-performing archetype for hard games.
7. **CTA only in the last 2–3 s**, never before 70% of the video. Store badges + app URL in the platform-safe zone (bottom ≥ 200 px on 1080×1920 — platform UI covers below that).
8. **Format: 1080×1920, 30 fps, 13–35 s.** Voiceover over gameplay only — the hook communicates visually.

## Template anatomy (the generic structure)

```
[HOOK 1.5–3 s]           [GAMEPLAY A ~5 s]        [GAMEPLAY B ~5 s]        [CTA 2.5–3 s overlay]
 hook clip OR cold-open   raw clip + captions +    raw clip + captions      "play it free" line
 + hook text on screen    voiceover starts         (escalation/payoff)      + BIG app URL
 music starts frame 0     + game-title chip        + voiceover continues    + store badges
                    └── transition (flash/ripple + SFX) between every segment ──┘
```

Narrative arc across clips: **bright → deep**, **calm → chaos**, or **attempt → payoff/unlock**. Pick clips that give contrast; a visible unlock/achievement in clip B is gold.

## Choose the format by game genre

| Game genre | Template style | Hook | Pacing |
|---|---|---|---|
| Cozy / collection / casual | **Cozy Dive** (reference impl. included) | App-demo or concept text, sentence case | Slow zooms, soft springs, lo-fi music |
| Hypercasual / skill / difficult | **Challenge Countdown** | "ONLY 1% BEAT THIS" slam + draining timer | Punch-zoom every 1.2 s, uppercase slams |
| Score/leaderboard games | Results-first | Big animated record count-up, then the run | Medium |
| Any (with human clip) | Reaction hook | 1.5 s surprised-face clip → whip transition | Fast |
| Any (with fail clips) | Fail montage | "Attempt 1… 7… 23" chained fails → win | Fast cuts + flash |

Full specs for each in [references/virality-rules.md](references/virality-rules.md). **Style follows genre**: cozy = sentence case, cream pills, gentle springs, slow zoom. Chaos/skill = UPPERCASE, slams, punch-zooms, timers. Never mix registers.

## The automated pipeline (end-to-end)

For the full architecture with data model and API design, read [references/pipeline.md](references/pipeline.md). Summary:

1. **Game context** — a structured record per game (title, theme, mechanics, hook angles, obstacles, accent color, target audience). This is the single input that makes everything else automatic. Schema in pipeline.md.
2. **Assets** — hook clip + gameplay clips uploaded to storage (S3 presigned pattern), tagged by `mediaKind` (`hook` | `gameplay`) with `durationSeconds`.
3. **Script** — one OpenAI call returns strict JSON: `{captionHook, captionA, captionB, ctaLine, voiceLines[]}`. Prompts in [references/script-openai.md](references/script-openai.md). Voice lines: 1–2 lines, < 22 words total, never invent features not in the context.
4. **Voice** — ElevenLabs TTS of the voice lines. **Music** — ElevenLabs generated once per mood and *bundled as a static asset* (zero per-render cost/latency). **SFX** — short generated transition sounds, also bundled. Exact API calls, params, volume targets in [references/audio-elevenlabs.md](references/audio-elevenlabs.md).
5. **Render** — Remotion composition parameterized entirely by props (video URLs, durations in frames, captions, audio URLs, accent color). Composition recipes in [references/remotion-patterns.md](references/remotion-patterns.md). Render on Remotion Lambda from a deployed S3 site.
6. **Verify** (gate — never skip): render stills of hook/captions/CTA frames and LOOK at them; full local render; check duration and audio loudness (target mean ≈ −20 dB, max ≥ −3 dB). Commands in remotion-patterns.md.
7. **Captions + schedule** — one OpenAI call generates per-platform copy (Instagram caption + niche hashtags, Facebook title/description, YouTube public #Shorts title/tags — every one carries the app URL). A cron (every 10 min) publishes anything due and resumes Instagram's async container flow. Details in [references/publishing.md](references/publishing.md).

## Critical gotchas (learned in production)

- **Redeploy the Remotion S3 site after ANY composition or static-asset change** (`npx remotion lambda sites create <entry> --site-name=<site>`). Lambda renders the *bundle*, not your local code. Forgetting this = "composition not found" or stale output.
- **`status` is a DynamoDB reserved keyword.** Alias key names (`#pk`, `#sk` via `ExpressionAttributeNames`) in every query helper.
- **Remotion Lambda renders can fail transiently** (`Runtime.TruncatedResponse` on one chunk). Retrying the whole render succeeds — build retry into your flow and reuse the same script via the `phrase` override so A/B stays comparable.
- **Presigned URLs expire** (~15 min). Generate them at render-start time, never store them.
- **Emojis in Remotion text are unreliable on Lambda** (font coverage). Keep composition text emoji-free; emojis are fine in platform captions.
- **API Gateway HTTP APIs cap at 30 s** — render endpoints must *start* the Lambda render and return 202; poll a status endpoint for progress.
- **Test the crons by invoking them directly** after deploy (`aws lambda invoke`) — a scheduler that silently fails looks identical to "nothing due yet".
- Keep captions/scripts **specific to the game context** — generic AI copy is the #1 quality killer. The prompts enforce "never invent features".

## Verification checklist (before calling any reel/template done)

- [ ] Stills of hook frame, captions mid-pop, transition, and CTA rendered and visually reviewed
- [ ] Full render: correct duration (±0.5 s), file plays, size sane (~1–1.5 MB/s)
- [ ] Audio: music bed present from frame 0, voiceover audible over music, mean volume ≈ −20 dB
- [ ] CTA: app URL readable, badges fully inside safe zone (nothing below bottom 200 px)
- [ ] Captions: ≤ 10 words/s, no overlap with game UI hotspots (top-center title, right-edge buttons)
- [ ] Script mentions only real game features
- [ ] If scheduled: schedule record exists with future timestamp, per-platform captions attached, and the publish cron runs clean (`processed: 0` when nothing is due)

## Files in this skill

| File | When to read it |
|---|---|
| [references/virality-rules.md](references/virality-rules.md) | Choosing format/hook; writing any on-screen text |
| [references/pipeline.md](references/pipeline.md) | Designing the automation (data model, endpoints, cron) |
| [references/remotion-patterns.md](references/remotion-patterns.md) | Writing the composition (code recipes + verification) |
| [references/audio-elevenlabs.md](references/audio-elevenlabs.md) | Generating music, SFX, voiceover |
| [references/script-openai.md](references/script-openai.md) | Script + platform-caption prompts |
| [references/publishing.md](references/publishing.md) | Per-platform publishing + scheduling |
| [examples/CozyDiveTemplate.tsx](examples/CozyDiveTemplate.tsx) | Working reference composition (copy-adapt it) |
| [examples/render-props.example.json](examples/render-props.example.json) | Exact props shape for the reference template |
| [examples/reference-implementation.md](examples/reference-implementation.md) | Where all of this lives in the original Swipe2Play repos |
