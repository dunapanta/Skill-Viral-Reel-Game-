# Audio generation with ElevenLabs

Three audio layers per reel: **music bed**, **transition SFX**, **voiceover**. Music and SFX are generated ONCE per mood and bundled as static assets (zero per-render cost). Voiceover is generated per reel from the AI script.

Auth: header `xi-api-key: <key>` (server-side: from SSM/secret store; never hardcode). Note: API keys can be permission-scoped — a key without `music_generation` gets 401 on the music endpoint; **sound-generation is the reliable fallback and produces good music loops too.**

## 1. Music bed (once per mood, bundle it)

```bash
# Preferred: Music API (needs music_generation permission)
curl -X POST "https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128" \
  -H "xi-api-key: $KEY" -H "Content-Type: application/json" \
  -d '{"prompt": "<MOOD PROMPT>", "music_length_ms": 20000}' -o mood.mp3

# Fallback that always works: Sound Generation API (max 22 s)
curl -X POST "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128" \
  -H "xi-api-key: $KEY" -H "Content-Type: application/json" \
  -d '{"text": "<MOOD PROMPT phrased as a sound>", "duration_seconds": 20, "prompt_influence": 0.4}' -o mood.mp3
```

**Mood prompt patterns** (be concrete: instruments + tempo + feel + "no vocals"):
- Cozy: `"Cozy dreamy lo-fi chill instrumental music loop, warm soft piano and gentle bells over subtle underwater ambience, calm relaxing vibe, no vocals"`
- Hypercasual/chaos: `"Energetic playful electronic arcade loop, punchy synth bass, driving beat 128 bpm, rising tension, no vocals"`
- Epic/results: `"Triumphant cinematic percussion build with bright synth stabs, victorious, no vocals"`

Validate before bundling: `ffprobe` duration ≈ requested; `ffmpeg -af volumedetect` mean between −30 and −20 dB (the composition's volume curve does the rest). Save to the Remotion project's `public/audio/<mood>.mp3` → referenced with `staticFile("audio/<mood>.mp3")` → **redeploy the Remotion site**.

## 2. Transition SFX (once, bundle it)

```bash
curl -X POST "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128" \
  -H "xi-api-key: $KEY" -H "Content-Type: application/json" \
  -d '{"text": "Soft gentle water splash plop with a light magical sparkle chime, short cute game transition sound", "duration_seconds": 1.5, "prompt_influence": 0.5}' \
  -o splash.mp3
```
Keep SFX ≤ 1.5 s, described as "short … transition sound". One per template mood (splash for cozy, whoosh/impact for chaos).

## 3. Voiceover (per reel, at render time)

```bash
curl -X POST "https://api.elevenlabs.io/v1/text-to-speech/<VOICE_ID>?output_format=mp3_44100_128" \
  -H "xi-api-key: $KEY" -H "Content-Type: application/json" \
  -d '{
    "text": "<the script voiceLines joined>",
    "model_id": "eleven_multilingual_v2",
    "voice_settings": { "stability": 0.6, "style": 0.35, "use_speaker_boost": true }
  }' -o voiceover.mp3
```

Settings by register:
| Register | stability | style | Voice pick |
|---|---|---|---|
| Cozy / warm | 0.6 | 0.30–0.35 | Soft conversational voice |
| Challenge / hype | 0.5 | 0.6–0.7 | Energetic confident voice |

- Keep one consistent brand voice ID across all reels of an app.
- Text: 1–2 lines, < 22 words total (≈ 6–8 s spoken) so it fits over ~10 s of gameplay with breathing room.
- Upload the MP3 to storage, presign a URL, pass as `voiceoverAudioSrc` prop. Start it a few frames after gameplay A begins; never over the hook.

## Mixing targets (final file)

| Layer | Composition volume | Notes |
|---|---|---|
| Voiceover | 1.0 | The star |
| Music | 0.65–0.70 | Fade in 12 frames, fade out last ~1.2 s |
| SFX | 0.5–0.65 | On every transition + optional CTA whoosh |
| Final mix | mean ≈ −20 dB, max ≥ −3 dB | `ffmpeg -i out.mp4 -af volumedetect -f null -` |
