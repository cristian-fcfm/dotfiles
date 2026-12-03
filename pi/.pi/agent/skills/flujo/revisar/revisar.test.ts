import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL = readFileSync(join(HERE, "SKILL.md"), "utf8");
const REVISOR = readFileSync(join(HERE, "../../../agents/revisor.md"), "utf8");
// El revisor puede leer código de trabajo: solo debe salir hacia este proveedor (ADR 0004).
const PINNED_PROVIDER = "anthropic";

/** Valor de `key` en el frontmatter de `md`, o `undefined` si no está. */
function frontmatter(md: string, key: string): string | undefined {
	const fm = md.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
	return fm.match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1].trim();
}

test("el revisor fija un modelo de Anthropic", () => {
	const model = frontmatter(REVISOR, "model");
	assert.ok(model, "revisor.md debe fijar model: <proveedor>/<id>");
	assert.ok(model.startsWith(`${PINNED_PROVIDER}/`), `modelo fuera de ${PINNED_PROVIDER}: ${model}`);
});

test("el revisor es de solo lectura y sin bash", () => {
	assert.equal(frontmatter(REVISOR, "tools"), "read, grep, find, ls");
});

test("revisar lanza los revisores con un solo mecanismo, la tool subagent", () => {
	assert.match(SKILL, /tool `subagent`/);
	assert.doesNotMatch(SKILL, /pi --print|--model\s/);
});

test("ante un modelo no disponible no se recurre al modelo por defecto de pi", () => {
	assert.doesNotMatch(SKILL, /modelo por defecto/i);
});
