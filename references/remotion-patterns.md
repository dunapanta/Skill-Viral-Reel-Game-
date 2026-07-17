# Remotion composition patterns

Recipes for building reel templates. Full working example: [../examples/CozyDiveTemplate.tsx](../examples/CozyDiveTemplate.tsx). Remotion ≥ 4.x, React, 1080×1920 @ 30 fps.

## Composition skeleton

Every template is a pure function of props — no fetching, no randomness (renders must be deterministic across Lambda chunks):

```tsx
export type MyTemplateProps = {
  accentColor: string;
  appUrl: string;
  // captions…, video srcs…, durations in FRAMES (computed by the backend), audio srcs…
};

// Root.tsx — always register with calculateMetadata so duration follows props:
const calcMeta: CalculateMetadataFunction<MyTemplateProps> = ({ props }) => ({
  durationInFrames: Math.max(props.fps, props.hookDurationInFrames + props.gameplayADurationInFrames + props.gameplayBDurationInFrames),
  fps: props.fps || 30,
  width: 1080, height: 1920, props,
});
<Composition id="MyTemplate" component={MyTemplate} calculateMetadata={calcMeta} … />
```

Rules:
- **Durations always come in as frames** from the backend (`round(durationSeconds * fps)`); the composition never guesses.
- Every video src / audio src is a prop (presigned URL). Bundled assets (music/SFX/logos/badges) use `staticFile()`.
- Guard empty srcs with a gradient placeholder `<AbsoluteFill>` so stills can be tested without media.
- No emoji in composition text (Lambda font coverage is unreliable).

## Video stage (the layer under everything)

```tsx
<OffthreadVideo muted src={src} style={{ height: "100%", width: "100%", objectFit: "cover", transform: `scale(${scale})` }} />
```
- Always `muted` (audio comes from the music/voiceover tracks).
- Always `OffthreadVideo` (not `<Video>`) for Lambda reliability.
- Overlay a **readability gradient**: dark at top (~0.4 alpha) fading by 30%, dark again at the bottom for the CTA.

**Zoom flavors** (pick per genre):
```tsx
// COZY: one slow zoom across the whole clip
const scale = interpolate(frame, [0, durationInFrames], [1.0, 1.07], { easing: Easing.bezier(0.33, 0, 0.67, 1), extrapolateRight: "clamp" });
// Alternate direction per segment (in → out) for subconscious variety.

// CHAOS: rhythmic punch-zoom every 1.2 s (simulated cuts)
const beat = Math.round(fps * 1.2);
const punch = interpolate(frame % beat, [0, 4, beat], [1.09, 1.045, 1.0], { easing: Easing.bezier(0.16, 1, 0.3, 1) });
```

## Kinetic captions

**Word-by-word pill captions** (the core retention device). Two registers:

```tsx
// COZY register: sentence case, cream pills, words pop and STAY, accent color on last 1-2 words
const framesPerWord = Math.max(3, Math.round(fps / 6));           // ~6 words/s appearance
const pop = spring({ fps, frame: Math.max(0, frame - 6 - index * framesPerWord),
                     config: { damping: 14, mass: 0.6, stiffness: 200 } });
// style: background cream (#fff6e8) / accentColor for last words; borderRadius 18;
// fontSize ~58; fontWeight 800; container rotate(-1.2deg); top ≈ 118.

// CHAOS register: groups of 3 UPPERCASE words, active word highlighted, ~2.6 words/s synced to voice
const framesPerWord = Math.max(4, Math.round(fps / 2.6));
// group = words.slice(g*3, g*3+3); highlight index = floor((frame - groupStart)/framesPerWord)
// highlighted word: solid accent bg + dark text; others: rgba(2,5,14,0.78) bg + white.
```

**Hook slam** (chaos register only):
```tsx
const slam = spring({ fps, frame, config: { damping: 11, mass: 0.6, stiffness: 190 } });
const scale = interpolate(slam, [0, 1], [2.4, 1]);   // + rotate((1-slam) * -6deg)
// hold ~1.6 s then fade out over 0.5 s. Font ~104-124px, WebkitTextStroke 3px rgba(0,0,0,0.3).
```

## Transitions

Between segments — ripple flash (cozy) or hard white flash (chaos), with an SFX:

```tsx
<Sequence from={segmentEnd - 2} durationInFrames={16}>
  <Audio src={staticFile("audio/water-splash.mp3")} volume={0.65} />
  <RippleFlash />   {/* radial white circle: opacity 0→0.82→0 over 10f, scale 0.4→2.4 */}
</Sequence>
```

## Audio mixing

```tsx
// Music bed: whole reel, fade in 12f, fade out last ~1.2 s. Bundled via staticFile.
<Audio src={music} volume={(f) => interpolate(f, [0, 12, total - Math.round(fps*1.2), total], [0, 0.68, 0.68, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
// Voiceover: starts a few frames into gameplay A, full volume (1.0). Music at 0.65-0.7 sits under it.
// SFX: 0.5-0.65.
```
Loudness targets on the final file: **mean ≈ −20 dB, max ≥ −3 dB** (check with ffmpeg volumedetect). If mean < −26 dB the reel feels dead on mobile speakers.

## CTA block (safe zone!)

Container `bottom: 210` on 1080×1920 (platform UI owns the bottom ~200 px). Structure: pill line → **app URL at 64px, fontWeight 900, glow `0 0 42px accentColor`** → store badges row (~126×384 each). Entrance: single spring rising from +260 px, plus a darkening gradient behind. Add a subtle idle bob (`Math.sin(frame/9) * 4`) on the pill.

## Game-title chip

Small pinned chip (bottom-left, `bottom: 96, left: 52`): dot in accent color + game title, dark translucent pill with accent border. Springs in ~10 frames after segment start.

## Verification (mandatory)

```bash
# Stills at key frames (hook mid-slam, captions mid-pop, transition, CTA):
npx remotion still src/remotion/index.ts <CompositionId> out.png --frame=<N> --props=props.json

# Full local test render (validates timeline + audio + static assets):
npx remotion render src/remotion/index.ts <CompositionId> test.mp4 --props=props.json --concurrency=8
ffprobe -v error -show_entries format=duration -of csv=p=0 test.mp4
ffmpeg -i test.mp4 -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume"

# Test with real local clips: serve them over HTTP (OffthreadVideo needs URLs):
python3 -m http.server 8399 --directory /path/to/clips   # then use http://localhost:8399/… in props
```
LOOK at the stills. Text overlapping game UI, badges cut off, or captions covering the action are template bugs.

## Deploy

```bash
npx remotion lambda sites create src/remotion/index.ts --site-name=<site-name>
```
Same site name = same serve URL (no backend change). **Required after every composition or `public/` asset change** — Lambda renders the uploaded bundle, not your working tree. Renderer function: standard Remotion Lambda deployment (2 GB+ memory, ~30 frames per lambda for 1080×1920).
