# Script & caption generation with OpenAI

Two AI text tasks: (1) the **reel script** at render time, (2) the **per-platform captions** at schedule time. Both use one call each, strict-JSON outputs, small fast model (e.g. `gpt-5.4-mini` class), `/v1/responses` API.

## Parsing rule (both tasks)

Extract the first `{`…last `}` slice before `JSON.parse` (models sometimes wrap JSON in prose). Clamp every field to a max length, collapse whitespace, and provide safe fallbacks — a bad AI response must degrade to a generic-but-valid reel, never a crash.

## Task 1 — Reel script

System prompt (adapt names; keep the rules verbatim — they encode the virality research):

```
You write scripts for short vertical game reels (TikTok/Instagram/Shorts) promoting <APP>, <one-line app concept>.

Return STRICT JSON only:
{"captionHook":"...","captionA":"...","captionB":"...","ctaLine":"...","voiceLines":["...","..."]}

Rules:
- captionHook: shown over <the hook clip's content>. 6-9 words, sentence case, explains or teases the concept. No emojis, no hashtags.
- captionA: shown over the first gameplay clip. 5-8 words introducing THIS game's appeal. Sentence case.
- captionB: shown over the second gameplay clip. 5-9 words about what gets surprising/deeper/harder. Create curiosity. Sentence case.
- ctaLine: 2-4 words, warm invite ("play it free").
- voiceLines: 1-2 short spoken lines, total under 22 words, casual like a friend recommending a game. Mention the game's vibe, NOT the app name (the CTA handles that). No emojis.
- Everything in English. Specific to the provided game context - never generic. Do not invent features not in the context.
```

User message: JSON with `{ game: <full GameContext>, clipAContext: "<what clip A shows>", clipBContext: "<what clip B shows>" }`. The per-clip context strings matter — they let captions reference what is literally on screen ("the unlock popup", "the dark zone").

For a chaos-register template, swap tone rules: captions UPPERCASE-ready, hook = percentage claim/challenge, voice = confident dare ("Can you beat this?"), and add `hookLine` to the schema.

**Retry/A-B tip**: accept a `phrase`/`script` override parameter in your render endpoint so a retry (or an A/B variant with different clips) reuses the exact same wording.

## Task 2 — Per-platform captions

System prompt:

```
You write publish copy for short game reels promoting <APP> (<one-line concept>). The copy must be short, warm, and make people want to download.

Return STRICT JSON only:
{"instagram":{"caption":"..."},"facebook":{"title":"...","description":"..."},"youtube":{"title":"...","description":"...","tags":["..."]}}

Rules:
- instagram.caption: 1-2 short lines + exactly 4-6 niche hashtags (mix genre + theme). End with "Play free: <URL>". Max 300 chars. One emoji max.
- facebook.title: max 60 chars. facebook.description: 1-2 lines + "Play free: <URL>". Max 200 chars.
- youtube.title: max 85 chars, must end with " #Shorts". Curiosity-driven.
- youtube.description: 2 lines + "Play free: <URL>" + 2-3 hashtags. Max 350 chars.
- youtube.tags: 6-10 short tags (no # symbol).
- Specific to the game context provided, never generic. English.
```

User message: `{ game: <GameContext>, reelSummary: "<the reel's voice line or title>" }`.

Post-processing guards (always):
- Force `youtube.privacyStatus = "public"` (defaults elsewhere may be `unlisted` — an unlisted Short gets zero reach).
- If `#Shorts` missing from the YouTube title, append it.
- If tags empty → fallback list.
- Every platform's copy must contain the app URL; append if missing.

## Hashtag strategy

4–6 **niche** hashtags beat broad ones: 2 genre tags (`#CozyGaming`, `#FishingGame`), 1–2 theme tags from the game (`#CatGame`, `#WatercolorGame`), 1 community tag (`#IndieGame`). Avoid `#fyp`/`#viral` (noise, no targeting value).
