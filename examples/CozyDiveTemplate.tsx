import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  OffthreadVideo,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Swipe2PlayTemplateThreeProps } from "./swipe2playReelTypes";

const bodyFont = '"Avenir Next", "Inter", system-ui, sans-serif';

// Cozy template: sentence case, cream pills, soft springs — no slam text.
const cream = "#fff6e8";
const ink = "#1d3038";

const splashFrames = 10;
const ctaSeconds = 2.8;

export function Swipe2PlayTemplateThree({
  accentColor,
  appUrl,
  captionA,
  captionB,
  captionHook,
  ctaLine,
  gameTitle,
  gameplayADurationInFrames,
  gameplayAVideoSrc,
  gameplayBDurationInFrames,
  gameplayBVideoSrc,
  hookDurationInFrames,
  hookVideoSrc,
  musicAudioSrc,
  voiceoverAudioSrc,
}: Swipe2PlayTemplateThreeProps) {
  const { fps } = useVideoConfig();
  const hookEnd = hookDurationInFrames;
  const gameplayAStart = hookEnd;
  const gameplayAEnd = gameplayAStart + gameplayADurationInFrames;
  const gameplayBStart = gameplayAEnd;
  const totalDuration = gameplayBStart + gameplayBDurationInFrames;
  const ctaStart = Math.max(gameplayBStart, totalDuration - Math.round(ctaSeconds * fps));
  const music = musicAudioSrc || staticFile("audio/cozy-lofi-20s.mp3");
  const splash = staticFile("audio/water-splash.mp3");

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a1620", fontFamily: bodyFont }}>
      {/* Music bed for the whole reel with fade in/out. */}
      <Audio
        src={music}
        volume={(frame) =>
          interpolate(
            frame,
            [0, 12, totalDuration - Math.round(fps * 1.2), totalDuration],
            [0, 0.68, 0.68, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          )
        }
      />

      <Sequence from={0} durationInFrames={hookEnd}>
        <CozyVideoStage src={hookVideoSrc} durationInFrames={hookEnd} zoom="in" />
        <CozyCaption text={captionHook} accentColor={accentColor} position="top" />
      </Sequence>

      {/* Splash transitions between segments. */}
      <Sequence from={Math.max(0, hookEnd - 2)} durationInFrames={splashFrames + 6}>
        <Audio src={splash} volume={0.65} />
        <RippleFlash />
      </Sequence>
      <Sequence from={Math.max(0, gameplayAEnd - 2)} durationInFrames={splashFrames + 6}>
        <Audio src={splash} volume={0.55} />
        <RippleFlash />
      </Sequence>

      <Sequence from={gameplayAStart} durationInFrames={gameplayADurationInFrames}>
        <CozyVideoStage
          src={gameplayAVideoSrc}
          durationInFrames={gameplayADurationInFrames}
          zoom="in"
        />
        <CozyCaption text={captionA} accentColor={accentColor} position="top" />
        <GameTitleChip accentColor={accentColor} gameTitle={gameTitle} />
      </Sequence>

      {voiceoverAudioSrc ? (
        <Sequence from={gameplayAStart + 6}>
          <Audio src={voiceoverAudioSrc} volume={1} />
        </Sequence>
      ) : null}

      <Sequence from={gameplayBStart} durationInFrames={totalDuration - gameplayBStart}>
        <CozyVideoStage
          src={gameplayBVideoSrc}
          durationInFrames={totalDuration - gameplayBStart}
          zoom="out"
        />
        <CozyCaption text={captionB} accentColor={accentColor} position="top" />
        <GameTitleChip accentColor={accentColor} gameTitle={gameTitle} />
      </Sequence>

      <Sequence from={ctaStart} durationInFrames={totalDuration - ctaStart}>
        <CozyCallToAction accentColor={accentColor} appUrl={appUrl} ctaLine={ctaLine} />
      </Sequence>
    </AbsoluteFill>
  );
}

/** Full-bleed video with a slow, gentle zoom — cozy pacing, no punches. */
function CozyVideoStage({
  durationInFrames,
  src,
  zoom,
}: {
  durationInFrames: number;
  src: string;
  zoom: "in" | "out";
}) {
  const frame = useCurrentFrame();
  const range: [number, number] = zoom === "in" ? [1.0, 1.07] : [1.07, 1.0];
  const scale = interpolate(frame, [0, Math.max(1, durationInFrames)], range, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.33, 0, 0.67, 1),
  });

  return (
    <AbsoluteFill>
      {src ? (
        <OffthreadVideo
          muted
          src={src}
          style={{
            height: "100%",
            objectFit: "cover",
            transform: `scale(${scale})`,
            width: "100%",
          }}
        />
      ) : (
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 50% 30%, rgba(126,200,227,0.35), transparent 45%), #10303f",
          }}
        />
      )}
      {/* Soft vignette to keep captions readable without crushing the art. */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(6,16,22,0.42) 0%, rgba(6,16,22,0) 30%, rgba(6,16,22,0) 62%, rgba(6,16,22,0.5) 100%)",
        }}
      />
    </AbsoluteFill>
  );
}

/** Soft white ripple used as the transition between segments. */
function RippleFlash() {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 3, splashFrames], [0, 0.82, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = interpolate(frame, [0, splashFrames], [0.4, 2.4], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(214,240,255,0.5) 45%, transparent 70%)",
          borderRadius: "50%",
          height: 1400,
          opacity,
          transform: `scale(${scale})`,
          width: 1400,
        }}
      />
    </AbsoluteFill>
  );
}

/**
 * Cozy kinetic caption: cream pill per word, popping in softly one by one and
 * staying (sentence case, tiny tilt — reads handwritten, not shouty).
 */
function CozyCaption({
  accentColor,
  position,
  text,
}: {
  accentColor: string;
  position: "top";
  text: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length || position !== "top") return null;

  const framesPerWord = Math.max(3, Math.round(fps / 6));

  return (
    <div
      style={{
        left: 60,
        position: "absolute",
        right: 60,
        textAlign: "center",
        top: 118,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          flexWrap: "wrap",
          gap: 12,
          justifyContent: "center",
          transform: "rotate(-1.2deg)",
        }}
      >
        {words.map((word, index) => {
          const pop = spring({
            fps,
            frame: Math.max(0, frame - 6 - index * framesPerWord),
            config: { damping: 14, mass: 0.6, stiffness: 200 },
          });
          const isAccent = index >= words.length - 2;

          return (
            <span
              key={`${word}-${index}`}
              style={{
                background: isAccent ? accentColor : cream,
                borderRadius: 18,
                boxShadow: "0 10px 26px rgba(4,14,20,0.35)",
                color: isAccent ? cream : ink,
                display: "inline-block",
                fontFamily: bodyFont,
                fontSize: 58,
                fontWeight: 800,
                letterSpacing: -0.5,
                opacity: Math.min(pop * 1.4, 1),
                padding: "8px 22px",
                transform: `scale(${interpolate(pop, [0, 1], [0.5, 1])}) translateY(${interpolate(
                  pop,
                  [0, 1],
                  [18, 0]
                )}px)`,
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Small rounded chip with the game name, pinned bottom-left. */
function GameTitleChip({
  accentColor,
  gameTitle,
}: {
  accentColor: string;
  gameTitle: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({
    fps,
    frame: Math.max(0, frame - 10),
    config: { damping: 15, mass: 0.7, stiffness: 160 },
  });

  if (!gameTitle.trim()) return null;

  return (
    <div
      style={{
        bottom: 96,
        left: 52,
        opacity: Math.min(enter * 1.3, 1),
        position: "absolute",
        transform: `translateY(${interpolate(enter, [0, 1], [30, 0])}px)`,
      }}
    >
      <div
        style={{
          alignItems: "center",
          background: "rgba(9,22,30,0.72)",
          border: `3px solid ${accentColor}`,
          borderRadius: 999,
          color: cream,
          display: "flex",
          fontFamily: bodyFont,
          fontSize: 34,
          fontWeight: 800,
          gap: 12,
          padding: "10px 26px",
        }}
      >
        <span
          style={{
            background: accentColor,
            borderRadius: "50%",
            display: "inline-block",
            height: 16,
            width: 16,
          }}
        />
        {gameTitle}
      </div>
    </div>
  );
}

/** Warm CTA: line + big app URL + store badges in the platform-safe zone. */
function CozyCallToAction({
  accentColor,
  appUrl,
  ctaLine,
}: {
  accentColor: string;
  appUrl: string;
  ctaLine: string;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = spring({
    fps,
    frame,
    config: { damping: 15, mass: 0.8, stiffness: 130 },
  });
  const y = interpolate(rise, [0, 1], [260, 0]);
  const bob = Math.sin(frame / 9) * 4;

  return (
    <AbsoluteFill>
      {/* Extra bottom shade so the CTA pops on bright gameplay. */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, transparent 52%, rgba(6,16,22,0.72) 100%)",
          opacity: Math.min(rise * 1.4, 1),
        }}
      />
      <div
        style={{
          alignItems: "center",
          bottom: 210,
          display: "flex",
          flexDirection: "column",
          gap: 16,
          left: 38,
          opacity: Math.min(rise * 1.4, 1),
          position: "absolute",
          right: 38,
          transform: `translateY(${y}px)`,
        }}
      >
        <div
          style={{
            background: cream,
            borderRadius: 999,
            color: ink,
            fontFamily: bodyFont,
            fontSize: 38,
            fontWeight: 800,
            padding: "10px 30px",
            transform: `translateY(${bob}px) rotate(-1.2deg)`,
          }}
        >
          {ctaLine}
        </div>
        <div
          style={{
            color: cream,
            fontFamily: bodyFont,
            fontSize: 64,
            fontWeight: 900,
            letterSpacing: -1,
            textShadow: `0 6px 0 rgba(4,14,20,0.4), 0 0 42px ${accentColor}`,
          }}
        >
          {appUrl}
        </div>
        <div
          style={{
            alignItems: "center",
            display: "flex",
            gap: 22,
            justifyContent: "center",
            width: "100%",
          }}
        >
          <Img
            src={staticFile("images/swipe2play/download-app-store.png")}
            style={{ height: 126, objectFit: "contain", width: 384 }}
          />
          <Img
            src={staticFile("images/swipe2play/download-google-play.png")}
            style={{ height: 126, objectFit: "contain", width: 384 }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
}
