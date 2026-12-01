# fresh-context-review — diseño

- **Propuesta**: `docs/proposals/fresh-context-review.md` (aprobada el 2026-11-23)
- **Fecha**: 2026-11-23

## Mapa

- **Decisiones** — D1–D8, expanden las 7 decisiones clave de la propuesta + detalle.
- **Componentes y datos** — los 2 ficheros que cambian/nacen y el contrato de artefactos en `$TMPDIR`.
- **Comportamiento ante fallos** — fallo de subproceso, diff vacío, sin PLAN.
- **Criterios técnicos** — cada uno anclado a un V# / invariante de la propuesta.
- **Alternativas (detalle)** — las que no cabían en la propuesta + reapertura.
- **Evidencia** — spike ejecutado, fuentes del contraste.
- **Notas para el plan** — orden de construcción, tracer bullet, gaps.

## Decisiones

**D1 — Subagente = subproceso `pi --print` lanzado por bash desde la skill (propuesta decisión 1).**
Sin extensión propia ni paquete npm de subagentes. La orquestación es prosa de
`revisar/SKILL.md` + un comando de shell que el agente ejecuta; el aislamiento lo
da el CLI nativo. Sustituye a la extensión `subagent` de ejemplo y a
`pi-subagents`/`weasley-subagents`. `simplicidad-escalera-01` (propuesto) +
preferencia explícita de Cristian del 2026-11-23; `agentes-decidir-01`
(confirmado) para la parte determinista.
Comando canónico verificado en [spike](docs/design/fresh-context-review/spike-pi-print.md):

```sh
env -u PI_CODING_AGENT -u PI_SESSION_FILE -u PI_SESSION_ID \
    -u PI_MODEL -u PI_PROVIDER -u PI_REASONING_LEVEL \
  pi --model <modelo> --thinking off \
     --no-session --tools read,grep,find,ls --no-mcp \
     --print "<brief + rutas de artefactos>" > "$ARTEFACTOS/<eje>.md"
```

**D2 — Comunicación por punteros a `$TMPDIR`, no por copia (propuesta decisión 2).**
El orquestador escribe una vez los artefactos (ver §Componentes) y el brief del
revisor solo contiene rutas absolutas + las reglas de su eje. Nada de pegar el
diff ni la spec en el prompt: el revisor los lee con `read`. Mantiene el contexto
del revisor pequeño y fresco, y el del orquestador no se llena de contenido que
ya está en disco. Detalle: `$TMPDIR` se resuelve con `${TMPDIR:-/tmp}` y un
subdirectorio único por revisión (`mktemp -d`), para que revisiones y rondas no
se pisen.

**D3 — Solo-lectura estructural + pre-extracción de principios (propuesta decisión 3).**
`--tools read,grep,find,ls` (sin `bash`, `edit`, `write`): la imposibilidad de
modificar es estructural, verificada en spike §3. Consecuencia: el revisor no
puede ejecutar `principios.sh` ni `rg` vía bash; por eso el orquestador extrae
los principios aplicables en el paso V2 y los deja como fichero. El revisor
sí puede usar `grep`/`find`/`ls` sobre el repo para contrastar `archivo:línea`.
`AGENTS.md` del repo y del usuario se siguen cargando por defecto en el hijo
(bueno: el revisor conoce las reglas del repo); lo que **no** se hereda es la
historia de la conversación del implementador, gracias a `--no-session`.

**D4 — Dos ejes en paralelo, agregación sin reranking (propuesta decisión 4).**
Se lanzan los dos subprocesos en paralelo (dos invocaciones `bash` en la misma
turno, o `&` + `wait` si el harness lo permite; preferido: dos tool-calls `bash`
concurrentes). El agregador presenta `## Spec` y `## Estándares` por separado, sin
un ranking único y sin escoger un "ganador" entre ejes. La razón es la de la
propuesta: cada eje responde una pregunta distinta y no deben enmascararse.

**D5 — Baseline de smells como fichero de referencia en la skill (propuesta decisión 5).**
Nace `pi/.pi/agent/skills/flujo/revisar/SMELLS.md`: la lista de Fowler (Mysterious
Name, Duplicated Code, Feature Envy, Data Clumps, Primitive Obsession, Repeated
Switches, Shotgun Surgery, Divergent Change, Speculative Generality, Message
Chains, Middle Man, Refused Bequest) en formato qué-es → cómo-arreglar, con las
2 reglas que la acotan: *la regla documentada del repo siempre gana* y *cada smell
es un judgement call, nunca una violación dura*. Solo se carga en revisión (el
brief del eje Estándares apunta a su ruta); no va a `AGENTS.md` para no pagar
tokens en cada sesión. Fuente: `code-review` de mattpocock/skills @ `abeeaf9`.

**D6 — Fallback con aviso (propuesta decisión 6).**
Si un subproceso devuelve exit≠0, timeout o salida vacía/no parseable: el
orquestador lo dice explícitamente ("el eje X no pudo ejecutarse aislado, lo
reviso en contexto") y revisa ese eje en su propio contexto. Nunca falla en
silencio ni omite el eje sin decirlo. `agentes-fallback-01` (propuesto).

**D7 — Antis-esfuerzo y ruido acotados (propuesta decisión 7).**
Mecánica concreta:
- *Ruido*: en el brief de cada revisor se pide ya marcar por hallazgo `nuevo` vs
  `pre-existente` y `sustancia` vs `solo-estilo/diagnóstico`. El agregador, antes
  de mostrar, **descarta** los `pre-existente` y los `solo-estilo` y no muestra
  nits como hallazgos separados. Todo hallazgo mostrado lleva `archivo:línea` y
  su clasificación de eje; sin evidencia de línea, no se muestra.
- *Convergencia*: contador de rondas en el propio orquestador. Ronda 1 = revisión
  completa; tras arreglos de Cristian/agente, ronda 2 = se re-extrae solo el diff
  nuevo (commits/cambios desde la ronda 1) y se re-revisa solo eso, sin repetir
  hallazgos ya posteados (el orquestador pasa la lista de hallazgos ya reportados
  como "no-repetir" en el brief de la ronda 2). Si tras la ronda 2 sigue habiendo
  hallazgos, el orquestador **para y escala a Cristian** con el estado, en lugar
  de iterar una ronda 3.

**D8 — Aislamiento de entorno y no-herencia de sesión (detalle nuevo, no amplía alcance).**
Además de `--no-session`, se limpian `PI_CODING_AGENT`, `PI_SESSION_FILE`,
`PI_SESSION_ID`, `PI_MODEL`, `PI_PROVIDER`, `PI_REASONING_LEVEL` del entorno del
hijo (verificados presentes en el padre). Sin esto, el hijo reutiliza la
identidad de sesión del padre y podría escribir en su fichero de sesión.
No se usa `--no-skills` ni `--system-prompt` por defecto: heredar las reglas del
repo es deseable para el eje Estándares; solo se añadiría `--no-skills` si se
observa que las skills del usuario contaminan al revisor (condición de
reapertura, ver Alternativas).

**D9 — Modelo del revisor fijado en Anthropic (detalle).**
El modelo se pasa por `--model`: `anthropic/claude-sonnet-5-5`. El revisor lee
código que puede ser de trabajo, así que el proveedor va fijado y no se elige
por coste; el default del spike, `opencode-go/glm-5.3-flash`, no está entre los
proveedores autorizados para ese código. Calibración pendiente de Cristian: si
el eje Estándares devuelve demasiado ruido o pierde bugs, subir a
`claude-opus-5-5` del mismo proveedor. La propuesta deja el modelo
como pregunta abierta no bloqueante; este default la resuelve de forma
reversible sin cambiar alcance. Coste como dimensión a vigilar:
`ddia-coste-como-metrica-01` (propuesto).

## Componentes y datos

Cambian/nacen exactamente 2 ficheros versionados (paquete stow `pi`):

1. **`pi/.pi/agent/skills/flujo/revisar/SKILL.md`** — se reescribe la sección de
   los dos ejes para que la ejecución sea: fijar punto de comparación → escribir
   artefactos → lanzar 2 subprocesos → agregar con filtrado → (ronda 2 acotada).
   El resto (no stagear/commitear, reglas de contenido de cada eje, cierre) se
   mantiene.
2. **`pi/.pi/agent/skills/flujo/revisar/SMELLS.md`** — nuevo; baseline D5.

No nace ningún `.sh` propio: el comando canónico vive inline en la skill (es una
sola invocación parametrizable). Si creciera a >~15 líneas repetidas 2 veces,
candidato a extraer a `revisar/scripts/review-subagent.sh` — pero YAGNI hasta que
pase (`simplicidad-escalera-01`).

### Contrato de artefactos en `$TMPDIR` (por revisión)

Directorio único `$(mktemp -d)`, referenciado como `$ARTEFACTOS`:

| Fichero | Contenido | Lo consume |
|---|---|---|
| `diff.patch` | `git diff <base>...HEAD` (3 puntos) + diff del árbol si hay cambios sin commitear | ambos ejes |
| `commits.txt` | `git log <base>..HEAD --oneline` | ambos ejes |
| `spec-pointers.md` | rutas a propuesta/diseño/PLAN o línea «no aplica» | eje Spec |
| `principios.md` | salida de `principios.sh <dominios>` ya extraída | eje Estándares |
| `smells-pointer.txt` | ruta absoluta a `SMELLS.md` | eje Estándares |
| `no-repetir.md` (ronda 2) | hallazgos ya reportados | ambos ejes |
| `spec.md` / `estandares.md` | informe devuelto por cada eje | agregador |

Brief del revisor (inline en `--print`): rol del eje, las rutas anteriores, reglas
de clasificación ruido (D7), límite ≤400 palabras, formato
`archivo:línea — severidad — hallazgo — arreglo propuesto`, y la orden de no
modificar nada.

## Comportamiento ante fallos

- **Diff vacío o base que no resuelve** → fallar antes de lanzar subprocesos:
  `git rev-parse <base>` y diff no vacío son precondición (igual que en
  code-review de Matt); se informa y se pide base.
- **Subproceso falla (exit≠0/timeout/salida vacía)** → D6: aviso + ese eje en
  contexto del orquestador. La revisión no se aborta entera.
- **Modelo no disponible** (`model_not_supported`, visto en spike con un ID de
  `enabledModels` inexistente) → se detecta por exit≠0 y mensaje; el orquestador
  no cambia de modelo (D9) y aplica D6.
- **Sin `PLAN.md` ni propuesta** → eje Spec escribe «no aplica» en
  `spec-pointers.md` y el orquestador lanza solo el eje Estándares (no se lanza
  un subproceso Spec que no tiene contrato contra el que juzgar).
- **Ronda 2 no converge** → D7: parada y escalado, sin ronda 3.

## Criterios técnicos

Derivados cada uno de su padre en la propuesta:

- **de V2** — `$ARTEFACTOS` contiene `diff.patch`, `commits.txt`, los punteros;
  `grep -F "$(cat diff.patch)"` no aparece en el brief (el prompt no pega el diff).
- **de V3** — dos invocaciones `pi --print` distintas con `--no-session`; cada una
  abre sesión en memoria nueva (spike §1) y no deja fichero de sesión nuevo.
- **de V3** — `--tools read,grep,find,ls` exacto; la ausencia de `write`/`bash`
  es verificable pidiendo al revisor que intente escribir (spike §3).
- **de V3** — cada informe ≤400 palabras (`wc -w`), con `archivo:línea`.
- **de V4** — salida final bajo `## Spec` y `## Estándares`, sin ranking unificado.
- **de V4** — agregador filtra `pre-existente`/`solo-estilo` antes de mostrar.
- **de V4b** — existe contador de rondas; no se lanza ronda 3; ronda 2 usa
  `no-repetir.md` y diff nuevo.
- **de V4 (fallback)** — un subproceso forzado a fallar produce aviso + revisión
  en contexto, no silencio.
- **de V1** — sin PLAN/propuesta, `spec-pointers.md` dice «no aplica» y solo se
  lanza Estándares.
- **de Invariante** — la skill no ejecuta `git add/commit/merge/push` en ningún
  paso; el cierre `/commit` y `/rama-cerrar` no se toca.

## Alternativas (detalle)

- **`--no-skills` / `--system-prompt` mínimo para el revisor** — reduciría aún
  más el contexto heredado. Reapertura: activarlo si se observa que las skills del
  usuario distraen al revisor o le hacen re-invocar skills en vez de revisar.
- **Script `review-subagent.sh` propio** — encapsularía el comando canónico.
  Reapertura: cuando el comando se repita >2 veces o supere ~15 líneas en la skill.
- **`--fork` de la sesión del orquestador en vez de `--no-session`** — daría al
  revisor el contexto del padre: exactamente lo contrario de lo que busca esta
  feature. Descartado.
- **Voto multi-agente sobre cada hallazgo (Anthropic)** — ya en propuesta;
  detalle: requeriría ≥3 procesos por hallazgo dudoso; aquí el filtrado D7 cubre
  el ruido dominante sin procesos extra.
- **Modelo único fuerte para ambos ejes** — más recall, más coste. Reapertura:
  si con sonnet el eje Estándares pierde bugs reales (calibración D9).

## Evidencia

- Spike ejecutado (anidado, `--no-session`, allowlist, modelos): [docs/design/fresh-context-review/spike-pi-print.md](docs/design/fresh-context-review/spike-pi-print.md).
- Flags y tools: `/opt/homebrew/lib/node_modules/@earendil-works/pi-coding-agent/docs/cli.md` (`--print`, `--tools`, `--no-session`, `--no-mcp`, `--no-skills`).
- Patrón y baseline: `skills/engineering/code-review/SKILL.md` de mattpocock/skills @ `abeeaf9`.
- Ruido, cap de rondas, escalado por riesgo: [blog del equipo Claude Code](https://claude.dev/blog/solving-code-review-at-anthropic/).
- Revisión local como subagente: [docs `/code-review`](https://code.claude.com/docs/en/code-review-local).

## Notas para el plan

Una sola funcionalidad, un solo ciclo principal + tracer bullet (paquete stow
`pi`, scope de commit `pi`):

1. **Tracer bullet / ciclo 1 (fin-a-fin mínimo)**: editar `revisar/SKILL.md` para
   que el eje Estándares ya corra como subproceso con el comando canónico D1 y
   artefactos mínimos (`diff.patch`, `commits.txt`, `principios.md`). Verificar
   sobre un diff real de este repo que el informe vuelve y es solo-lectura. Esto
   cruza el sistema de punta a punta aunque el eje Spec siga temporalmente en
   contexto.
2. **Ciclo 2**: mover el eje Spec al mismo mecanismo + `spec-pointers.md` + rama
   «no aplica» sin PLAN. Agregación a dos encabezados.
3. **Ciclo 3**: `SMELLS.md` + brief de clasificación de ruido + filtrado en
   agregación (D5, D7 ruido).
4. **Ciclo 4**: contador de rondas, ronda 2 solo-diff-nuevo con `no-repetir.md`,
   parada/escalado (D7 convergencia) + rutas de fallo D6.

Toca solo el paquete stow `pi`; sin ADR que crear (decisión reversible, prosa de
skill) y sin cambios en `AGENTS.md` global ni en `CONTEXT.md` (el dotsfiles repo
no lo tiene). Gaps detectados para proponer a Cristian (sin escribir en
`aprendizaje.yaml` hasta que confirme):
- *Orquestación de subagentes por CLI* (limpieza de env, `--no-session`, CAP de
  rondas): decisión de diseño tomada sin principio propio específico.
- *Calibración de modelo por tarea de revisión* (sonnet vs opus por eje):
  pendiente de evidencia de uso.
