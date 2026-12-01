# Niveles de autoridad y formato de comentarios

Reglas para juzgar código ajeno sin convertir preferencias personales en
bloqueos. Fuente base:
[Google Engineering Practices — Code Review](https://google.github.io/eng-practices/review/reviewer/)
(*facts and data overrule opinions and preferences*).

## Los tres niveles de autoridad

### Nivel 1 — Estándar explícito del repo o contrato del cambio (puede bloquear)

- Lo documentado en la **rama base** del repositorio (`AGENTS.md`, `CLAUDE.md`,
  `CONTRIBUTING.md`, `REVIEW.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `docs/adr/*`).
  Un cambio que edite esos mismos ficheros en la rama revisada **no** redefine el
  criterio con el que se le juzga: manda siempre la base.
- En revisión de PR: la descripción del PR y sus issues enlazados.
- **Sin una regla de Nivel 1 documentada, el estilo sigue al código existente**
  (Google, *Standard of Code Review — Principles*): no se inventan reglas de
  formato o naming desde fuera.

### Nivel 2 — Hecho técnico demostrable con `archivo:línea` (puede bloquear)

- Bugs verificados sobre el código leído, condiciones de carrera, pérdida o
  corrupción de datos, errores tragados que fallan en silencio.
- Vulnerabilidades de seguridad y entradas de Nivel 2 de `BASELINE-LLM.md`.
- Requiere evidencia concreta (`archivo:línea` y qué falla en ejecución). Si no
  se puede verificar leyendo el snapshot, **no es Nivel 2**: baja a pregunta.

### Nivel 3 — Buenas prácticas y principios confirmados (nunca bloquea)

- Principios con `estado: confirmado` en `principios.md`, entradas de Nivel 3 de
  `BASELINE-LLM.md`, buenas prácticas de ingeniería y smells de `revisar/SMELLS.md`
  (solo los introducidos o empeorados por el cambio).
- Se ofrecen como mejora opcional; el autor decide si adoptarlos.

### Fuera del borrador público — Principios `propuesto`

- Ningún principio con `estado: propuesto` (ni su texto ni su conclusión como si
  fuese norma) aparece en comentarios hacia el autor. Solo va a las notas
  privadas (`notas.md`) para estudio y criterio propio.

## Formato hacia el autor (Conventional Comments)

Estructura: `<label> [(decoración)]: <asunto>` seguido de una breve discusión.
Referencia: [Conventional Comments](https://conventionalcomments.org/).

| Origen / certeza | Etiqueta | Contenido exigido |
|---|---|---|
| Nivel 1 o Nivel 2 verificado | `issue (blocking):` | Evidencia en `archivo:línea`, impacto concreto y sugerencia accionable de arreglo. |
| Nivel 3 verificado | `suggestion (non-blocking):` | Por qué mejora el cambio y propuesta concreta, dejando claro que no bloquea. |
| Sospecha o contexto faltante (no verificado) | `question:` | Pregunta genuina para confirmar el supuesto antes de juzgar. |
| Acierto destacable (máximo uno por revisión) | `praise:` | Reconocimiento sincero y específico; omitir si no hay nada genuino. |

- **Sin `nitpick`**: los roces puramente cosméticos o de estilo no cubiertos por
  Nivel 1 se descartan.
- **Idioma**: el cuerpo y los comentarios se redactan en el idioma del cuerpo del
  PR; si está vacío, en el idioma de los últimos 20 commits de la rama base. Las
  etiquetas (`issue (blocking):`, `suggestion (non-blocking):`, `question:`,
  `praise:`) van siempre en inglés.
- **Fuentes, nunca IDs internos**: cita la fuente pública original (el campo
  `fuente` del principio, la URL de OWASP o la guía de Google), **nunca** un `id`
  interno del vault.
- **Veredicto sugerido** (en el resumen de la review):
  - *Request changes* si queda al menos un `issue (blocking)`.
  - *Comment* si no hay `blocking` pero falta contexto para juzgar el contrato
    (p. ej. el eje Spec no pudo evaluar).
  - *Approve* en el resto de casos.
