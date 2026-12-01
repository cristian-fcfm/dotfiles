import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "SKILL.md"), "utf8");
// El revisor puede leer código de trabajo: solo debe salir hacia este proveedor.
const PINNED_PROVIDER = "anthropic";

test("los revisores se lanzan con un modelo fijado de Anthropic", () => {
	const models = [...SKILL.matchAll(/--model\s+(\S+)/g)].map((m) => m[1]);
	assert.ok(models.length > 0, "revisar debe fijar el modelo de sus revisores con --model <proveedor>/<id>");
	assert.deepEqual(models.filter((m) => !m.startsWith(`${PINNED_PROVIDER}/`)), []);
});

test("ante un modelo no disponible no se recurre al modelo por defecto de pi", () => {
	assert.doesNotMatch(SKILL, /modelo por defecto/i);
});
