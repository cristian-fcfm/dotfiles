---
name: revisar
description: 'Checklist de calidad antes de dar una tarea por terminada (correctitud, errores, tests, seguridad, principios, mantenibilidad). Úsala al final de una implementación o sobre cambios git pendientes. Triggers: "revisar", "review", "checklist", "antes de terminar", "revisa estos cambios".'
---

# Revisar

Fase REVISAR. Revisa lo indicado; si no se especifica, revisa los cambios actuales
(`git diff` / `git diff --cached`).

Revisas el árbol de trabajo, no el índice: aquí no se stagea, ni se commitea, ni se
integra nada. De eso se encargan `/commit` y `/rama-cerrar` **después**, con el
checklist en verde. Esta skill produce hallazgos, no cambios en git.

## Dos ejes

La revisión son dos preguntas distintas y **no se contaminan**: el eje Spec no opina
sobre calidad, el eje Estándares no opina sobre alcance. Al ser independientes se
corren en paralelo, un agente por eje, y luego se juntan los hallazgos.

**Cómo**: una sola llamada a la tool `subagent` con dos tareas `revisor` (una por eje).
Cada tarea lleva referencias, no copias: el comando del diff (`git diff`), la ruta de
esta skill (`~/.pi/agent/skills/flujo/revisar/SKILL.md`) y qué sección aplicar. Para
Spec, además las rutas de `PLAN.md`, la propuesta y el diseño. Si el eje Spec no aplica
(ver abajo), una sola tarea. Los revisores no editan ni registran gaps: eso lo haces tú
al cierre.

Presenta los informes en dos secciones, **Spec** y **Estándares**, tal cual, sin
mezclarlos en un ranking común ni reordenarlos. Si la tool `subagent` no existe, corre
los ejes uno tras otro en esta misma sesión.

Para que el implementador no se revise a sí mismo, cada eje corre
como **subproceso `pi --print` con contexto fresco** (`--no-session`), determinísticamente
solo-lectura (`--tools read,grep,find,ls`: sin `bash`, `edit` ni `write`).

## Orquestación (preparar y lanzar)

1. **Punto de comparación**: la base de la rama o la que indique Cristian. Es
   precondición que `git rev-parse <base>` resuelva y que el diff contra esa base no
   esté vacío; si no, para y pide la base antes de lanzar nada.
2. **Artefactos** en un directorio único de `$TMPDIR` (`mktemp -d`), que llamas
   `$ARTEFACTOS`:
   - `diff.patch` — `git diff <base>...HEAD` y, si hay cambios sin commitear, añade
     también `git diff <base>` del árbol de trabajo.
   - `commits.txt` — `git log <base>..HEAD --oneline`.
   - `spec-pointers.md` — rutas absolutas al `PLAN.md` de la rama y, si el plan los
     referencia, a la propuesta y su diseño; si no hay `PLAN.md` ni propuesta, la
     línea «no aplica».
   - `principios.md` — salida de `principios.sh <dominios relevantes>`, pre-extraída
     por ti: el revisor corre sin `bash` y no puede ejecutar el script.
   - `smells-pointer.txt` — ruta absoluta a `SMELLS.md` (el baseline de smells de
     este directorio); lo consume el eje Estándares.
3. **Lanza los dos ejes en paralelo** (dos tool-calls `bash` en el mismo turno),
   cada uno aislado con el comando canónico (sustituye `<eje>` y el brief):

   ```sh
   env -u PI_CODING_AGENT -u PI_SESSION_FILE -u PI_SESSION_ID \
       -u PI_MODEL -u PI_PROVIDER -u PI_REASONING_LEVEL \
     pi --model anthropic/claude-sonnet-5-5 --thinking off \
        --no-session --tools read,grep,find,ls --no-mcp \
        --print "<brief>" > "$ARTEFACTOS/<eje>.md"
   ```

   El brief del revisor **solo lleva rutas** de los artefactos, nunca su contenido
   pegado: el revisor los lee con `read`. Sin `PLAN.md` ni propuesta no lances el
   subproceso Spec: no tiene contrato contra el que juzgar. Escribe «no aplica» en
   `spec-pointers.md` y lanza solo Estándares; en el cierre lo dices en una línea.
4. **Fallos del subproceso (nunca en silencio)**: si un subproceso devuelve
   `exit≠0`, se pasa del timeout que le pongas o devuelve salida vacía/no
   parseable, dilo explícitamente — «el eje X no pudo ejecutarse aislado, lo
   reviso en contexto» — y revisa ese eje en tu propio contexto. Si el fallo es
   de modelo no disponible, no lo cambies por otro: el modelo fijado es lo que
   garantiza adónde va el código; aplica ese mismo fallback. La revisión no se
   aborta entera, pero degradar sin avisar está prohibido.

## Eje Spec — ¿es lo que se acordó?

Contra lo que apunte `spec-pointers.md` — el `PLAN.md` de la rama y, si el plan los
referencia, la propuesta (`docs/proposals/<slug>.md`) y su diseño
(`docs/design/<slug>.md`) — no contra tu criterio. Si chocan, manda la propuesta: es
lo que aprobé.

Corre en el subproceso aislado, no en tu contexto. Tu brief para él contiene: el rol
(revisor solo-lectura, no modifica nada del repo), las rutas de `diff.patch`,
`commits.txt` y `spec-pointers.md` en `$ARTEFACTOS`, los 6 puntos siguientes como
instrucciones del eje, el formato de salida y el límite **≤400 palabras** por informe
(sin contar una confirmación inicial de una línea con la lista exacta de tools que
tiene: es la prueba de que corre aislado y solo-lectura). El formato de cada hallazgo:
`archivo:línea — severidad — hallazgo — arreglo propuesto`.

1. **Cobertura del contrato**: cada comportamiento o escenario del contrato tiene su
   test. Nombra los que no.
2. **Nada de más**: código que ningún ciclo pidió. Aunque sea bueno, aquí sobra.
3. **Fuera de alcance**: lo que el plan excluyó sigue sin tocarse.
4. **Desvíos**: si el código se apartó del contrato, ¿está en la bitácora y lo aprobé?
   Un desvío no registrado es un hallazgo, aunque el código sea correcto.
5. **Tabla de ciclos**: lo marcado como `hecho` está de verdad hecho, y lo `pendiente`
   no está a medio hacer.
6. **Problema resuelto, criterios y patrón**: si hay propuesta, ¿lo construido
   ataca su «Problema», cumple sus «Criterios de aceptación» punto por punto y
   sigue el patrón que nombra en «Solución y patrón»? Cumplir el contrato de un
   plan que no resuelve el problema de la propuesta es fallar más fino; y seguir
   otro patrón que el nombrado es un desvío, aunque funcione.

**Si no hay `PLAN.md`** —un kaizen sobre la rama base, un fix suelto— juzga contra
la propuesta si existe; si tampoco la hay, este eje **no aplica**. Dilo y pasa al
otro. No lo sustituyas por tu propia idea de qué debería hacer el cambio: juzgar
contra un contrato que te acabas de inventar es exactamente lo que este eje existe
para evitar.

## Eje Estándares — ¿está bien hecho?

Corre en el subproceso aislado, no en tu contexto. Tu brief para él contiene: el rol
(revisor solo-lectura, no modifica nada del repo), las rutas de `diff.patch`,
`commits.txt`, `principios.md` y `smells-pointer.txt` en `$ARTEFACTOS`, los 9 puntos
siguientes como
instrucciones del eje, el formato de salida y el límite **≤400 palabras** por informe
(sin contar una confirmación inicial de una línea con la lista exacta de tools que
tiene: es la prueba de que corre aislado y solo-lectura). El formato de cada hallazgo:
`archivo:línea — severidad — clasificación — hallazgo — arreglo propuesto`, donde
la **clasificación** son dos etiquetas: `nuevo`/`pre-existente` (¿lo introduce o
empeora el diff, o ya estaba en la base? puedes leer el repo para comprobarlo) y
`sustancia`/`solo-estilo` (¿afecta a comportamiento, errores o seguridad, o es
estilo/diagnóstico?).

1. **Correctitud**: ¿hace lo que debe? ¿casos borde (edge cases) cubiertos?
2. **Errores y fallos**: manejo de errores, validación de entradas, idempotencia
   donde cruce red (ver `ddia-idempotencia-01`).
3. **Tests**: ¿hay tests? ¿prueban comportamiento (behavior) y no implementación?
   Si dudas del nivel adecuado, apóyate en la skill `tdd` y propón/explícame.
4. **Seguridad**: secretos, inyección (injection), permisos, datos sensibles en logs.
5. **Principios míos**: contrasta contra el `principios.md` pre-extraído
   (`principios.yaml` filtrado por tus dominios) los que apliquen; di cuáles se
   cumplen y cuáles no (por `id`).
6. **Contexto del repo**: si hay `CONTEXT.md`/ADRs, ¿el cambio respeta el glosario
   y las decisiones registradas?
7. **Mantenibilidad**: simplicidad, nombres consistentes con el dominio,
   ¿lo entenderé en 3 meses? (`ddia-mantenibilidad-01`); busca módulos profundos
   (deep modules: interfaz simple, implementación rica) y contrasta contra el
   baseline de smells que apunta `smells-pointer.txt` (respetando sus reglas:
   la regla documentada del repo gana y todo smell es un judgement call).
8. **Sobre-ingeniería (over-engineering)**: pasada de poda. Devuelve una
   *delete-list* de lo que sobra (principio `simplicidad-escalera-01`):
   abstracciones con una sola implementación, factories de un solo producto,
   config para valores que nunca cambian, dependencias nuevas que unas líneas
   cubrían, boilerplate "para después", código que nadie pidió. Para cada ítem:
   `archivo:línea` y qué borrar o colapsar. No cuentes como sobra las salvaguardas
   (`simplicidad-salvaguardas-01`).
9. **Deuda marcada**: busca comentarios `YAGNI:` con tu tool de grep. Cada uno es
   un atajo con techo conocido; si alguno ya alcanzó su techo o es relevante para
   esta tarea, recuérdame registrarlo como gap en `aprendizaje.yaml`.

## Rondas (máximo 2)

- **Ronda 1**: la revisión completa de los apartados anteriores.
- **Ronda 2** (solo tras arreglar hallazgos de la ronda 1): re-extrae el
  `diff.patch` con solo el diff nuevo (commits y cambios del árbol desde la
  ronda 1), escribe `no-repetir.md` en `$ARTEFACTOS` con los hallazgos ya
  posteados, y lanza los subprocesos con esas rutas en el brief: re-revisa solo
  lo nuevo y no repite hallazgos ya posteados.
- **No hay ronda 3**: si tras la ronda 2 siguen quedando hallazgos, para y
  escala a Cristian con el estado, en vez de seguir iterando.

## Cierre (agregación)

Presenta los dos informes bajo `## Spec` y `## Estándares` por separado, **sin
ranking unificado** ni ganador entre ejes: cada eje responde una pregunta distinta y
no deben enmascararse. Añade una línea por eje con su peor hallazgo. Para cada
hallazgo: **eje**, severidad, `archivo:línea` y arreglo propuesto. Si el eje Spec no
aplicó, dilo en una línea en vez de callártelo.

Antes de mostrar, **filtra**: descarta los hallazgos que el revisor clasificó
`pre-existente` (el diff no los introduce) y `solo-estilo`/diagnóstico, y no
cuentes los nits como hallazgos separados. Sin `archivo:línea` no se muestra:
un hallazgo sin evidencia de línea es una inferencia, no un hallazgo. Si trabajaste en un área sin
principios, recuérdame registrar el gap en `aprendizaje.yaml`.

Con los hallazgos resueltos, sigue `/commit`, y `/rama-cerrar` si el trabajo vive
en su propia rama.
