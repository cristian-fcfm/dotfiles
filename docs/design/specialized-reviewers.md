# specialized-reviewers — diseño

- **Propuesta**: `docs/proposals/specialized-reviewers.md` (aprobada el 2026-12-01)
- **Fecha**: 2026-12-01
- **Depende de**: `docs/adr/0004-proveedores-autorizados-para-codigo-de-trabajo.md`

Lector: un agente. Deriva de la propuesta y no amplía su alcance, criterios ni
riesgos. Lo que ya dice la propuesta se enlaza, no se repite.

## Mapa

- **Decisiones**: D1–D7 expanden las clave de la propuesta; D8–D12 son de detalle.
- **Componentes y datos**: agentes, nueva estructura de la skill y formato de hallazgo.
- **Agregación y rondas**: deduplicación, etiquetas, ronda 2.
- **Comportamiento ante fallos**.
- **Criterios técnicos**: T1–T10, cada uno con su V#.
- **Notas para el plan**.

## Decisiones

- **D1** (clave 1) — Reparto de los 9 puntos actuales de «Eje Estándares»
  (`pi/.pi/agent/skills/flujo/revisar/SKILL.md`), cada uno en **exactamente** una
  lente:
  - **Correctitud**: 1 Correctitud, 2 Errores y fallos, 3 Tests.
  - **Seguridad**: 4 Seguridad. Su texto absorbe «validación de entradas en
    límites de confianza», que sale del punto 2 (el 2 se queda con manejo de
    errores e idempotencia).
  - **Diseño**: 5 Principios, 6 Contexto del repo, 7 Mantenibilidad,
    8 Sobre-ingeniería, 9 Deuda marcada.
  Spec conserva sus 6 puntos sin cambios.
- **D2** (clave 2) — Ningún `revisor-*` declara un modelo de Claude; todos en
  `github-copilot/`. Se retira el `anthropic` fijado y su test (commit `4443725`).
- **D3** (clave 3) — Asignación lente → agente, escrita en la skill:
  Spec → `revisor-gemini`, Correctitud → `revisor-gpt`, Seguridad →
  `revisor-gpt`, Diseño → `revisor-gemini`. Modelos: `github-copilot/gpt-6.2-sol`
  y `github-copilot/gemini-4-neon`. Calibrar tras unas revisiones reales: qué
  lente/modelo aporta hallazgos que sobreviven al filtro.
- **D4** (clave 4) — `pi/.pi/agent/agents/revisor-gpt.md` y `revisor-gemini.md`,
  cuerpo idéntico (el de `revisor.md` actual, generalizado de «eje» a «lente»);
  solo cambian `name` y `model`. `revisor.md` se borra.
- **D5** (clave 5) — La skill lanza siempre las lentes que tocan (V2/V7) sin
  condición previa. La lente decide en su informe si no aplica (una línea).
- **D6** (clave 6) — Ver «Agregación y rondas».
- **D7** (clave 7) — Fallback idéntico al de hoy (§ Orquestación, paso 4), con
  «lente» en vez de «eje».
- **D8** (detalle) — `tools: read, grep, find, ls`, sin bash, como hoy;
  `thinking: medium` (el `off` actual era para Sonnet; Sol y Neon son de
  razonamiento y la búsqueda de bugs lo aprovecha). Calibrar con D3.
- **D9** (detalle) — Límite por informe: **300 palabras** por lente (antes 400
  para un Estándares con 9 puntos); Spec sigue en 400.
- **D10** (detalle) — Formato de hallazgo de las lentes: el actual de
  Estándares (`archivo:línea — severidad — clasificación — hallazgo — arreglo`),
  sin cambios; Spec conserva el suyo.
- **D11** (detalle) — Confirmación inicial de una línea con las tools: se
  mantiene en las cuatro tareas.
- **D12** (detalle) — Los artefactos (`$ARTEFACTOS`) no cambian: cada lente
  recibe solo los que usa (Correctitud y Seguridad: `diff.patch`, `commits.txt`;
  Diseño: además `principios.md` y `smells-pointer.txt`).

## Componentes y datos

```
pi/.pi/agent/
├── agents/
│   ├── revisor.md              # se borra (D4)
│   ├── revisor-gpt.md          # nuevo
│   └── revisor-gemini.md       # nuevo
└── skills/flujo/revisar/
    ├── SKILL.md                # reestructura (abajo)
    └── revisar.test.ts         # T1–T4
```

Estructura nueva de `SKILL.md` (lo no listado no cambia):

- **§ Dos ejes** → «Ejes y lentes»: Spec y Estándares siguen siendo los dos ejes
  que no se contaminan; Estándares se revisa con tres lentes. Tabla lente →
  agente (D3). Una sola llamada `subagent` con 4 tareas (3 sin Spec).
- **§ Orquestación** paso 3: lista de tareas; paso 4: «lente» (D7).
- **§ Eje Estándares**: intro común (brief, formato, clasificación) y tres
  subsecciones `### Lente Correctitud`, `### Lente Seguridad`,
  `### Lente Diseño`, cada una con sus puntos numerados **conservando el número
  original** (1–3, 4, 5–9) para que T2 los pueda contar.
- **§ Rondas** y **§ Cierre**: D6.

## Agregación y rondas

- **Presentación**: `## Spec` y `## Estándares` como hoy; dentro de Estándares,
  cada hallazgo lleva la etiqueta de su lente (`[correctitud]`…). Una línea por
  eje con su peor hallazgo.
- **Deduplicar**: dos hallazgos de lentes distintas sobre el mismo
  `archivo:línea` y el mismo problema se funden en uno con las dos etiquetas
  (`[correctitud, seguridad]`) y la severidad más alta. Mismo `archivo:línea` con
  problemas distintos: dos hallazgos.
- **Filtros**: los de hoy, aplicados por hallazgo después de deduplicar.
- **Ronda 2**: se relanzan solo Spec y las lentes con algún hallazgo mostrado
  (tras filtros) en la ronda 1, con el diff nuevo y `no-repetir.md`. No hay
  ronda 3, como hoy.

## Comportamiento ante fallos

- **Una lente falla** (exit≠0, timeout, modelo inexistente, salida vacía o sin
  formato): «la lente X no pudo ejecutarse aislada, la reviso en contexto» y se
  revisa en la sesión. No se cambia de modelo ni se relanza en el otro agente.
- **Fallan todas**: las cuatro se revisan en contexto, avisando; la revisión no
  se aborta.
- **La tool `subagent` no existe**: como hoy, ejes y lentes en secuencia en la
  sesión.

## Criterios técnicos

- **T1** (V2) — `revisar.test.ts`: existen `revisor-gpt.md` y
  `revisor-gemini.md` y no existe `revisor.md`; cada `model` empieza por
  `github-copilot/` y no contiene `claude`; `tools` es exactamente
  `read, grep, find, ls`; cuerpos idénticos.
- **T2** (V2) — Mismo test: los puntos numerados de las tres subsecciones
  `### Lente …` son exactamente {1..9}, sin repetidos.
- **T3** (V2) — Mismo test: la skill asigna cada lente y Spec a `revisor-gpt` o
  `revisor-gemini`, y no menciona `pi --print` ni `--model`.
- **T4** (V6) — Mismo test: se conserva el de «no se recurre al modelo por
  defecto».
- **T5** (V2) — Manual: `/skill:revisar` sobre una rama con `PLAN.md` muestra
  una llamada `subagent` con 4 tareas y la primera línea de cada informe lista
  `read, grep, find, ls`.
- **T6** (V3) — Manual: en un diff sin superficie de seguridad (p. ej. solo
  docs), la lente Seguridad responde en una línea.
- **T7** (V4) — Manual: el informe final no repite un `archivo:línea` con el
  mismo problema y mantiene Spec y Estándares separados.
- **T8** (V5) — Manual: en ronda 2, la llamada no incluye lentes sin hallazgos
  en la ronda 1.
- **T9** (V6) — Manual: con `model: github-copilot/no-existe` en
  `revisor-gemini.md`, Spec y Diseño se anuncian como revisadas en contexto.
  Restaurar después.
- **T10** (V7, invariante) — Manual: un kaizen sin `PLAN.md` lanza 3 tareas;
  `git diff` de la rama no toca `skills/flujo/revisar-pr/`.

Verificación automática:
`node --test pi/.pi/agent/skills/flujo/revisar/revisar.test.ts pi/.pi/agent/extensions/subagent/core.test.ts pi/.pi/agent/skills/flujo/revisar-pr/revisar-pr.test.ts`.

## Alternativas (detalle)

- **Un agente por lente** (`revisor-correctitud`…): cuatro ficheros casi
  iguales y el reparto de modelos disperso. Reapertura: si una lente necesita
  tools distintas.
- **Puntuación de severidad unificada entre lentes**: reintroduce el ranking que
  la skill prohíbe entre ejes; dentro de Estándares basta la severidad de cada
  hallazgo.

## Evidencia

- Ver Referencias de la propuesta (equipo frente a especialista, unión de
  lentes, personaje, autopreferencia).
- Catálogo de Copilot: `pi --list-models` (2026-12-01).

## Notas para el plan

- Rama: `feat/specialized-reviewers`; rama base, la que resuelva `/rama`.
- Orden: (1) T1 en rojo → agentes nuevos y borrar `revisor.md`;
  (2) T2–T3 en rojo → reestructurar la skill; (3) T5–T10 a mano en la propia
  rama (la primera revisión real es la de esta funcionalidad).
- *Tracer bullet*: antes del ciclo 2, una llamada `subagent` a mano con
  `revisor-gpt` sobre un diff pequeño para confirmar que `gpt-6.2-sol` responde
  con thinking medium y respeta el formato.
- Conflicto con `model-council`: ninguno de ficheros; ambas crean agentes en
  `agents/`. Una funcionalidad en vuelo a la vez: el orden lo decide Cristian.
- Gap: la especialización de revisores no tiene principio propio; enlaza con el
  gap «Revisar código ajeno…» y el de orquestación multi-agente ya registrados.
