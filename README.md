# Skill-Viral-Reel-Game

**AI-agent skill** (Claude Code, Codex, or any coding agent): build and automate **viral short-form game reels** (TikTok / Instagram Reels / YouTube Shorts) with **Remotion + ElevenLabs + OpenAI** — replicable for **any game** from just a hook clip + 1–2 raw gameplay clips.

It covers the full pipeline: virality research → format selection by genre → AI script and captions (OpenAI) → voice, music and SFX (ElevenLabs) → parameterized Remotion composition → cloud render (Remotion Lambda) → mandatory verification → per-platform captions → scheduled auto-publishing with a cron.

## How to use it

**As an agent**: read [SKILL.md](SKILL.md) end-to-end, then open the reference that matches your current step. The verification gates are not optional.

**As a Claude Code skill**: clone the repo into your project's skills folder — the `SKILL.md` frontmatter already follows the Claude Code skill format:

```bash
git clone https://github.com/dunapanta/Skill-Viral-Reel-Game- .claude/skills/viral-game-reels
```

**With Codex or any other agent**: point it at the repo and prompt: *"Read SKILL.md and follow it to build reel template X for game Y."*

## Structure

```
SKILL.md                        ← entry point: the 8 virality rules, template anatomy,
                                   genre→format table, pipeline summary, production gotchas,
                                   and the mandatory verification checklist
references/
  virality-rules.md             ← research: retention mechanics, 9-hook taxonomy,
                                   cozy vs chaos style registers, safe zones, the CTA formula
  pipeline.md                   ← automation architecture: GameContext data model, media
                                   assets, template registry, render flow, scheduling + cron
  remotion-patterns.md          ← code recipes: kinetic captions (2 registers), zooms, slams,
                                   transitions, audio mixing, verification commands, deploy
  audio-elevenlabs.md           ← music / SFX / voiceover: exact endpoints, mood prompts,
                                   music→sound-generation fallback, loudness targets
  script-openai.md              ← reel-script and per-platform caption prompts + parsing guards
  publishing.md                 ← FB / IG / YT / X mechanics (IG async containers, YT resumable
                                   upload), idempotent scheduling cron, A/B metrics loop
examples/
  CozyDiveTemplate.tsx          ← a real, production-tested composition (cozy register)
  render-props.example.json     ← the exact props shape the render pipeline sends
  reference-implementation.md   ← map of where everything lives in the original repos
```

## What "replicable for any game" means

One structured **GameContext** record (title, theme, mechanics, hook angles, accent color…) plus uploaded clips is the entire input. From there the pipeline picks the style register by genre (cozy vs chaos), writes a game-specific script, voices it, mixes bundled AI music, renders a 13–16 s vertical reel, and schedules it to Facebook, Instagram and YouTube with AI-written platform captions — about **$0.03 per reel** all-in.

## Origin

Extracted from the production system behind [Swipe2Play](http://swipe2play.app/) (July 2026): 3 templates live, Remotion Lambda renders (~$0.02/reel), scheduled auto-publishing to Facebook, Instagram and YouTube, and every production gotcha we hit documented (S3 site redeploys, DynamoDB reserved words, transient Lambda chunk failures, presigned-URL expiry, emoji font coverage). No secrets or private URLs — everything sensitive is referenced via each project's env/SSM.
