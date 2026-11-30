# prompt-template-arguments

- **Estado**: construida
- **Fecha**: 2026-11-25
- **Diseño**: `docs/design/prompt-template-arguments.md`

## Problema

Cuando tecleo `/plan-ejecutar 3`, el agente no recibe el «3»: ejecuta el primer
ciclo pendiente, que puede ser otro. Lo mismo pasa con `/rama <funcionalidad>`,
`/rama-cerrar <rama>` y `/commit <contexto>`: pi expande la plantilla y **descarta**
el texto que escribo detrás, porque solo lo inserta donde la plantilla tenga
`$ARGUMENTS`/`$@`/`$1`, y ninguno de mis cuatro prompts los tiene. El fallo es
silencioso: el agente sigue el prompt con un default y nadie se entera de que mi
instrucción se perdió. Reproducido 4/4 con el expansor real de pi 1.5.2.

## Apetito

Un ciclo corto. Es un fix de cuatro líneas más su red de regresión.

## Viaje del usuario

| # | Actor | Hace | El sistema responde |
|---|-------|------|---------------------|
| V1 → | Cristian | teclea un prompt con argumento (`/plan-ejecutar 3`) | el texto expandido que llega al agente contiene «3», etiquetado como argumento |
| V2 → | Cristian | teclea el mismo prompt sin argumento (`/plan-ejecutar`) | el agente ve explícitamente que no hubo argumento y aplica el default del prompt |
| V3 + | Cristian / agente | ejecuta la verificación del repo | un test usa el expansor real de pi y falla si algún prompt vuelve a perder su argumento |

## Solución y patrón

Cada prompt declara en un único lugar el argumento recibido, con un valor visible
cuando está vacío, y un test de regresión ejercita la expansión real de pi sobre
los cuatro comandos. Patrón: **interpolación explícita de parámetros** + **test de
regresión contra la dependencia real** (no contra el texto del `.md`).

## Decisiones clave

1. Una línea `**Argumento recibido**: ${@:-(ninguno)}` al principio de cada prompt — nativo de pi, sin extensión ni código propio (`simplicidad-escalera-01`, propuesto).
2. Valor visible cuando está vacío en vez de cadena vacía — el agente distingue «sin argumento» de «argumento perdido».
3. El test usa el `expandPromptTemplate` de la instalación de pi, no un regex sobre los `.md` — prueba comportamiento, no implementación (`agentes-fiabilidad-01`, confirmado).
4. El test localiza pi dinámicamente y **falla** (no se salta) si no lo encuentra — la ruta difiere entre macOS y Linux, y un skip silencioso esconde la regresión.
5. Determinismo sobre interpretación del modelo: el argumento llega por sustitución, no por «el agente lo deducirá del chat» (`agentes-decidir-01`, confirmado).

## Alternativas descartadas

| Opción | Por qué no |
|---|---|
| No hacer nada | El fallo es silencioso y afecta a los cuatro comandos del flujo de ramas |
| Extensión `input` que anexe el argumento a cualquier prompt | Código propio y global para algo que pi ya resuelve con una variable |
| `$ARGUMENTS` disperso donde cada prompt lo use | Varias sustituciones por prompt; un solo punto es más fácil de auditar |
| Test por regex sobre los `.md` | Pasaría aunque pi cambie su sintaxis de sustitución |

## Riesgos aceptados

- El test depende de un módulo interno de pi (`dist/core/prompt-templates.js`); si pi lo mueve, el test falla y hay que actualizar la ruta. Lo acepta Cristian.
- Un `$1`, `$@` o `$ARGUMENTS` escrito en el futuro como texto literal dentro de un prompt se sustituirá. El test no lo detecta salvo que rompa los casos cubiertos. Lo acepta Cristian.

## Fuera de alcance

- Cambiar qué hace cada prompt con su argumento (base de rama, cierre, revisión): son las propuestas `branch-lifecycle-consistency` y `consistent-review-pipeline`.
- Skills: `/skill:<nombre> <args>` ya anexa los argumentos de forma nativa.
- Prompts de proyecto o de paquetes de terceros.

## Criterios de aceptación

- [ ] **V1**: para `rama`, `plan-ejecutar`, `rama-cerrar` y `commit`, expandir `/<prompt> ARGUMENTO_UNICO` produce un texto que contiene `ARGUMENTO_UNICO` en la línea de argumento.
- [ ] **V1**: un argumento con espacios entre comillas (`/commit "dos palabras"`) llega completo.
- [ ] **V2**: expandir cada prompt sin argumento produce `**Argumento recibido**: (ninguno)`.
- [ ] **V3**: con la línea de argumento retirada de cualquiera de los cuatro prompts, el test falla.
- [ ] **V3**: si no se encuentra la instalación de pi, el test falla con un mensaje que lo dice.
- [ ] **Invariante**: el resto del texto de cada prompt queda idéntico tras la expansión (ninguna otra sustitución accidental).

## Preguntas abiertas

—

## Referencias

- Expansor: `/opt/homebrew/lib/node_modules/@earendil-works/pi-coding-agent/dist/core/prompt-templates.js:268-279`.
- Docs: [Pi — Prompt Templates](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/prompt-templates.md).
- Prompts afectados: `pi/.pi/agent/prompts/{rama,plan-ejecutar,rama-cerrar,commit}.md`.
- Principios: `agentes-decidir-01`, `agentes-fiabilidad-01` (confirmados); `simplicidad-escalera-01` (propuesto).

## Revisiones

- **2026-11-25** — nace.
- **2026-11-25** — aprobada por Cristian; se genera el diseño.
- **2026-11-25** — construida: 4 ciclos, commit `39f8635`; integrada en `main`.
