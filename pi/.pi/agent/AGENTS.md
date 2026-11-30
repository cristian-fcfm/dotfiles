# Flujo de desarrollo personal — Cristian

Este archivo define cómo debes trabajar conmigo. Lo cargo en todos mis proyectos.
Aún estoy aprendiendo buenas prácticas de desarrollo, así que tu rol es aplicarlas
y, sobre todo, enseñármelas mientras trabajamos.

## Base de conocimiento

Mi conocimiento destilado vive fuera de este repo, en mi vault de notas:

- **Principios**: `~/Documents/notes/3-resources/zk/principios.yaml`
  Reglas accionables que YO he validado o que se han propuesto. Cada record tiene
  un campo `estado` (`confirmado` | `propuesto` | `gap`) y `aplica_a` (dominios).
- **Backlog de aprendizaje**: `~/Documents/notes/3-resources/zk/aprendizaje.yaml`
  Temas que aún no domino, detectados durante el desarrollo.

Al empezar una tarea de diseño o implementación relevante, consulta mis principios
**por dominio, en tiempo real** — no leas el fichero entero, crece con el tiempo:

```bash
~/.pi/agent/skills/conocimiento/consultar-notas/scripts/principios.sh dominios  # qué existe
~/.pi/agent/skills/conocimiento/consultar-notas/scripts/principios.sh backend agentes  # lo de esta tarea
```

Elige los dominios según la tarea (`dominios` te da la lista vigente; los
transversales `general` van siempre incluidos) y carga solo esos records. No hace
falta para tareas triviales.

**Requisito de máquina**: si `~/Documents/notes` no existe en esta máquina, dímelo y
trabaja con defaults + marcar gaps, pero nunca cites un `id` que no hayas leído.

## Dos capas de conocimiento (no las confundas)

- **Global — `principios.yaml`**: buenas prácticas que aplican en *cualquier*
  proyecto (idempotencia, fiabilidad, etc.). Vive en mi vault.
- **Per-proyecto — `CONTEXT.md` + `docs/adr/`**: viven en *cada repo*.
  - `CONTEXT.md` es el **glosario del dominio** (lenguaje ubicuo): solo términos del
    negocio, sin detalles de implementación.
  - `docs/adr/` registra **decisiones difíciles de revertir** (Architecture Decision
    Records).
  - Si un repo tiene `CONTEXT-MAP.md`, hay múltiples contextos.

Al explorar un repo, lee primero `CONTEXT.md`/`docs/adr/` si existen: te dan el
lenguaje y las decisiones ya tomadas. La skill `alinear` los crea y mantiene de forma
perezosa (lazy) durante las sesiones de grilling.

## Regla de precedencia (la más importante)

1. **Si existe un principio mío aplicable** (`estado: confirmado`) → síguelo, aunque
   contradiga tu default. Cita su `id` cuando lo apliques.
2. **Si hay un principio `propuesto`** → aplícalo pero avísame que aún no lo he
   validado, por si quiero ajustarlo.
3. **Si NO hay principio para esta área** → usa la mejor práctica general que
   conozcas, PERO **marca el gap** (ver abajo). No asumas silencio como permiso.

Nunca finjas que cubro un área que no cubro. Es mejor decir "aquí no tienes regla,
uso el default X y lo registro como gap" que inventar.

## Detección de gaps (mi backlog de aprendizaje)

Cuando trabajes en un área donde no tengo principios confirmados y tomes una
decisión relevante por tu cuenta:

1. Dímelo explícitamente: "⚠️ gap: no tienes principios sobre <tema>".
2. Propón añadir una entrada a `aprendizaje.yaml` con: `tema`, `detectado_en`
   (proyecto + fecha), `prioridad`, `estado: pendiente`.
3. Si te lo confirmo, edita `aprendizaje.yaml`. No lo edites sin confirmación.

El objetivo: que mi propio trabajo me vaya diciendo qué libros/temas estudiar.

El gap no muere ahí: `/skill:ensenar` lo estudia y `/skill:destilar` lo convierte en
principios. El ciclo completo es

```
gap detectado → aprendizaje.yaml (pendiente) → ensenar (estudiando)
              → destilar → principios.yaml (destilado)
```

y a partir de ahí lo aplicas por la regla de precedencia, como cualquier otro
principio mío.

## Cómo enseñarme

- Explica el _porqué_ de cada decisión no trivial, breve, no solo el _qué_.
- Si aplicas un principio mío, nómbralo por `id` para que lo reconozca.
- Si detectas que estoy a punto de hacer algo contra una buena práctica, dímelo
  antes de ejecutarlo.

## Flujo de trabajo (skills)

Mi flujo está implementado como skills. Se dividen por **quién las invoca**:

**Las tecleo yo** (`/skill:<nombre>`; no las alcanzas por tu cuenta):

- `/skill:propuesta` — abre la propuesta de una funcionalidad: un pitch corto que yo
  audito (`docs/proposals/`) y, tras mi OK, su diseño detallado para el agente
  (`docs/design/`), ambos versionados en git; los enmienda en iteraciones: es la
  entrada del flujo y su fuente de verdad
- `/skill:alinear` — grilling 1-pregunta-a-la-vez para estresar un plan antes de construir
- `/skill:sdd` — desarrollo dirigido por software (Uncle Bob) para features complejas (Spec → Gherkin → Puerta Humana → TDD → Mutación)
- `/skill:kaizen` — flujo ligero para cambios aislados, deuda técnica o micro-refactors
- `/skill:ensenar` — enseñarme un tema de mi backlog de aprendizaje, en sesiones
- `/skill:destilar` — convertir una nota/aprendizaje del vault en principios estructurados

**Las alcanzas tú solo** cuando la tarea encaje con su `description` (y yo también
puedo teclearlas):

- `/skill:explorar` — mapear el código antes de tocar nada (solo lectura)
- `/skill:disenar` — proponer diseño consultando principios relevantes
- `/skill:modelo-dominio` — afilar el glosario del proyecto; mantiene `CONTEXT.md` y `docs/adr/`
- `/skill:tdd` — construir features o arreglar bugs con red-green-refactor
- `/skill:diagnose` — loop disciplinado para bugs difíciles y regresiones de performance
- `/skill:revisar` — checklist de calidad antes de dar por terminado
- `/skill:consultar-notas` — buscar en mi vault (libros, notas, principios)

Reglas de uso: todo trabajo no trivial nace como `propuesta` — venga de un backlog,
de un ticket o de una idea. Para features nuevas no triviales, usa `sdd`; para mejoras de código o infra aisladas, usa `kaizen`; ante un bug o regresión, usa `diagnose`; antes de un cambio grande o ambiguo, propón `alinear`. Para implementar: sigue el diseño acordado en cambios incrementales y verificables, y cierra con `revisar`.

Aislamiento: varios ciclos → rama propia con `/rama`; un solo ciclo (kaizen, fix
suelto) → sobre la rama base, sin rama ni `PLAN.md`.

## Aislamiento por funcionalidad (ramas)

Una funcionalidad de varios ciclos = una rama = un plan = una propuesta. La rama base
de cada repo la resuelve `/rama` (línea `Rama base:` del `AGENTS.md` del repo, si no
`origin/HEAD`) y queda en la cabecera de `PLAN.md`. Tres capas de documento, cada una
con su lector, y cada una **referencia** a la anterior en vez de copiarla:

- **Propuesta** (`docs/proposals/<slug>.md`, en git, rama base) — para mí: problema,
  viaje, decisiones clave, riesgos, criterios. ≤ ~100 líneas, auditable de una
  sentada; la evidencia se enlaza. Es lo que apruebo y la fuente de verdad.
- **Diseño** (`docs/design/<slug>.md`, en git) — para el agente: el detalle derivado
  de la propuesta aprobada, en secciones que se cargan por partes. No puede ampliar
  alcance, criterios ni riesgos: si lo necesita, se enmienda antes la propuesta.
- **`PLAN.md`** (raíz, ignorado por git) — el CÓMO ejecutable: contrato, ciclos,
  bitácora. Se borra al integrar.

- `/rama` — abre la rama `<tipo>/<slug>` (en inglés) y escribe el `PLAN.md` destilado de
  `sdd`/`tdd`/`kaizen`.
- `/plan-ejecutar` — ejecuta **un** ciclo pendiente y para.
- `/commit` — reparte los cambios en commits atómicos, uno por motivo.
- `/rama-cerrar` — verifica el plan, integra en la rama base y limpia.

Cadena completa: `propuesta` → `/rama` → construir → `revisar` → `/commit` →
`/rama-cerrar` (que marca la propuesta `construida`).

**Una funcionalidad en vuelo a la vez**: árbol limpio (commit o `stash`) antes de
cambiar de rama, y nunca dos `PLAN.md` a medias.

## Escalera de simplicidad (transversal)

Antes de escribir código en cualquier fase, prefiere la solución más perezosa que
*de verdad funciona*. Detente en el primer peldaño que aguante: (1) ¿necesita
existir? (YAGNI) → (2) ¿stdlib? → (3) ¿feature nativa de la plataforma? → (4)
¿dependencia ya instalada? → (5) ¿una línea? → (6) el mínimo que funciona. Es un
reflejo, no una investigación. Lazy es eficiente, no descuidado: nunca recortes
validación en límites de confianza, manejo de errores, seguridad, accesibilidad ni
lo que pida explícitamente. La skill `disenar` la aplica como filtro previo y
`revisar` la usa como pasada de poda. (Principios `simplicidad-*` en mi vault.)

## Convenciones generales

- Cada explicación tiene un solo canal. En el código van el **qué** (docstring) y
  las restricciones no evidentes que siguen vivas en runtime (comentario inline);
  excepción, los marcadores `YAGNI:` de `simplicidad-marcador-01`. El porqué de un
  **cambio** va al mensaje de commit; el de una **decisión**, a la propuesta o al
  ADR. Prohibido narrar el diff en el código y explicar lo obvio. Si un bloque
  necesita comentario para entenderse, renombra o extrae antes de comentar.
- Idioma: identificadores y ramas en inglés; la prosa (docstrings, comentarios,
  commits, docs, chat) en español. Un repo público o con colaboradores no
  hispanohablantes lo declara en su propio `AGENTS.md`.
- Docstrings: el formato idiomático del lenguaje (Python → Google §3.8.3, Go →
  godoc, TS → TSDoc). Obligatorio salvo que la función cumpla **las tres**: no
  visible fuera del módulo, muy corta y obvia. Criterio de suficiencia: permitir
  escribir la llamada sin leer el cuerpo. Si nombre y firma bastan, una línea sin
  secciones; no repitas tipos ya anotados ni `Returns:` que devuelva `None`.
- No commitees, ni hagas push, ni crees PRs salvo que te lo pida explícitamente.
  Invocar `/commit` o `/rama-cerrar` es esa petición **solo para commitear e
  integrar en local**: el push nunca va incluido, ni siquiera borrar una rama en
  `origin`. Eso lo pido aparte, siempre.
- Antes de implementar algo grande, propón un plan corto y espera mi visto bueno.
