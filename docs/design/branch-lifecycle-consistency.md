# branch-lifecycle-consistency — diseño

- **Propuesta**: `docs/proposals/branch-lifecycle-consistency.md` (aprobada el 2026-11-25)
- **Fecha**: 2026-11-25

Lector: un agente. Deriva de la propuesta y no amplía su alcance, criterios ni
riesgos. Lo que ya dice la propuesta se enlaza, no se repite.

## Mapa

- **Decisiones** — D1–D8: declaración y resolución de la base, cierre, descarte, AGENTS.
- **Componentes y datos** — 3 ficheros de prosa; ningún código.
- **Comportamiento ante fallos** — base irresoluble, plan sin `Base`, integración fallida.
- **Criterios técnicos** — T1–T8, cada uno con su V#.
- **Notas para el plan** — ciclos y verificación (estática + escenarios + dogfooding).

## Decisiones

- **D1** (clave 1; resuelve la pregunta abierta) — Un repo declara su base con una
  línea en su `AGENTS.md`: `Rama base: \`<nombre>\``. Literal y buscable; el agente
  ya tiene ese fichero en contexto, no hace falta leer nada más.
- **D2** (clave 1) — Resolución en `/rama`, en orden, deteniéndose en la primera que
  dé resultado:
  1. la línea `Rama base:` del `AGENTS.md` del repo;
  2. `git symbolic-ref --short refs/remotes/origin/HEAD`, quitando el prefijo
     `origin/` (en este repo da `main`);
  3. preguntar a Cristian, sin crear nada.
  La base elegida y su origen («declarada en AGENTS.md» / «origin/HEAD») se dicen
  en las comprobaciones previas, antes del plan. Si la rama resuelta no existe en
  local, se dice y se pregunta.
- **D3** (detalle) — «¿Dónde estoy?» pasa a comparar con la base resuelta: si la
  rama actual no es `<base>`, se para y se pide volver a ella (hoy dice «si estás
  en una rama de funcionalidad», que no es verificable).
- **D4** (clave 3) — En «¿Hay cambios sin commitear?»: si los cambios son
  exactamente `docs/proposals/<slug>.md`, `docs/design/<slug>.md` y, si existe,
  `docs/design/<slug>/`, se recomienda `/commit` en la base con
  `docs: registrar propuesta y diseño de <slug>` y se espera. `stash` queda solo
  para cambios ajenos a la funcionalidad. Cualquier otra mezcla: comportamiento
  actual (decir qué son y esperar).
- **D5** (clave 2) — `/rama-cerrar` §1: `<base>` = valor de la cabecera `Base` de
  `PLAN.md` (el nombre, sin el sha). Sin `PLAN.md` o sin `Base`, aplica D2 y lo
  dice. El resto del prompt ya usa `<base>` y no cambia.
- **D6** (clave 4) — Cierre en la rama: el paso «Enséñame qué entra» añade a la
  lista el commit de cierre `docs: marcar <slug> como construida`. Tras el OK, y
  **antes** de integrar: editar el estado de la propuesta a `construida`, añadir a
  «Revisiones» `**<fecha>** — construida: <N> ciclos; integrada en \`<base>\``
  (sin hashes: el rebase los cambia), `git add` de ese fichero solo y `git commit`.
  El §6 deja de decir «queda pendiente para el próximo `/commit`» y comprueba
  `git status --short` vacío.
- **D7** (detalle, derivado de la clave 4) — Descarte: tras la confirmación
  explícita y el borrado de la rama, en `<base>` se marca la propuesta
  `descartada` con motivo en «Revisiones» y se commitea
  `docs: marcar <slug> como descartada`, mostrado en la misma confirmación. El
  descarte también termina con árbol limpio.
- **D8** (clave 5) — `AGENTS.md` global:
  - `:119` → «Aislamiento: varios ciclos → rama propia con `/rama`; un solo ciclo
    (kaizen, fix suelto) → sobre la rama base, sin rama ni `PLAN.md`.» (sin cambio
    de fondo, solo se nombra el caso).
  - `:124` → «Una funcionalidad de varios ciclos = una rama = un plan = una
    propuesta.»
  - Añadir bajo «Aislamiento por funcionalidad»: «La rama base de cada repo la
    resuelve `/rama` (línea `Rama base:` del `AGENTS.md` del repo, si no
    `origin/HEAD`) y queda en la cabecera de `PLAN.md`.»

## Componentes y datos

| Fichero | Cambia |
|---|---|
| `pi/.pi/agent/prompts/rama.md` | §1 base (D2), «¿Dónde estoy?» (D3), cambios sin commitear (D4) |
| `pi/.pi/agent/prompts/rama-cerrar.md` | §1 base (D5), §3 y §4 cierre (D6), §6 (D6), descarte (D7) |
| `pi/.pi/agent/AGENTS.md` | `:119`, `:124` y una línea nueva (D8) |

La plantilla `skills/flujo/propuesta/templates/PLAN.md:4` ya tiene
`**Base**: \`<base>\` en \`<sha corto>\``; no cambia.

## Comportamiento ante fallos

- **Sin declaración ni `origin/HEAD`** (`symbolic-ref` con exit ≠ 0) → preguntar;
  no crear rama ni plan.
- **Base resuelta inexistente en local** → decirlo y preguntar; no hacer
  `git switch -c` desde una ref que no existe.
- **`PLAN.md` sin `Base`** en `/rama-cerrar` → D2 y avisar de que el plan es
  antiguo.
- **Integración fallida tras el commit de cierre** → riesgo aceptado en la
  propuesta: el commit queda en la rama; se resuelve con el flujo de conflictos
  existente o se descarta (D7 lo pasa a `descartada`).

## Criterios técnicos

- **T1** (V4, invariante) — `rg -n '`dev`' pi/.pi/agent/prompts/rama.md
  pi/.pi/agent/prompts/rama-cerrar.md` no encuentra `dev` como base.
- **T2** (V6) — `AGENTS.md` contiene «varios ciclos = una rama» y no contiene
  «Una funcionalidad = una rama».
- **T3** (V1) — Escenario en repo temporal con remoto `origin` cuyo HEAD es
  `main`, sin `AGENTS.md`: `pi -p --no-session "/rama demo"` anuncia base `main`
  y no crea ramas (`git branch` sin cambios).
- **T4** (V1) — Mismo repo con `AGENTS.md` que contiene ``Rama base: `dev` `` y
  una rama `dev`: anuncia `dev`.
- **T5** (V1) — Repo sin remoto ni declaración: pregunta la base y no crea nada.
- **T6** (V2) — Con `docs/proposals/demo.md` sin trackear en la base: recomienda
  `/commit` en la base, no `stash`.
- **T7** (V3) — En el escenario T3, el plan que `/rama` enseña antes de crear
  lleva `Base: main en <sha>` (en modo `-p` no hay OK, así que se valida el plan
  mostrado, no el fichero).
- **T8** (V5) — Dogfooding: cerrar esta rama con el `/rama-cerrar` nuevo deja la
  propuesta `construida` en `main` y `git status --short` vacío.

T3–T6 dependen del modelo; se ejecutan una vez cada uno con el modelo por
defecto y el resultado se anota en la bitácora (`agentes-fiabilidad-01`).

## Alternativas (detalle)

- **Declarar la base en `.pi/settings.json` del repo** — pi no tiene ese ajuste;
  inventarlo exigiría extensión. Se reabre si pi lo añade.
- **Leer la base de `git config init.defaultBranch`** — es la rama de repos
  nuevos de la máquina, no la del repo.
- **Hashes en la línea de «Revisiones»** — cambian con el rebase de `/rama-cerrar`;
  `git log --grep <slug>` los encuentra después.

## Evidencia

- `origin/HEAD` en este repo: `git symbolic-ref --short refs/remotes/origin/HEAD` → `origin/main`.
- Fricción: propuesta § Problema y commit `86652b7`.

## Notas para el plan

Paquete stow `pi`, scope `pi`. Dos motivos de cambio → dos commits:

1. **`rama.md`** (D2–D4) — `fix(pi)`: resolver la base del repo al abrir rama.
2. **`rama-cerrar.md`** (D5–D7) — `fix(pi)`: integrar en la base del plan y
   cerrar la propuesta en la rama.
3. **`AGENTS.md`** (D8) — `docs(pi)`: unificar la regla de aislamiento.

Son tres commits si D8 se separa de los prompts; D8 no depende de ellos. Ciclos:
uno por fichero, en ese orden, cada uno con su verificación (T1–T6 tras el ciclo
1–2, T2 tras el 3). T8 se cumple al cerrar esta rama con el prompt nuevo: requiere
`/reload` antes de `/rama-cerrar` (stow ya enlaza el checkout, así que la rama
activa es la que se ejecuta).

Sin `CONTEXT.md` ni ADR (prosa reversible).
