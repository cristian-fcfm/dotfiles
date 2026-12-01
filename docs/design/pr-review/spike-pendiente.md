# Spike — comportamiento de la review `PENDING` e hilos en GitHub

- **Fecha**: 2026-12-01
- **Repositorio de prueba**: `<owner>/pr-review-sandbox#1` (privado, cuenta `<owner>`)
- **Preguntas** (Ciclo 1 de `PLAN.md`):
  1. ¿Crear una review `PENDING` (sin `event`) es visible o notifica al autor?
  2. ¿Permite GitHub más de una review `PENDING` por usuario en el mismo PR?
  3. ¿Funciona `reviewThreads.isResolved` vía `gh api graphql` y qué devuelve cuando hay comentarios en estado `PENDING`?

## 1. Visibilidad y notificación de una review `PENDING`

Llamada ejecutada:

```sh
gh api -X POST "repos/<owner>/pr-review-sandbox/pulls/1/reviews" \
  --input "$A/payload.json"
```

con `payload.json` armado mediante `jq -n` (`commit_id`, `body`, `comments` con `path`, `line`, `side: "RIGHT"`, **sin** campo `event`).

Resultado observado:

- Respuesta `200`: `{"id": <review_id>, "state": "PENDING", "submitted_at": null, "html_url": "...#pullrequestreview-<review_id>"}`.
- `GET /repos/.../pulls/1/comments` (endpoint de comentarios publicados del PR) devuelve `[]` (`length == 0`) mientras la review sigue `PENDING`. Los comentarios solo existen en `GET /repos/.../pulls/1/reviews/<id>/comments` para el propio autor del borrador.
- Documentación oficial de GitHub ([Reviewing proposed changes in a pull request](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request)):
  *«Before you submit your review, your line comments are pending and only visible to you. You can edit pending comments anytime before you submit your review.»*
  Al ser invisibles para cualquier otro usuario (incluido el autor del PR) y tener `submitted_at: null`, GitHub no dispara notificaciones a terceros hasta que el revisor envía la review manualmente en V6.
- Limitación de este entorno: al abrirse el PR con la misma cuenta `<owner>` (Opción A elegida por Cristian), la bandeja de correo de una segunda cuenta no se observó empíricamente. La evidencia es indirecta: `pulls/1/comments == []`, `submitted_at == null` y la documentación de GitHub sobre la visibilidad exclusiva del borrador.
- **Pregunta abierta para repos de trabajo**: «¿notifica al autor?» queda **sin medir con una segunda cuenta**. La propuesta dice que esta pregunta bloquea el uso en repos de trabajo, no el diseño. Antes del primer PR corporativo hay que repetir la prueba con un PR abierto por otra cuenta y mirar su bandeja.

## 2. ¿Una sola review `PENDING` por usuario?

Segunda llamada idéntica a `POST /repos/.../pulls/1/reviews` teniendo ya la review `<review_id>` en `PENDING`:

```text
gh: Unprocessable Entity (HTTP 422)
{
  "message": "Unprocessable Entity",
  "errors": ["User can only have one pending review per pull request"],
  "status": "422"
}
```

**Conclusión**: confirmado empíricamente. GitHub rechaza con `HTTP 422` y el mensaje exacto `"User can only have one pending review per pull request"`. El comportamiento cerrado de `SKILL.md` en V5 (parar y pedir a Cristian enviar o descartar el borrador previo en GitHub) y el aviso temprano en V7.1 coinciden exactamente con la API real.

## 3. `reviewThreads.isResolved` vía `gh api graphql`

Consulta ejecutada sobre el PR mientras existía una review `PENDING`:

```graphql
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviewThreads(first: 100) {
        nodes {
          isResolved
          isOutdated
          path
          line
          comments(first: 50) {
            nodes { author { login } state body replyTo { id } }
          }
        }
      }
    }
  }
}
```

Resultado real:

```json
{
  "isResolved": false,
  "isOutdated": false,
  "path": "src/agent.py",
  "line": 29,
  "comments": {
    "nodes": [
      {
        "author": { "login": "<owner>" },
        "state": "PENDING",
        "body": "issue (blocking): SQL interpolado con f-string (prueba spike).",
        "replyTo": null
      }
    ]
  }
}
```

**Hallazgo clave no previsto en el diseño**: para la cuenta autenticada del propio revisor, `reviewThreads` en GraphQL **sí incluye hilos cuyos comentarios están todavía en `state: "PENDING"`** (mientras que REST `/pulls/{n}/comments` los oculta). Por tanto, en V7.3 hay que pedir `state` en `comments.nodes` y filtrar `state != "PENDING"` para no confundir un borrador no enviado con un `blocking` ya comunicado al autor en una ronda previa.
