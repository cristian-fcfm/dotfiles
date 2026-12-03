# 4. Proveedores de modelo autorizados para código de trabajo

Fecha: 2026-12-01 · Estado: aceptado

## Contexto

Las skills y agentes de `pi` mandan código a modelos: la sesión principal, los
subagentes y los revisores. En repos de trabajo ese código solo puede ir a
proveedores cubiertos por un contrato corporativo. La regla estaba implícita y
repartida: `fdeac02` fijó los revisores de `revisar` en `anthropic` tratando a
Copilot como no autorizado, y `revisar-pr` exige `PI_PROVIDER = anthropic`.

Cristian confirmó que la cuenta de GitHub Copilot también es corporativa.

## Decisión

Lista de permitidos (todo lo que no está, se deniega):

- `anthropic`
- `github-copilot`, con todos los modelos que la cuenta corporativa expone
  (Claude, GPT, Gemini…)

Fuera de la lista, aunque estén configurados en `pi`: `opencode-go` y cualquier
proveedor sin contrato corporativo. Solo valen en repos personales.

## Consecuencias

- Un flujo que lea código de trabajo puede combinar familias de modelos vía
  Copilot (p. ej. un consejo de modelos en `disenar`) sin salir de la lista.
- El fijado en `anthropic` de `revisar` y el chequeo de `revisar-pr` siguen
  siendo correctos, pero más estrictos que esta lista; relajarlos es un cambio
  aparte, no una consecuencia automática.
- Un fallback de modelo nunca puede caer a un proveedor fuera de la lista: si
  el modelo elegido no está disponible, se degrada a otro de la lista o a la
  sesión principal, avisando.
- Añadir un proveedor exige confirmar antes que el contrato corporativo lo
  cubre y actualizar este ADR.
