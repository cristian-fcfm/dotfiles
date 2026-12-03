# specialized-reviewers

- **Estado**: aprobada
- **Fecha**: 2026-12-01
- **Diseño**: `docs/design/specialized-reviewers.md`
- **Petición**: «ok, seguri con propesta de revisores especializados usar modelo cometentes de gemini o gpt como sol o neon»
- **Depende de**: [ADR 0004](../adr/0004-proveedores-autorizados-para-codigo-de-trabajo.md) (Copilot autorizado para código de trabajo)

## Problema

`revisar` tiene dos revisores: Spec y Estándares. El de Estándares carga con nueve
puntos a la vez (correctitud, errores, tests, seguridad, principios, contexto,
mantenibilidad, poda, deuda) en 400 palabras, y lo que no le cabe no se dice.
Además, el código lo escribe Claude y lo revisa Claude: la misma familia comparte
puntos ciegos y tiende a favorecer su propio texto. Un bug de seguridad o un caso
límite pasa la revisión no porque esté bien, sino porque nadie miraba solo eso.

## Apetito

Un kaizen grande: dos definiciones de agente, reorganizar la skill `revisar` y su
test. Sin tocar la extensión `subagent` (su máximo de 4 tareas basta).

## Viaje del usuario

| # | Actor | Hace | El sistema responde |
|---|-------|------|---------------------|
| V1 → | Yo / el flujo | Invoco `/skill:revisar` (o llega al cierre de `kaizen`/`sdd`) | El agente prepara los artefactos como hoy |
| V2 → | Agente | Lanza la revisión | Una llamada `subagent` con 4 tareas: Spec, Correctitud, Seguridad y Diseño, cada una con un modelo GPT o Gemini vía Copilot |
| V3 + | Revisor | Revisa solo su lente | Hallazgos con `archivo:línea`; si su lente no aplica, una línea |
| V4 → | Agente | Agrega | Spec aparte; las tres lentes bajo Estándares, un hallazgo visto por dos lentes sale una vez con ambas etiquetas; filtros de hoy |
| V5 → | Agente | Ronda 2 tras arreglos | Relanza solo las lentes que tuvieron hallazgos, sobre el diff nuevo |
| V6 → | Revisor | Falla o su modelo no está disponible | El agente lo dice y revisa esa lente en contexto; nunca cambia de modelo |
| V7 → | Agente | No hay `PLAN.md` ni propuesta | Lanza las tres lentes, sin Spec |

## Solución y patrón

Que cada riesgo tenga un revisor que solo mire eso, y que ninguno sea de la
familia que escribió el código. Patrón: **equipo de revisores con alcance fijo**
(*fixed-scope reviewer team*): todas las lentes corren siempre y en paralelo, y se
unen sus hallazgos (*union*). La especialización es de **alcance** (un checklist
distinto por lente), no de personaje: un rol sin checklist propio no aporta.

## Decisiones clave

1. Estándares se parte en tres lentes: **Correctitud** (puntos 1–3: bordes, errores, tests), **Seguridad** (punto 4 más validación en límites de confianza) y **Diseño** (puntos 5–9: principios, contexto, mantenibilidad, poda, `YAGNI`). Spec no cambia — cabe en el máximo de 4 tareas y ningún punto actual se pierde.
2. Ningún revisor es Claude: GPT y Gemini vía Copilot — revisor de otra familia que el implementador (autopreferencia, errores correlacionados); el ADR 0004 lo permite y sustituye el `anthropic` fijado en `fix(pi)` `4443725`.
3. Modelos `gpt-6.2-sol` y `gemini-4-neon`: GPT para Correctitud y Seguridad, Gemini para Spec y Diseño — reparto inicial sin evidencia, se calibra; Sol y no Astra porque `revisar` corre en cada cambio.
4. Dos agentes, `revisor-gpt` y `revisor-gemini`: la lente va en la tarea, el modelo en el agente; `revisor` se retira — dos ficheros en vez de cuatro (`simplicidad-escalera-01`).
5. Todas las lentes corren siempre, sin decidir antes si «aplican» — esa decisión puede fallar y es justo donde se escapa lo que nadie miraba; si no aplica, una línea (`agentes-decidir-01`).
6. Agregación: Spec aparte; Estándares con sus tres lentes; deduplicar por `archivo:línea`; se mantienen los filtros (pre-existente, solo-estilo, sin línea) y el tope de 2 rondas.
7. Un fallo nunca cambia de modelo: esa lente se revisa en contexto, avisando (ADR 0004).

## Alternativas descartadas

| Opción | Por qué no |
|---|---|
| No hacer nada | Un revisor con nueve puntos en 400 palabras, y de la misma familia que el implementador |
| Correr N veces el revisor generalista | Recupera parte de la cobertura más barato, pero con la misma familia y los mismos puntos ciegos |
| Lentes que se lanzan solo «si aplican» (enjambre) | En el experimento citado el enjambre saltó especialistas y aun así dijo «completado» |
| Una lente de UX/accesibilidad | No hay cuarto hueco con Spec; se reabre en repos de frontend |
| Mantener Claude (`anthropic`) en los revisores | El ADR 0004 ya no lo exige y es la misma familia que escribe |

## Riesgos aceptados

- Coste: 4 llamadas por revisión en vez de 2; en el experimento citado, el equipo costó ~4× el generalista. Lo acepta Cristian; se mide tras las primeras (`ddia-coste-como-metrica-01`).
- Más hallazgos también es más ruido: lo contienen los filtros actuales y la deduplicación. Lo acepta Cristian.
- La evidencia es mixta: un solo especialista no supera al generalista y el «personaje» no cambia nada; lo que ayuda es un equipo que cubre todo con alcances distintos. Lo acepta Cristian.
- Los nombres de modelos de Copilot cambian: un revisor con modelo retirado falla visible (V6). Lo acepta Cristian.

## Fuera de alcance

- `revisar-pr`: mantiene su propio chequeo de proveedor y su revisor.
- Cambios en la extensión `subagent` (más de 4 tareas, modelo por tarea).
- Una lente de rendimiento o de UX. Se reabre si una revisión deja pasar un fallo de ese tipo.

## Criterios de aceptación

- [ ] **V2**: con `PLAN.md`, `/skill:revisar` hace una sola llamada `subagent` con 4 tareas: Spec, Correctitud, Seguridad y Diseño.
- [ ] **V2**: un test falla si un `revisor-*` declara un modelo de Claude o fuera de `github-copilot/`, o una tool fuera de `read, grep, find, ls`.
- [ ] **V2**: un test falla si alguno de los 9 puntos actuales de Estándares no está en exactamente una lente.
- [ ] **V3**: una lente sin nada que decir responde en una línea, sin hallazgos de relleno.
- [ ] **V4**: un mismo `archivo:línea` reportado por dos lentes aparece una sola vez, con las dos etiquetas.
- [ ] **V4**: Spec y Estándares siguen en secciones separadas, sin ranking común.
- [ ] **V5**: en la ronda 2, una lente sin hallazgos en la ronda 1 no se relanza.
- [ ] **V6**: con un revisor apuntando a un modelo inexistente, el informe dice «la lente X no pudo ejecutarse aislada» y esa lente se revisa en contexto.
- [ ] **V7**: sin `PLAN.md` ni propuesta, la llamada lleva 3 tareas.
- [ ] **Invariante**: `revisar-pr` no cambia.

## Preguntas abiertas

—

## Referencias

- Skill que cambia: `pi/.pi/agent/skills/flujo/revisar/SKILL.md` § Dos ejes, § Eje Estándares; agente `pi/.pi/agent/agents/revisor.md`.
- Equipo frente a especialista y enjambre: [Security Review: Specialist Agent or Your Coding Agent?](https://programmingtheloop.com/architecture/specialist-or-coding-agent/); ensemble por lentes con unión: [MultiVer](https://arxiv.org/abs/2602.17875); el personaje no aporta: [RovoDev, Atlassian](https://dl.acm.org/doi/pdf/10.1145/3786583.3786851).
- Autopreferencia: [LLM Evaluators Recognize and Favor Their Own Generations](https://arxiv.org/abs/2404.13076).
- Principios: `agentes-decidir-01` (confirmado); `simplicidad-escalera-01`, `agentes-topologia-por-dependencia`, `ddia-coste-como-metrica-01` (propuestos).

## Revisiones

- **2026-12-01** — nace.
- **2026-12-01** — aprobada.
