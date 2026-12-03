# fresh-context-review

- **Estado**: aprobada
- **Fecha**: 2026-11-23
- **Diseño**: `docs/design/fresh-context-review.md`

## Problema

Hoy `revisar` la ejecuta el mismo agente que implementó, en su propio contexto:
sabe qué quiso hacer y tiende a confirmar que lo hizo — el riesgo típico es no
ver código que nadie pidió porque el implementador "recuerda" haberlo justificado. Los dos ejes ya están declarados en la skill
(`pi/.pi/agent/skills/flujo/revisar/SKILL.md:14`) pero son prosa: nada garantiza
contexto fresco ni independencia real. Matt Pocock lo resuelve con
[subagentes paralelos por eje](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/code-review/SKILL.md):
el revisor recibe un diff y es quien impone estándares, no el implementador.

## Apetito

1–2 ciclos: editar la skill `revisar` + un fichero de baseline de smells. Sin
código propio que mantener (veto explícito de Cristian a extensiones).

## Viaje del usuario

| # | Actor | Hace | El sistema responde |
|---|-------|------|---------------------|
| V1 | Cristian | termina un ciclo y lanza `/skill:revisar` (→) | el agente principal fija el punto de comparación (base de la rama o lo que Cristian diga) |
| V2 | agente principal | prepara el contexto de revisión (+) | escribe en `$TMPDIR`: diff, lista de commits, punteros a propuesta/diseño/PLAN, principios aplicables extraídos y reglas del repo |
| V3 | dos revisores | corren en paralelo, cada uno en un proceso `pi --print` fresco (+) | cada eje devuelve sus hallazgos (≤400 palabras, `archivo:línea`) sin poder tocar el repo |
| V4 | agente principal | filtra y agrega (→) | descarta falsos positivos y nits, presenta `## Spec` y `## Estándares` por separado sin ranking unificado; peor hallazgo por eje |
| V4b | agente principal | re-revisa tras arreglos (→) | solo el diff nuevo, sin repetir hallazgos ya posteados; a las 2 rondas para y escala a Cristian |
| V5 | Cristian | resuelve hallazgos y sigue `/commit` (sin cambio) | el flujo de cierre actual no se toca |

## Solución y patrón

La revisión pasa a dos procesos desechables con contexto limpio que solo leen.
Patrón: **scatter-gather** (fan-out de trabajadores independientes + agregación
sin mezcla), con comunicación por **punteros a contexto**, no copias.

## Decisiones clave

1. Subagente = subproceso `pi --print` vía bash, **sin extensión** — feature
   nativa; tu preferencia de no mantener código (`simplicidad-escalera-01`, propuesto).
2. Comunicación por punteros: diff y contexto en `$TMPDIR`, el prompt del
   revisor solo lleva rutas y brief — contexto fresco de verdad.
3. Revisores determinísticamente solo-lectura: `--tools read,grep,find,ls` (sin
   bash/edit/write); por eso el orquestador pre-extrae los principios aplicables
   en V2 — el revisor no puede ejecutar `principios.sh`.
4. Dos ejes en paralelo y agregación sin reranking — lo que `revisar` ya declara,
   hecho real; un eje no enmascara al otro.
5. Baseline de smells de Fowler como fichero de referencia en el directorio de
   `revisar`, cargado solo en revisión: judgement calls, la regla documentada del
   repo siempre gana, se salta lo que el tooling ya enforce.
6. Fallback explícito: si un subproceso falla, el agente principal avisa y revisa
   ese eje en su contexto, degradando con aviso (`agentes-fallback-01`, propuesto).
7. **Antis-esfuerzo y ruido acotados** (lecciones del blog del equipo Claude Code):
   - *Ruido*: el agregador descarta antes de mostrar — falsos positivos (código
     pre-existente que el diff no introdujo, hallazgos de solo-estilo/diagnóstico)
     y nits como hallazgos separados; cada hallazgo mostrado lleva evidencia
     `archivo:línea`, no inferencias de nombres.
   - *Convergencia*: máximo **2 rondas** de revisar→arreglar→re-revisar. En la
     segunda ronda se revisa solo el diff nuevo, sin repetir hallazgos ya
     posteados. Si sigue habiendo hallazgos tras 2 rondas, el agente para y
     escala a Cristian en vez de seguir iterando solo.

## Alternativas descartadas

| Opción | Por qué no |
|---|---|
| No hacer nada | la auto-revisión en contexto contaminado es el fallo que Matt documenta y el riesgo que ya declara tu skill |
| Extensión `subagent` de pi (ejemplo oficial) | código propio que mantener; tu veto explícito |
| Un solo revisor con ambos ejes | los ejes se contaminan; es lo que la separación existe para evitar |
| Revisores con bash "en modo lectura" (prosa) | la garantía sería prosa, no determinista (`agentes-decidir-01`, confirmado) |
| Consejo/swarm de 5–9 revisores especializados (wolfpack, review-council, convoys) | mucho coste y ruido para un flujo de una persona; se reabre si 2 ejes resultan insuficientes |
| Voto multi-agente sobre cada hallazgo (equipo Anthropic) | necesita ≥3 procesos extra por hallazgo; excesivo aquí — el filtrado en agregación cubre el 80% del ruido con cero procesos extra |

## Riesgos aceptados

- Cada revisión paga 2 procesos extra en tokens/tiempo — lo acepta Cristian.
- `pi --print` hereda `AGENTS.md` global y skills (contexto de más); se mitiga
  con un brief acotado — lo acepta Cristian.
- El cap de 2 rondas puede dejar hallazgos sin resolver en diffs malos; se
  acepta: la señal de "no converge en 2" es en sí un hallazgo útil para ti.

## Fuera de alcance

- Guardrails de git (P2), skill `retro`, poda de re-narración: propuestas aparte.
- Workers de implementación, worktrees, paralelismo de ciclos (P4): se reabre
  cuando la revisión aislada gane confianza (`agentes-incremental-01`).
- Cualquier extensión pi: solo si `--print` demuestra no bastar y Cristian lo aprueba.

## Criterios de aceptación

- [ ] **V2**: el diff, los commits y los punteros existen como ficheros en
  `$TMPDIR`; el prompt de cada revisor no pega su contenido.
- [ ] **V3**: cada eje corre en su propio proceso `pi` con sesión nueva (dos
  sesiones distintas verificables), no en el contexto del implementador.
- [ ] **V3**: los revisores no pueden modificar nada: allowlist sin bash, edit
  ni write (verificable intentando una escritura y viendo que la tool no existe).
- [ ] **V3**: cada informe ≤400 palabras, hallazgos con eje y `archivo:línea`.
- [ ] **V4**: los informes se presentan bajo dos encabezados separados, sin
  ranking unificado; una línea de peor hallazgo por eje.
- [ ] **V4**: si un subproceso falla, el agente principal lo dice y revisa ese
  eje en contexto; nunca falla en silencio.
- [ ] **V1**: sin `PLAN.md` ni propuesta, el eje Spec informa «no aplica» y el
  otro eje corre igual (comportamiento actual preservado).
- [ ] **V4**: el agregador no muestra falsos positivos (pre-existentes,
  solo-estilo) ni nits como hallazgos; todo hallazgo mostrado tiene `archivo:línea`.
- [ ] **V4b**: tras la 2ª ronda el agente para y escala; no hay bucle
  agente↔agente indefinido.
- [ ] **V4b**: la re-revisión lee solo el diff nuevo y no repite hallazgos ya
  posteados.
- [ ] **Invariante**: `revisar` no stagea, commitea ni integra; el cierre
  (`/commit`, `/rama-cerrar`) no cambia.

## Preguntas abiertas

- ¿Esfuerzo escalado por riesgo (modo rápido para diffs triviales / profundo
  para auth, migraciones, CI)? El equipo Anthropic lo aplica (Quick/Standard/Deep).
  Resuelve Cristian o se deriva al diseño; no bloquea el diseño.
- ~~¿Modelo de los revisores: el default (opus) o uno barato de `enabledModels`?~~
  Resuelta: el proveedor va fijado en Anthropic porque el revisor puede leer
  código de trabajo; el modelo y su calibración, en D9 del diseño.
- ¿`pi --print` anidado funciona sin fricción (auth, env, TTY) desde el bash de
  pi? Se verifica con un spike mínimo al empezar el diseño; bloquea el diseño.

## Referencias

- Skill a modificar: `pi/.pi/agent/skills/flujo/revisar/SKILL.md`.
- CLI nativa: `/opt/homebrew/lib/node_modules/@earendil-works/pi-coding-agent/docs/cli.md` (`--print`, `--tools`).
- Patrón: code-review y retro de mattpocock/skills @ `abeeaf9` (enlace en Problema).
- Contraste con otros repos (2026-11-23): equipo Claude Code — subagente fresco
  por diff, filtrado de falsos positivos, cap de rondas
  ([blog](https://claude.dev/blog/solving-code-review-at-anthropic/)); `/code-review`
  local oficial — subagente en background
  ([docs](https://code.claude.com/docs/en/code-review-local)); swarms multi-reviewer
  descartados por YAGNI (CodeBolt, Overdeck convoys, nitpicker, wolfpack,
  claude-code-review-council); extensiones pi descartadas por tu veto
  (pi-subagents, weasley-subagents, pi-flow).
- Principios: `agentes-decidir-01`, `agentes-incremental-01` (confirmados);
  `simplicidad-escalera-01`, `agentes-fallback-01` (propuestos).

## Revisiones

- **2026-11-23** — nace.
- **2026-11-23** — enmienda tras contrastar con otros repos: añade filtrado de
  ruido en agregación, cap de 2 rondas con re-revisión solo-diff-nuevo y pregunta
  abierta de esfuerzo por riesgo; registra alternativas swarm/voto descartadas.
- **2026-11-23** — aprobada por Cristian; se genera el diseño.
- **2026-12-01** — decisión 1 sustituida: los revisores se lanzan con la tool `subagent`
  (`parallel-subagents`), y el agente `revisor` fija modelo y tools de solo lectura
  en vez del comando `pi --print` inline.
