# branch-lifecycle-consistency

- **Estado**: construida
- **Fecha**: 2026-11-25
- **Diseño**: `docs/design/branch-lifecycle-consistency.md`

## Problema

Al abrir `fix/prompt-template-arguments` con `/rama`, el prompt mandaba partir de
`dev`, que en este repo no existe: tuve que decidir a mano que la base era `main`.
La propuesta y el diseño, recién escritos sin commitear, bloquearon la creación y
acabaron viajando por `stash`. Al cerrar, `/rama-cerrar` vuelve a fijar `dev`,
marca la propuesta `construida` **después** de integrar y deja ese cambio suelto,
así que el flujo que exige árbol limpio termina con el árbol sucio y otro `/commit`.
Además `AGENTS.md` se contradice: un ciclo va «sobre la rama base, sin rama» y, seis
líneas después, «una funcionalidad = una rama». Cada funcionalidad que construya
repite estas fricciones hasta que el ciclo de ramas sea coherente.

## Apetito

Una rama de pocos ciclos. Solo prosa en dos prompts y `AGENTS.md`; sin código.

## Viaje del usuario

| # | Actor | Hace | El sistema responde |
|---|-------|------|---------------------|
| V1 → | Cristian | teclea `/rama <slug>` en cualquier repo | el agente resuelve la base del repo (no `dev` fijo) y la dice antes de crear |
| V2 → | Cristian | tiene sin commitear la propuesta y el diseño de ese slug | el agente propone commitearlos en la base antes de crear la rama, sin `stash` |
| V3 → | agente | escribe `PLAN.md` | la cabecera `Base` registra la base resuelta y su sha |
| V4 → | Cristian | teclea `/rama-cerrar` | el agente integra en la `Base` del plan, no en `dev` |
| V5 → | Cristian | aprueba qué entra en `/rama-cerrar` | el cierre de la propuesta (`construida`) entra como commit en la rama antes de integrar; el comando termina con árbol limpio |
| V6 → | Cristian | hace un cambio de un solo ciclo (kaizen, fix suelto) | `AGENTS.md` dice una sola regla: va sobre la base sin rama ni `PLAN.md` |

## Solución y patrón

La base se **resuelve una vez y se registra** en el plan; el resto del ciclo la lee
de ahí en vez de suponerla. El cierre de la propuesta pasa a ser parte del trabajo
de la rama, no un residuo posterior. Patrón: **fuente única de verdad** (la cabecera
de `PLAN.md`) + **cierre atómico** (todo lo de la funcionalidad entra en la
integración).

## Decisiones clave

1. Orden para resolver la base en `/rama`: rama base declarada en el `AGENTS.md` del repo → `origin/HEAD` → preguntar — los repos de trabajo pueden usar `dev`, este usa `main`; nunca se adivina.
2. `/rama-cerrar` lee la base de la cabecera `Base` de `PLAN.md`; sin plan, aplica el mismo orden que `/rama` — una fuente, sin segundo `dev` fijo.
3. Si la propuesta y el diseño del slug están sin commitear en la base, `/rama` recomienda `/commit` allí antes de crear la rama — la propuesta vive en la base (AGENTS.md:127).
4. El cambio a `construida` se commitea en la rama dentro de `/rama-cerrar`, mostrado en el paso «qué entra» y con el mismo OK — invocar `/rama-cerrar` ya es la petición de commitear (AGENTS.md:175-178).
5. Se mantiene la excepción de un solo ciclo sobre la base; `AGENTS.md` pasa a «una funcionalidad de varios ciclos = una rama» — `kaizen` y `revisar` ya asumen esa excepción.

## Alternativas descartadas

| Opción | Por qué no |
|---|---|
| No hacer nada | Cada funcionalidad repite la base a mano y un `/commit` extra al cerrar |
| `main` fijo en vez de `dev` | Rompe los repos que sí usan `dev` |
| Script `base-branch.sh` | Una línea de git y una regla de prosa bastan (`simplicidad-escalera-01`, propuesto) |
| Toda funcionalidad con rama, también un ciclo | Contradice `kaizen` y añade ceremonia a cambios de un commit |
| Marcar `construida` en la base tras integrar (hoy) | Deja el árbol sucio justo al terminar |

## Riesgos aceptados

- `origin/HEAD` puede faltar o estar desactualizado en un clon; entonces el agente pregunta. Lo acepta Cristian.
- Si la integración falla tras commitear `construida` en la rama, la propuesta dice `construida` en una rama no integrada; se corrige al resolver el conflicto o al descartar. Lo acepta Cristian.

## Fuera de alcance

- La revisión (`revisar`) y su base de comparación: propuesta `consistent-review-pipeline`.
- Push, publicación de ramas y PRs: siguen siendo decisión aparte.
- Repos sin remoto `origin`: el agente pregunta la base (cubierto por la decisión 1).

## Criterios de aceptación

- [ ] **V1**: en un repo con `origin/HEAD → main` y sin declaración en `AGENTS.md`, `/rama` anuncia base `main`.
- [ ] **V1**: con una rama base declarada en el `AGENTS.md` del repo, esa gana a `origin/HEAD`.
- [ ] **V1**: sin declaración ni `origin/HEAD`, `/rama` pregunta y no crea nada.
- [ ] **V2**: con propuesta y diseño del slug sin commitear, `/rama` recomienda `/commit` en la base y no sugiere `stash` como primera opción.
- [ ] **V3**: `PLAN.md` creado tiene `Base: <base resuelta> en <sha>`.
- [ ] **V4**: `/rama-cerrar` integra en la `Base` del plan; ningún prompt contiene `dev` como base fija.
- [ ] **V5**: tras `/rama-cerrar`, la propuesta está `construida` en la base y `git status --short` está vacío.
- [ ] **V6**: `AGENTS.md` no contiene dos reglas de aislamiento contradictorias.

## Preguntas abiertas

- ¿Con qué texto se declara la rama base en el `AGENTS.md` de un repo (p. ej. `Rama base: dev`)? Lo decide el diseño; no bloquea la propuesta.

## Referencias

- `pi/.pi/agent/prompts/rama.md:22`, `rama-cerrar.md:18` y `:112-114`.
- `pi/.pi/agent/AGENTS.md:119` y `:124`.
- `pi/.pi/agent/skills/flujo/propuesta/templates/PLAN.md:4` (cabecera `Base`).
- Fricción observada: rama `fix/prompt-template-arguments` y commit `86652b7`.
- Principios: `agentes-decidir-01` (confirmado); `simplicidad-escalera-01` (propuesto).

## Revisiones

- **2026-11-25** — nace.
- **2026-11-25** — aprobada por Cristian; se genera el diseño.
- **2026-11-25** — construida: 4 ciclos; integrada en `main`.
