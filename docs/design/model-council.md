# model-council — diseño

- **Propuesta**: `docs/proposals/model-council.md` (aprobada el 2026-12-01)
- **Fecha**: 2026-12-01
- **Depende de**: `docs/adr/0004-proveedores-autorizados-para-codigo-de-trabajo.md`

Lector: un agente. Deriva de la propuesta y no amplía su alcance, criterios ni
riesgos. Lo que ya dice la propuesta se enlaza, no se repite.

## Mapa

- **Decisiones**: D1–D7 expanden las clave de la propuesta; D8–D13 son de detalle.
- **Componentes y datos**: agentes, script de recuento, directorio temporal, encargos y resumen.
- **Cambios en la skill `propuesta`**: dónde entra el consejo.
- **Comportamiento ante fallos**: consejero caído en cada ronda, salida inservible, sesión no Opus.
- **Criterios técnicos**: T1–T11, cada uno con su V#.
- **Notas para el plan**: orden, tracer bullet y gaps.

## Decisiones

- **D1** (clave 1) — El consejo se convoca tras explorar y alinear (§ 2 de la
  skill) y **antes** de escribir nada en `docs/proposals/`. El agente no redacta
  borrador propio: su papel es convocar, contar y sintetizar.
- **D2** (clave 2) — `pi/.pi/agent/agents/consejero-{claude,gpt,gemini}.md`, con
  `model:` `github-copilot/claude-opus-5.5`, `github-copilot/gpt-6.2-astra` y
  `github-copilot/gemini-4-neon`; `tools: read, grep, find, ls`; cuerpo
  idéntico. La gama se infirió por precio de catálogo
  (`~/.pi/agent/models-store.json`); si Astra no compensa (≈2× Opus por token),
  bajar a `gpt-6.2-sol`. `buildArgs` ya hace ganar el `model` del agente
  (`pi/.pi/agent/extensions/subagent/core.ts`).
- **D3** (clave 3) — El encargo de proponer lleva, en este orden: `Modo: proponer`;
  el slug; mis mensajes sobre esta funcionalidad, **literales** y entre comillas,
  cada uno precedido de la pregunta literal del agente si responde a una; rutas
  absolutas de la raíz del repo, `CONTEXT.md` y `docs/adr/` si existen, y de
  `~/.pi/agent/skills/flujo/propuesta/templates/PROPUESTA.md`. Nunca un resumen
  del agente ni lo que exploró.
- **D4** (clave 4) — Anonimato: el script asigna letras al azar (D11 `assign`);
  el agente copia cada propuesta **tal cual** a `$DIR/<letra>.md` con `write`, y
  la asignación solo vive en su contexto, nunca en disco: los votantes leen el
  sistema de ficheros. Antes de votar, `rg -il 'claude|anthropic|opus|gpt|openai|gemini|google' $DIR`:
  cada coincidencia se revisa y se borra si identifica al autor (no si es tema
  legítimo de la propuesta).
- **D5** (clave 5) — Recuento determinista (`agentes-decidir-01`): de cada
  ranking se quita la propuesta del propio votante; la primera de las restantes
  suma 1 punto. Un votante cuya propuesta falló no tiene nada que quitar: su
  primera suma 1, como en todos, para que cada voto pese igual. Gana la de más
  puntos; un empate lo desempata el sintetizador con motivo en el resumen.
  Con dos propuestas y el tercer consejero sin votar, el empate `1 · 1` es
  seguro y decide siempre el sintetizador: riesgo aceptado en la propuesta.
- **D6** (clave 6) — Antes de sintetizar: `case "$PI_MODEL" in *opus*)`; si no,
  para, dice «cambia a Opus con `/model` y dime “sigue”» y no escribe nada. El
  directorio temporal sobrevive, así que al seguir no se relanza el consejo. La
  síntesis parte del texto de la vertebral y le suma de las otras: escenarios y
  riesgos (unión), y sus patrones como filas de «Alternativas descartadas». Lo
  que choque con algo que ya decidí se descarta citando mi mensaje.
- **D7** (clave 7) — Solo el camino «propuesta nueva» del § 1. La iteración por
  slug y el § 6 no convocan, salvo que yo escriba que lo haga.
- **D8** (detalle) — Un agente sirve para los dos modos; el modo va en la primera
  línea de la tarea. Así siguen siendo tres ficheros y no seis.
- **D9** (detalle) — Salida al proponer: solo el markdown de la propuesta,
  empezando por `# <slug>`, sin preámbulo, sin firma ni mención a su modelo,
  objetivo ≤100 líneas (el tope de la tool es 16 KB por hijo).
- **D10** (detalle) — Encargo de votar: `Modo: votar`, los mismos mensajes
  literales de D3 y las rutas `$DIR/A.md`, `B.md`, `C.md`. Criterios de orden:
  ajuste a mi petición, cobertura de escenarios y riesgos, simplicidad
  (`simplicidad-escalera-01`), criterios que pueden fallar. Salida: una línea de
  porqué por propuesta y, como última línea, `RANKING: X > Y > Z`. ≤200 palabras.
- **D11** (detalle) — `pi/.pi/agent/skills/flujo/propuesta/scripts/council.ts`,
  sin dependencias, ejecutable con `node` (≥22.18 quita tipos):
  - `node council.ts assign claude gpt gemini` → imprime `{"A":"gpt",...}` al azar
    (solo los consejeros que entregaron propuesta).
  - `node council.ts tally --map A=gpt,B=claude,C=gemini --vote claude='RANKING: B > A > C' ...`
    → imprime la tabla de puntos y `GANADORA: <letra>` o `EMPATE: <letras>`;
    exit≠0 con motivo si un ranking no parsea o nombra letras que no existen.
- **D12** (detalle) — `DIR=$(mktemp -d)`; nada del consejo se escribe en el repo.
- **D13** (detalle) — Resumen al enseñar la propuesta:

  ```
  Consejo: 3/3 propuestas · 3/3 votos.
  Votos: A 2 · B 1 · C 0 → vertebral A (gpt-6.2-astra).
  Riesgos compartidos no integrados: «…» — <motivo>.   (o «ninguno»)
  ```

## Componentes y datos

```
pi/.pi/agent/
├── agents/
│   ├── consejero-claude.md       # nuevo (D2, D8)
│   ├── consejero-gpt.md
│   └── consejero-gemini.md
└── skills/flujo/propuesta/
    ├── SKILL.md                  # § 3a nuevo, § 4 y § 6 retocados
    ├── propuesta.test.ts         # nuevo (T1, T4)
    └── scripts/
        ├── council.ts            # nuevo (D11)
        └── council.test.ts       # nuevo (T2, T3)
```

Cuerpo del consejero (idéntico en los tres): no ve la conversación; según el
`Modo` de la tarea, propone (D9) o vota (D10); no firma ni nombra su modelo; no
edita nada.

## Cambios en la skill `propuesta`

- **§ 3a «Consejo»** (nuevo, entre § 2 y § 3), en este orden: cuándo (D7);
  ronda de propuestas, una llamada `subagent` con tres tareas (D3); anonimato
  (D4); ronda de votos, otra llamada con tres tareas (D10); recuento (D5, D11);
  comprobación de Opus y síntesis (D6). Remite a este diseño para formatos; no
  los copia.
- **§ 3**: con consejo, la propuesta se escribe a partir de la vertebral; sus
  reglas (presupuesto, evidencia enlazada…) no cambian.
- **§ 4**: dos preguntas más: «¿cada patrón no elegido está en alternativas?» y
  «¿el resumen nombra los riesgos compartidos que no integré?».
- **§ 6**: una línea: las enmiendas no convocan al consejo salvo que lo pida.

## Comportamiento ante fallos

- **Ronda de propuestas**: un hijo con `falló…` (exit≠0, timeout, modelo
  inexistente) o salida truncada a 16 KB cuenta como ausente; nunca se relanza
  con otro modelo (ADR 0004).
  - 2 propuestas → se vota igual; los tres consejeros votan, también el ausente
    si su modelo responde.
  - 1 propuesta → no hay votación: es la vertebral, y el resumen lo dice.
  - 0 propuestas o la tool `subagent` no existe → sin consejo: el agente escribe
    la propuesta como antes y el resumen lo dice en una línea.
- **Ronda de votos**: un voto que falla o cuya última línea no parsea
  (`council.ts` sale con exit≠0) no cuenta; el resumen dice cuántos votos hubo.
  Sin votos válidos → empate entre todas, lo desempata el sintetizador.
- **Sesión no Opus**: D6. Se para antes de escribir; no hay degradación a Sonnet.

## Criterios técnicos

- **T1** (V3) — `propuesta.test.ts`: existen exactamente tres
  `agents/consejero-*.md`; cada `model` empieza por `github-copilot/`; `tools` es
  exactamente `read, grep, find, ls`; los tres cuerpos son idénticos.
- **T2** (V5) — `council.test.ts` sobre `tally`: el voto propio no suma; gana la
  de más puntos; un empate devuelve todas las empatadas; un votante sin
  propuesta vota entero; un ranking mal formado o con letras inexistentes falla
  con motivo.
- **T3** (V4) — `council.test.ts` sobre `assign`: para 1, 2 y 3 consejeros,
  devuelve una biyección letras↔consejeros con letras consecutivas desde A.
- **T4** (V1, V6) — `propuesta.test.ts`: `SKILL.md` nombra los tres consejeros,
  contiene la comprobación de `PI_MODEL` y dice que las enmiendas no convocan.
- **T5** (V2) — Manual: la sesión muestra una llamada `subagent` con tres tareas
  `Modo: proponer` cuando `docs/proposals/<slug>.md` aún no existe; cada tarea
  lleva mis mensajes entre comillas y ningún resumen.
- **T6** (V4) — Manual: `$DIR` solo contiene `A.md`… y el `rg` de D4 no deja
  menciones que identifiquen al autor.
- **T7** (V6) — Manual: con la sesión en Sonnet, el agente para tras la
  votación y `docs/proposals/<slug>.md` no existe.
- **T8** (V5, V7, V8) — Manual: la vertebral es la `GANADORA` de `council.ts`;
  cada patrón no elegido está en alternativas; `wc -l` ≤150; resumen ≤5 líneas.
- **T9** (V9) — Manual: con `model: github-copilot/no-existe` en
  `consejero-gemini.md`, se vota y sintetiza con dos y el resumen lo dice.
  Restaurar el modelo después.
- **T10** (invariante) — Manual: tras el consejo, `git status` solo muestra la
  propuesta.
- **T11** (V1) — Manual: `/skill:propuesta model-council` (iteración) no lanza
  `subagent`.

Verificación automática:
`node --test pi/.pi/agent/skills/flujo/propuesta/propuesta.test.ts pi/.pi/agent/skills/flujo/propuesta/scripts/council.test.ts`
y, para no romper lo existente, `node --test pi/.pi/agent/extensions/subagent/core.test.ts`.

## Alternativas (detalle)

- **Parámetro `model` en la tool `subagent`** (un solo `consejero`): cambia la
  extensión y deja al orquestador elegir cualquier modelo, también fuera del ADR
  0004. Reapertura: si aparecen más agentes que solo difieren en modelo.
- **Extraer las propuestas del fichero de sesión** (`$PI_SESSION_FILE`) en vez
  de copiarlas con `write`: evita reescribir ~3×100 líneas, pero acopla el
  script al formato de sesión de pi. Reapertura: si una copia altera el texto.
- **Contar votos en contexto**: no determinista ni testeable (`agentes-decidir-01`).
- **Guardar la asignación en un fichero**: los votantes leen el disco y podrían
  encontrarla.

## Evidencia

- Catálogo de Copilot: `pi --list-models` (2026-12-01); precios:
  `~/.pi/agent/models-store.json`.
- `PI_MODEL` es el ID del modelo de la sesión y se resuelve en cada comando:
  `docs/environment-variables.md` de pi.
- Patrón y sesgos: ver Referencias de la propuesta.

## Notas para el plan

- Rama: `feat/model-council`; rama base, la que resuelva `/rama`.
- Orden: (1) `council.ts` por TDD (T2, T3); (2) agentes con T1 en rojo primero;
  (3) skill con T4 en rojo primero; (4) T5–T11 a mano en una propuesta real.
- *Tracer bullet*: antes del ciclo 2, solo `consejero-gpt.md` y una llamada
  `subagent` a mano en modo proponer sobre una idea pequeña: confirma modelo,
  tamaño (<16 KB), formato D9 y tiempo.
- Gap: no hay principio sobre agregación de juicios de varios modelos (votar,
  fundir, excluir el voto propio). Pendiente de confirmar su entrada en
  `aprendizaje.yaml` junto a la de orquestación multi-agente.
