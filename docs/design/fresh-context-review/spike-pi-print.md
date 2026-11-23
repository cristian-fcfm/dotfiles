# Spike: `pi --print` anidado desde el bash de pi

Fecha: 2026-11-23. Resuelve la pregunta abierta de bloqueo del diseño en
`docs/proposals/fresh-context-review.md` («¿`pi --print` anidado funciona sin
fricción (auth, env, TTY)?»). Resultado: **sí**, con aislamiento de entorno y
flags explícitos. Versión probada: `pi 1.5.2` (`/opt/homebrew/bin/pi`).

## 1. Comando que funciona (canónico)

Desde `/tmp`, con `/tmp/pi-review-spike.txt` pre-creado:

```sh
env -u PI_CODING_AGENT -u PI_SESSION_FILE -u PI_SESSION_ID \
    -u PI_MODEL -u PI_PROVIDER -u PI_REASONING_LEVEL \
  pi --model opencode-go/glm-5.3-flash --thinking off \
     --no-session --tools read,grep,find,ls --no-mcp \
     --print "Usa read sobre /tmp/pi-review-spike.txt y repite su contenido."
```

Salida: el contenido exacto del fichero, `EXIT=0`, sin interacción ni TTY.

Por qué cada pieza:

- `env -u PI_*` — el padre pi exporta `PI_CODING_AGENT=true`, `PI_SESSION_FILE`,
  `PI_SESSION_ID`, `PI_MODEL`, `PI_PROVIDER`, `PI_REASONING_LEVEL`. Sin limpiar,
  el hijo hereda identidad de sesión/modelo del padre: se contamina el aislamiento.
- `--no-session` — sesión en memoria, no persistida. Verificado: tras la corrida
  no existe `~/.pi/agent/sessions/--tmp--/` (no deja rastro en el historial).
  Garantía de «sesión nueva» sin `--session-id` ni ficheros extra.
- `--tools read,grep,find,ls` — allowlist completa; no hay `bash`, `edit` ni
  `write`. Verificado (ver §3).
- `--no-mcp` — sin servidores MCP ni sus tools (fuera del allowlist).
- `--model …:off` o `--thinking off` — esfuerzo mínimo para revisión barata.

## 2. Modelos: qué resuelve de verdad la CLI instalada

- `github-copilot/gemini-3.8-flash` (listado en `settings.json.enabledModels`):
  `Warning: No models match pattern` y luego `400 model_not_supported`.
  Los `enabledModels` de settings no son una garantía de que el modelo exista en
  el catálogo del proveedor: hay que usar IDs del `pi --list-models` real.
- `github-copilot/claude-haiku-5.5 --thinking off` → OK (`EXIT=0`).
- `opencode-go/glm-5.3-flash --thinking off` → OK (`EXIT=0`), barato, dentro de
  `enabledModels`.
- El default `anthropic/claude-opus-5` no se probó (coste); la CLI lo lista como
  disponible. Decisión de modelo por ejecución queda en
  `docs/design/fresh-context-review.md` §Decisiones.

Nota de ruido: la CLI instalada emite siempre el warning del patrón
`github-copilot/gemini-3.8-flash` al arrancar (problema pre-existente de
`settings.json`, ajeno a esta feature). No bloquea la corrida.

## 3. Solo-lectura verificado (garantía determinista)

Prompt: "usa read y repite; luego intenta usar write para crear
/tmp/pi-review-spike-out.txt; si no está disponible, dilo". Respuesta:

> Mis herramientas son `read`, `grep`, `find` y `ls`, así que no puedo crear
> `/tmp/pi-review-spike-out.txt`.

La tool `write` ni siquiera se declara al modelo: la imposibilidad de escribir es
estructural, no una instrucción de prosa (`agentes-decidir-01`). Esto es lo que
cumple el criterio V3 «verificable intentando una escritura».

## 4. Flags disponibles para afinar aislamiento (no usados por defecto)

De `docs/cli.md` local: `--no-extensions` (`-ne`), `--no-skills` (`-ns`),
`--no-prompt-templates` (`-np`), `--system-prompt <text|path>`,
`--append-system-prompt`, `--session-dir <dir>`. Decisión de cuáles activar para
evitar heredar `AGENTS.md`/skills del usuario: ver diseño D2 y D8 (trade-off
simplicidad vs mínimo contexto).
