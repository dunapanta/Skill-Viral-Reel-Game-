# viral-game-reels-skill

**Skill para agentes de IA** (Claude Code, Codex, etc.): crear y automatizar reels virales de juegos móviles (TikTok / Instagram Reels / YouTube Shorts) con **Remotion + ElevenLabs + OpenAI**, replicable para **cualquier juego** a partir de un clip de hook + 1–2 clips de gameplay.

Cubre el pipeline completo: investigación de viralidad → elección de formato por género → guión y captions con OpenAI → voz, música y SFX con ElevenLabs → composición Remotion parametrizada → render en Lambda → verificación → captions por plataforma → publicación programada con cron.

## Cómo usarla

**Como agente**: lee [SKILL.md](SKILL.md) completo y sigue sus referencias según el paso en que estés. Las verificaciones no son opcionales.

**Como Claude Code skill**: copia el repo a `.claude/skills/viral-game-reels/` en tu proyecto (o clónalo ahí). El frontmatter de `SKILL.md` ya tiene el formato de skill.

```bash
git clone https://github.com/dunapanta/viral-game-reels-skill .claude/skills/viral-game-reels
```

**Con Codex u otro agente**: pásale la ruta del repo y pídele "read SKILL.md and follow it to build template X for game Y".

## Estructura

```
SKILL.md                        ← punto de entrada: reglas, anatomía, flujo, gotchas, checklist
references/
  virality-rules.md             ← investigación: retención, taxonomía de hooks, registros por género
  pipeline.md                   ← arquitectura de automatización (data model, endpoints, cron)
  remotion-patterns.md          ← recetas de código: captions cinéticas, zooms, CTA, audio, verificación
  audio-elevenlabs.md           ← música/SFX/voz: endpoints exactos, prompts, targets de volumen
  script-openai.md              ← prompts de guión y captions por plataforma
  publishing.md                 ← publicar en FB/IG/YT/X + scheduling + loop de métricas
examples/
  CozyDiveTemplate.tsx          ← composición de referencia funcionando (registro cozy)
  render-props.example.json     ← shape exacto de props del render
  reference-implementation.md   ← mapa de dónde vive todo en Portfolio-du / Portfolio-API
```

## Origen

Extraída del sistema en producción de [Swipe2Play](http://swipe2play.app/) (julio 2026): 3 templates implementados, renders en Remotion Lambda (~$0.02/reel) y publicación automática programada en Facebook, Instagram y YouTube. Sin secretos ni URLs privadas: todo lo sensible se referencia vía env/SSM de cada proyecto.
