# model-council

- **Estado**: construida
- **Fecha**: 2026-12-01
- **Diseño**: `docs/design/model-council.md`
- **Depende de**: [ADR 0004](../adr/0004-proveedores-autorizados-para-codigo-de-trabajo.md) (qué modelos pueden leer código de trabajo)

## Problema

Mis propuestas las escribe un solo modelo, y salen con sus puntos ciegos: los
escenarios y riesgos que no se le ocurren a Claude no se le ocurren a nadie hasta
el build o producción. Yo solo puedo auditar lo escrito, no lo que falta. Pedir a
otros modelos que critiquen el borrador no basta: anclados a él, buscan huecos
dentro de su marco en vez de plantear otro. Y leer tres propuestas para elegir
triplica mi puerta humana. Quiero **una** propuesta nacida de varias miradas
independientes.

## Apetito

Un kaizen: tres definiciones de agente, un paso nuevo en la skill `propuesta`,
un recuento de votos determinista y un test. Sin tocar la extensión `subagent`.

## Viaje del usuario

| # | Actor | Hace | El sistema responde |
|---|-------|------|---------------------|
| V1 → | Yo | Pido una propuesta nueva (`/skill:propuesta <idea>`) | El agente explora y alinea conmigo como hoy, pero **no** redacta borrador |
| V2 + | Agente | Convoca al consejo | Lanza en paralelo tres consejeros de solo lectura (Claude, GPT, Gemini vía Copilot) con mis mensajes literales y rutas del repo; sin borrador ni resumen suyo |
| V3 + | Consejero | Explora el repo con contexto limpio | Devuelve una propuesta completa con la plantilla de siempre |
| V4 + | Agente | Abre la votación | Guarda las propuestas barajadas como A, B y C en un directorio temporal, sin rastro de su autor, y pide a cada consejero que las ordene todas |
| V5 + | Agente | Cuenta los votos | Descarta el voto de cada consejero sobre su propia propuesta; la más votada es la vertebral |
| V6 + | Agente | Va a sintetizar | Comprueba que la sesión corre en Opus; si no, para y me pide `/model` |
| V7 + | Agente | Sintetiza | Sobre la vertebral, suma escenarios y riesgos de las otras y lleva sus patrones a alternativas |
| V8 → | Agente | Me enseña la propuesta | Una sola propuesta y un resumen de ≤5 líneas: consejeros que respondieron, recuento de votos con el autor de la vertebral, y los riesgos compartidos que no integró con su motivo |
| V9 + | Consejero | Falla o su modelo no está disponible | El agente lo dice y sigue con el resto; nunca cambia a un modelo fuera del ADR 0004 |

## Solución y patrón

Que la propuesta que llega a mi puerta salga de tres propuestas independientes
de familias distintas, elegida la base por votación anónima y sintetizada por
quien conoce la conversación, sin que yo lea más. Patrón: **consejo de modelos**
(*llm-council* de Karpathy: generación a ciegas → ranking anónimo entre pares →
síntesis), con una variante: el voto de cada modelo sobre su propia propuesta
no cuenta. El voto final sigue siendo mío.

## Decisiones clave

1. Los consejeros escriben propuestas completas **sin ver borrador ni resumen del agente** — sin ancla, cada uno puede replantear el problema.
2. Tres consejeros de gama alta, uno por familia, en `github-copilot` (`claude-opus-5.5`, `gpt-6.2-astra`, `gemini-4-neon`): un agente por familia, mismo prompt, tools `read, grep, find, ls` — diversidad dentro del ADR 0004; el límite lo pone el harness (`agentes-least-power`).
3. Los encargos llevan mis mensajes **literales** (y la pregunta del agente que respondan) más rutas; nunca una paráfrasis — evita el problema del intermediario (`agentes-orquestacion-contexto`).
4. Ranking anónimo: propuestas barajadas como A/B/C, y el voto de cada consejero sobre la suya se **descarta** — los modelos reconocen y favorecen lo suyo aunque vaya anónimo, y la autoría la conozco yo, no hace falta que la oculten ellos.
5. La vertebral la decide el recuento (Borda), **no el sintetizador** — así la identidad de los modelos no pesa en la elección; un empate lo desempata el sintetizador con motivo visible en el resumen (`agentes-decidir-01`).
6. Sintetiza la sesión principal en Opus, la única que conoce la conversación: unión de escenarios y riesgos, patrones no elegidos a alternativas. Propuestas y votos viven en `$TMPDIR` y no se commitean: la votación anónima ya protege la elección, y lo auditable va al resumen.
7. Una ronda de propuestas y una de votación, solo en propuestas nuevas; las enmiendas no convocan al consejo salvo que lo pida (`agentes-limites-ejecucion`).

## Alternativas descartadas

| Opción | Por qué no |
|---|---|
| No hacer nada | La propuesta sigue saliendo con los puntos ciegos de un solo modelo |
| Consejeros que critican el borrador (versión aprobada antes) | Anclados al marco del borrador; criticar sirve para cazar errores, y eso ya lo hace `revisar` |
| Tres propuestas y yo elijo | Triplica mi lectura |
| El sintetizador elige la vertebral (versión anterior) | Sabe qué propuesta es de qué modelo y es Claude: sesgo de familia en la decisión que más pesa |
| Ranking contando el voto propio (como Karpathy) | Los modelos reconocen su propio texto y lo favorecen; anonimizar no basta |
| Síntesis por un subagente Opus | No conoce la conversación ni mis decisiones; otro intermediario |

## Riesgos aceptados

- Coste y latencia: seis llamadas en dos rondas encadenadas (proponer, votar) por propuesta nueva. Lo acepta Cristian; se mide tras las primeras (`ddia-coste-como-metrica-01`).
- Síntesis «Frankenstein» que mezcle diseños incompatibles: lo frena la vertebral única. Lo acepta Cristian.
- Sin la conversación, un consejero puede proponer algo que ya descarté: la síntesis lo descarta citando mi mensaje. Lo acepta Cristian.
- El sintetizador conoce la autoría al sumar riesgos de las otras: ya no elige la base, y los riesgos compartidos que descarte salen en el resumen. Sin registro commiteado, omitir un riesgo que solo vio una propuesta no se puede auditar después. Lo acepta Cristian.
- Con dos votos por propuesta hay empates: los desempata el sintetizador, a la vista en el resumen. Con solo dos propuestas y el tercer consejero caído también al votar, el empate es seguro (`1 · 1`): la vertebral la elige siempre el sintetizador, conociendo la autoría. Lo acepta Cristian.
- Los nombres de modelos de Copilot cambian: un consejero con modelo retirado falla de forma visible (V9). Lo acepta Cristian.

## Fuera de alcance

- El consejo en `revisar`, `revisar-pr` o `disenar`. Se reabre si una propuesta con consejo sigue fallando en el build por un escenario que nadie vio.
- Más rondas (debate, segunda votación).
- Routing de modelos (Jev o un modelo virtual): propuesta aparte.
- Relajar el `anthropic` fijado en `revisar` y `revisar-pr`; cambios en la extensión `subagent`.

## Criterios de aceptación

- [ ] **V2**: una propuesta nueva lanza una sola llamada `subagent` con tres tareas, antes de que exista `docs/proposals/<slug>.md`.
- [ ] **V2**: cada tarea lleva mis mensajes literales entre comillas y rutas; ni borrador ni resumen del agente.
- [ ] **V3**: un test falla si algún `consejero-*` declara un modelo fuera de `github-copilot/` o una tool fuera de `read, grep, find, ls`.
- [ ] **V4**: las propuestas que leen los votantes se llaman A, B y C, y ni sus rutas ni su contenido nombran a ningún modelo.
- [ ] **V5**: la vertebral es la ganadora del recuento sin votos propios, y el resumen muestra el recuento que lo prueba.
- [ ] **V6**: con la sesión en Sonnet, el agente para antes de sintetizar, pide `/model` y no escribe la propuesta.
- [ ] **V7**: cada patrón no elegido aparece en «Alternativas descartadas», y todo riesgo presente en dos o más propuestas está en la final o nombrado en el resumen con su motivo.
- [ ] **V8**: la propuesta final cumple el tope de 150 líneas y el resumen tiene ≤5 líneas.
- [ ] **V9**: con un consejero apuntando a un modelo inexistente, se vota y sintetiza con los otros dos y el resumen nombra la ausencia.
- [ ] **Invariante**: tras el consejo, `git status` solo muestra la propuesta; nada del consejo se commitea.
- [ ] **V1**: una enmienda (paso 6 de `propuesta`) no convoca al consejo salvo que lo pida.

## Preguntas abiertas

—

## Referencias

- ADR: `docs/adr/0004-proveedores-autorizados-para-codigo-de-trabajo.md`.
- Patrón: [karpathy/llm-council](https://github.com/karpathy/llm-council); [Mixture-of-Agents](https://arxiv.org/abs/2406.04692).
- Sesgo de autopreferencia: [LLM Evaluators Recognize and Favor Their Own Generations](https://arxiv.org/abs/2404.13076).
- Por qué no criticar el borrador: [Review Rarely Beats the Stronger Model](https://arxiv.org/html/2610.15897); anclaje en jueces LLM: [arXiv 2608.25869](https://arxiv.org/abs/2608.25869).
- Extensión que se reusa: `pi/.pi/agent/extensions/subagent/core.ts` (`buildArgs`: el `model` del agente gana al de la sesión).
- Skill que cambia: `pi/.pi/agent/skills/flujo/propuesta/SKILL.md` § 2–4.
- Principios: `agentes-incremental-01`, `agentes-decidir-01` (confirmados); `simplicidad-escalera-01`, `agentes-least-power`, `agentes-orquestacion-contexto`, `agentes-limites-ejecucion`, `ddia-coste-como-metrica-01` (propuestos).

## Revisiones

- **2026-12-01** — nace.
- **2026-12-01** — resueltas las preguntas: `consejo.md` se commitea; consejeros de gama alta de cada familia (D2, D6).
- **2026-12-01** — aprobada.
- **2026-12-01** — enmienda: los consejeros generan propuestas a ciegas y la sesión en Opus sintetiza, en vez de criticar el borrador (anclaje). Cambian problema, viaje, patrón, decisiones 1 y 4–6, alternativas, riesgos y criterios; vuelve a borrador.
- **2026-12-01** — enmienda: votación anónima entre consejeros sin voto propio decide la vertebral, en vez del sintetizador (sesgo por autoría). Cambian viaje, patrón, decisiones 4–7, alternativas, riesgos y criterios.
- **2026-12-01** — enmienda: sin `consejo.md` ni propuestas crudas en el repo; viven en `$TMPDIR` y lo auditable va al resumen (decisión 6, viaje, riesgos, criterios).
- **2026-12-01** — aprobada.
- **2026-12-03** — enmienda: riesgo aceptado del empate seguro con dos propuestas y el tercer consejero caído en ambas rondas (hallado en la validación manual, T9).
- **2026-12-03** — construida: 6 ciclos; integrada en `main`.
