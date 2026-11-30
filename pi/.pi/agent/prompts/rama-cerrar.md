---
description: Cerrar la rama de una funcionalidad e integrarla en la rama base
argument-hint: [nombre de la rama; por defecto, en la que estoy]
---

**Argumento recibido**: ${@:-(ninguno)}

Cierra la funcionalidad: intégrala en la rama base y borra la rama. Enséñame qué vas a
integrar y espera mi OK antes de tocar nada.

**No hagas push. Nunca, hasta que yo lo pida explícitamente** — tampoco borrar la rama
en `origin`, que también es un push. Si la rama está publicada, dímelo al final y ya
decidiré yo.

## 1. Situarte

La rama objetivo es la del argumento; si no lo doy, la rama actual
(`git branch --show-current`). Llámala `<rama>`.

`<base>` es el nombre de la cabecera `Base` de `PLAN.md` (sin el sha): la resolvió
`/rama` al abrir la rama y es la fuente única. Si no hay `PLAN.md` o su cabecera no
tiene `Base` (plan antiguo), resuélvela como `/rama` —línea ``Rama base: `<nombre>` ``
del `AGENTS.md` del repo, si no `origin/HEAD` sin el prefijo `origin/`, si no
pregúntame— y dime que no la sacaste del plan. Si la actual **es** `<base>`, párate:
no hay nada que cerrar.

## 2. Puertas: si alguna falla, párate y dímelo

Ninguna se salta por tu cuenta. Ante una que falle, informa y espera; no improvises un
arreglo.

- **El plan es de esta rama**: la cabecera de `PLAN.md` dice a qué rama pertenece. Si no
  coincide con `<rama>`, para: estás a punto de cerrar una funcionalidad con el plan de
  otra.
- **Árbol limpio**: `git status --short` vacío. Si hay cambios sin commitear, no
  integres: o los commiteamos con `/commit` o me dices qué son. Nunca los descartes.
- **Hay algo que integrar**: `git log --oneline <base>..<rama>`. Si sale vacío, no hay
  nada que fusionar; pregúntame si lo que quiero es descartar (ver el final).
- **Plan cumplido**: en `PLAN.md`, ¿queda algún ciclo sin cerrar, o alguna puerta
  humana sin pasar? Si queda, dímelo y espera: cerrar con el plan a medias es
  exactamente lo que este flujo evita.
- **Verde**: ejecuta los comandos de la sección «Verificación» del plan (tests y
  linters). Si fallan, se acabó el cierre.
- **Commits atómicos**: repasa `git log <base>..<rama>` contra las reglas de `/commit`.
  Si algún commit hace dos cosas, dímelo — aún estamos a tiempo, la rama no está
  publicada.

## 3. Enséñame qué entra

- `git log --oneline <base>..<rama>` — la lista exacta de commits.
- `git diff --stat <base>...<rama>` — la superficie tocada (tres puntos: solo lo de la
  rama, no lo que avanzó `<base>` mientras tanto).
- Si el plan dejó una decisión difícil de revertir sin registrar, dímelo ahora: su
  sitio es un ADR y se commitea antes de integrar, no después.
- Un commit más, que aún no existe y que entra con el mismo OK: el cierre de la
  propuesta que el plan referencia, `docs: marcar <slug> como construida`. Solo cambia
  `docs/proposals/<slug>.md` (ver §4).

Espera mi OK.

## 4. Integrar

Con el OK, **antes de integrar** y estando en `<rama>`, cierra la propuesta del plan
(`docs/proposals/<slug>.md`): su estado pasa a `construida` y «Revisiones» gana la
línea ``- **<fecha>** — construida: <N> ciclos; integrada en `<base>` `` (sin hashes:
el rebase los cambia; `git log --grep <slug>` los encuentra). Después `git add` de
ese fichero solo y `git commit -m "docs: marcar <slug> como construida"`. Si el plan
no referencia propuesta (`—`), no hay nada que cerrar y este paso se omite. Invocar
`/rama-cerrar` ya es la petición de commitear esto (no incluye push).

Luego, poner `<base>` al día: `git fetch origin` (solo lee) y, si va por detrás,
`git switch <base>` + `git merge --ff-only origin/<base>`. Si eso no es fast-forward,
párate: `<base>` ha divergido y eso lo miramos juntos.

Luego, según esté publicada la rama o no — compruébalo con
`git ls-remote --exit-code --heads origin <rama>`:

**No publicada** (el caso normal, porque no hacemos push): rebase y fast-forward. Deja
historia lineal y **conserva cada commit atómico por separado**, que es justo lo que
`/commit` se molestó en construir.

```
git switch <rama>
git rebase <base>
git switch <base>
git merge --ff-only <rama>
```

**Publicada**: nada de rebase, no se reescribe lo que ya salió de aquí.

```
git switch <base>
git merge --no-ff <rama>
```

Si el rebase o el merge entran en conflicto, no me des solo la lista de ficheros:
**diagnostícalo por intención**. El texto en conflicto casi nunca dice quién tiene
razón.

Para cada fichero en conflicto, dime qué quería cada lado y de dónde lo sacas: el
`PLAN.md` de esta rama (su objetivo y su bitácora) y el mensaje del commit del otro
lado. Con eso propón una resolución y su porqué — casi siempre es «ambas intenciones
sobreviven, así», no «me quedo con una». Si las dos intenciones son de verdad
incompatibles, eso no es un conflicto de git: es una decisión de diseño y la tomo yo.

**Espera mi OK antes de escribir la resolución.** Nada de `--abort` sin avisar, y nada
de quedarte con un lado entero (`--ours`/`--theirs`) para salir del paso.

**Nunca `--squash`**: fundiría en un commit los ciclos que el plan mantuvo separados.

## 5. Limpiar

Solo después de que la integración haya salido bien, y ya desde `<base>`:

```
git branch -d <rama>
rm PLAN.md
```

`git branch -d` está pensado para fallar si algo se pierde: protesta si la rama no está
fusionada. **No pases a `-D`**; si protesta, es que la puerta 2 se saltó algo. Dímelo.

`PLAN.md` se borra aquí — es andamiaje y ese es su final. Si algo suyo debía sobrevivir,
ya se registró en el paso 3.

## 6. Cerrar

- `git log --oneline -5` de `<base>`, `git status --short` y `git branch`. El estado
  debe salir **vacío**: el cierre de la propuesta ya entró en la integración. Si no
  lo está, dime qué sobra; no lo dejes «para el próximo `/commit`».
- Si la rama existe en `origin`, recuérdamelo: queda viva ahí y limpiarla es un push
  que decido yo.
- Si el plan dejó gaps de aprendizaje detectados, recuérdame registrarlos en
  `aprendizaje.yaml` (AGENTS.md).

## Descartar en vez de integrar

Solo si te lo digo con esas palabras. Antes de borrar nada, enséñame
`git log --oneline <base>..<rama>` y dime qué trabajo se pierde exactamente, y que
después commitearás en `<base>` el cierre de la propuesta como `descartada`. Con mi
confirmación explícita, y no antes:

```
git switch <base>
git branch -D <rama>
rm PLAN.md
```

Luego, en `<base>`, edita `docs/proposals/<slug>.md`: estado `descartada` y, en
«Revisiones», el motivo. `git add` de ese fichero solo y
`git commit -m "docs: marcar <slug> como descartada"`. Cierra con
`git status --short` vacío: el descarte también termina limpio.
