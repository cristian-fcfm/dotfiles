import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const AGENTS_DIR = join(HERE, "../../../agents");
// Los consejeros leen código de trabajo: solo pueden salir hacia este proveedor (ADR 0004).
const ALLOWED_PROVIDER = "github-copilot";

/** Valor de `key` en el frontmatter de `md`, o `undefined` si no está. */
function frontmatter(md: string, key: string): string | undefined {
	const fm = md.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
	return fm.match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1].trim();
}

/** Cuerpo de `md`, sin el frontmatter. */
function body(md: string): string {
	return md.replace(/^---\n[\s\S]*?\n---\n/, "");
}

const COUNCIL = readdirSync(AGENTS_DIR).filter((f) => /^consejero-.*\.md$/.test(f)).sort();
const read = (file: string) => readFileSync(join(AGENTS_DIR, file), "utf8");

test("consejeros: existen exactamente claude, gpt y gemini", () => {
	assert.deepEqual(COUNCIL, ["consejero-claude.md", "consejero-gemini.md", "consejero-gpt.md"]);
});

test("consejeros: cada modelo es de github-copilot", () => {
	for (const file of COUNCIL) {
		const model = frontmatter(read(file), "model");
		assert.ok(model?.startsWith(`${ALLOWED_PROVIDER}/`), `${file}: modelo fuera de ${ALLOWED_PROVIDER}: ${model}`);
	}
});

test("consejeros: solo read, grep, find, ls", () => {
	for (const file of COUNCIL) {
		assert.equal(frontmatter(read(file), "tools"), "read, grep, find, ls", file);
	}
});

test("consejeros: el nombre coincide con el fichero y los cuerpos son idénticos", () => {
	for (const file of COUNCIL) {
		assert.equal(frontmatter(read(file), "name"), file.replace(/\.md$/, ""));
	}
	const [first, ...rest] = COUNCIL.map((f) => body(read(f)));
	for (const b of rest) assert.equal(b, first);
});

const SKILL = readFileSync(join(HERE, "SKILL.md"), "utf8");
/** Texto de la sección `## <heading>` de la skill, hasta la siguiente `## `. */
const section = (heading: RegExp): string =>
	SKILL.split(/^(?=## )/m).find((s) => heading.test(s.split("\n")[0])) ?? "";

test("skill: § 3a Consejo nombra los tres consejeros y remite al diseño", () => {
	const council = section(/^## 3a\b/);
	assert.ok(council, "falta la sección «## 3a. Consejo»");
	for (const file of COUNCIL) assert.ok(council.includes(file.replace(/\.md$/, "")), file);
	assert.match(council, /docs\/design\/model-council\.md/);
});

test("skill: el consejo comprueba PI_MODEL antes de sintetizar", () => {
	const council = section(/^## 3a\b/);
	assert.match(council, /\$PI_MODEL/);
	assert.match(council, /\*opus\*/);
	assert.match(council, /\/model/);
});

test("skill: el consejo va antes de escribir la propuesta y § 3 parte de la vertebral", () => {
	assert.ok(SKILL.indexOf("## 3a") < SKILL.indexOf("## 3. "), "§ 3a debe ir antes de § 3");
	assert.match(section(/^## 3\. /), /vertebral/);
});

test("skill: las enmiendas no convocan al consejo salvo que se pida", () => {
	assert.match(section(/^## 6\. /), /no convoca\w* al consejo/);
});

test("skill: § 4 pregunta por alternativas y riesgos compartidos del consejo", () => {
	const gate = section(/^## 4\. /);
	assert.match(gate, /patrón no elegido/);
	assert.match(gate, /riesgos compartidos/);
});
