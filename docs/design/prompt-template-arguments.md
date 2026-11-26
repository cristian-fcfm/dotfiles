# prompt-template-arguments — diseño

- **Propuesta**: `docs/proposals/prompt-template-arguments.md` (aprobada el 2026-11-25)
- **Fecha**: 2026-11-25

Lector: un agente. Deriva de la propuesta y no amplía su alcance, criterios ni
riesgos. Lo que ya dice la propuesta se enlaza, no se repite.

## Mapa

- **Decisiones** — D1–D6: línea de argumento, ubicación y forma del test.
- **Componentes y datos** — 4 prompts que cambian, 1 test que nace.
- **Comportamiento ante fallos** — pi no encontrado, módulo movido.
- **Criterios técnicos** — T1–T6, cada uno con su V#.
- **Notas para el plan** — ciclos y verificación por mutación.

## Decisiones

- **D1** (clave 1, 2) — Primera línea del cuerpo de cada prompt, justo tras el
  frontmatter y seguida de una línea en blanco:
  `**Argumento recibido**: ${@:-(ninguno)}`. `${@:-x}` sustituye todos los
  argumentos unidos por espacios, o `x` si no hay ninguno
  (`substituteArgs`, `dist/core/prompt-templates.js:76-99`).
- **D2** (detalle) — El cuerpo de cada prompt no cambia más. Los textos que hoy
  dicen «el ciclo del argumento» o «la rama del argumento» pasan a apoyarse en esa
  línea sin reescribirse: su significado ya es correcto.
- **D3** (clave 3) — El test importa `loadPromptTemplates` y `expandPromptTemplate`
  de la instalación de pi y carga **los prompts del árbol de trabajo**
  (`promptPaths: [<dir del test>]`, `includeDefaults: false`), no los de
  `~/.pi/agent`, para probar lo que se va a commitear aunque stow no esté aplicado.
- **D4** (clave 4) — Localizar pi: `realpath(command -v pi)` y subir directorios
  hasta un `package.json` con `name: "@earendil-works/pi-coding-agent"`; importar
  `<raíz>/dist/core/prompt-templates.js`. Funciona igual con Homebrew (macOS) y
  npm global (Linux) porque ambos enlazan el binario al paquete. Sin `pi` en el
  `PATH` o sin ese `package.json`, el test lanza con un mensaje explícito.
- **D5** (detalle) — Ubicación: `pi/.pi/agent/prompts/prompts.test.ts`, junto a lo
  que prueba, igual que `extensions/*/…test.ts`. pi solo carga `.md` de ese
  directorio, así que el test no se convierte en comando.
- **D6** (detalle) — `node:test` + `node:assert/strict`, sin dependencias ni
  `package.json`, como los tests de extensiones existentes.

## Componentes y datos

```
pi/.pi/agent/prompts/
├── commit.md          # + línea de argumento
├── plan-ejecutar.md   # + línea de argumento
├── rama-cerrar.md     # + línea de argumento
├── rama.md            # + línea de argumento
└── prompts.test.ts    # nuevo
```

Contrato del test: `PROMPTS = ["rama", "plan-ejecutar", "rama-cerrar", "commit"]`.
Para cada uno, `expand(input)` = `expandPromptTemplate(input, templates)`.

## Comportamiento ante fallos

- `pi` no está en el `PATH` → el test falla: «no se encontró pi en el PATH».
- Se encuentra `pi` pero no su `package.json` o el módulo de plantillas → falla
  citando la ruta buscada (riesgo aceptado en la propuesta).
- Falta alguno de los cuatro prompts en el directorio → falla nombrándolo, no se
  omite.

## Criterios técnicos

- **T1** (V1) — Para cada prompt, `expand("/<p> ARG_UNICO")` contiene la línea
  `**Argumento recibido**: ARG_UNICO`.
- **T2** (V1) — `expand('/commit "dos palabras"')` contiene
  `**Argumento recibido**: dos palabras`.
- **T3** (V2) — Para cada prompt, `expand("/<p>")` contiene
  `**Argumento recibido**: (ninguno)`.
- **T4** (V3) — Mutación manual: quitar la línea de un prompt hace fallar T1 y T3
  para ese prompt; se restaura después.
- **T5** (V3) — Con `PATH` sin `pi` (`env PATH=/usr/bin:/bin node --test …`), el
  test falla con el mensaje de D4.
- **T6** (invariante) — Para cada prompt,
  `expand("/<p> X") === template.content.replace("${@:-(ninguno)}", "X")`: ninguna
  otra parte del texto cambia.

## Alternativas (detalle)

- **`npm root -g` para localizar pi** — falla si pi se instaló con otro gestor;
  el `realpath` del binario sigue al ejecutable que de verdad se usa.
- **Importar el bundle `dist/bundle/chunks/*`** — nombres con hash que cambian en
  cada versión. Se reabre si pi deja de publicar `dist/core/`.

## Evidencia

- Reproducción 4/4 y expansor: propuesta § Referencias.
- `realpath` de `pi` en macOS → `…/@earendil-works/pi-coding-agent/dist/bundle/cli.js`.

## Notas para el plan

Paquete stow `pi`, scope de commit `pi`, un solo motivo de cambio → un commit.

1. **Tracer bullet**: test con T1 solo para `plan-ejecutar` (rojo) → línea en
   `plan-ejecutar.md` (verde).
2. T1 y T3 para los cuatro prompts → líneas en los otros tres.
3. T2 y T6.
4. T5 y la mutación T4, verificados a mano y anotados en la bitácora.

Verificación: `node --test pi/.pi/agent/prompts/prompts.test.ts` y, para no romper
lo existente, los tests de `extensions/guardrails` y `extensions/subagent`.

Sin `CONTEXT.md` ni ADR. Gap propuesto (no registrado): tests acoplados a
herramientas externas instaladas.
