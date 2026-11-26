import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const PROMPTS_DIR = dirname(fileURLToPath(import.meta.url));
const PI_PACKAGE = "@earendil-works/pi-coding-agent";

/** Raíz del paquete de pi que ejecuta el binario `pi` del PATH; lanza si no existe. */
function findPiRoot(): string {
	let bin: string;
	try {
		bin = realpathSync(execFileSync("sh", ["-c", "command -v pi"], { encoding: "utf8" }).trim());
	} catch {
		throw new Error("no se encontró pi en el PATH");
	}
	for (let dir = dirname(bin); dir !== dirname(dir); dir = dirname(dir)) {
		const manifest = join(dir, "package.json");
		if (existsSync(manifest) && JSON.parse(readFileSync(manifest, "utf8")).name === PI_PACKAGE) return dir;
	}
	throw new Error(`no se encontró el package.json de ${PI_PACKAGE} subiendo desde ${bin}`);
}

type Template = { name: string; content: string };

/** Expande `input` con el expansor real de pi sobre los prompts de este directorio. */
async function loadExpander(): Promise<{ expand: (input: string) => string; templates: Template[] }> {
	const modulePath = join(findPiRoot(), "dist/core/prompt-templates.js");
	if (!existsSync(modulePath)) throw new Error(`pi no tiene el módulo de plantillas en ${modulePath}`);
	const { loadPromptTemplates, expandPromptTemplate } = await import(pathToFileURL(modulePath).href);
	const { templates } = loadPromptTemplates({
		cwd: PROMPTS_DIR,
		agentDir: PROMPTS_DIR,
		promptPaths: [PROMPTS_DIR],
		includeDefaults: false,
	});
	return { expand: (input) => expandPromptTemplate(input, templates), templates };
}

const PROMPTS = ["rama", "plan-ejecutar", "rama-cerrar", "commit"];
const LINE = "**Argumento recibido**: ";

const lines = (text: string) => text.split("\n");

for (const name of PROMPTS) {
	test(`${name}: el prompt existe en el directorio`, () => {
		assert.ok(existsSync(join(PROMPTS_DIR, `${name}.md`)), `falta ${name}.md`);
	});

	test(`T1: el argumento llega a ${name}`, async () => {
		const { expand } = await loadExpander();
		assert.ok(lines(expand(`/${name} ARG_UNICO`)).includes(`${LINE}ARG_UNICO`));
	});

	test(`T3: sin argumento, ${name} muestra (ninguno)`, async () => {
		const { expand } = await loadExpander();
		assert.ok(lines(expand(`/${name}`)).includes(`${LINE}(ninguno)`));
	});
}

test("T2: un argumento entre comillas llega completo a commit", async () => {
	const { expand } = await loadExpander();
	assert.ok(lines(expand('/commit "dos palabras"')).includes(`${LINE}dos palabras`));
});

for (const name of PROMPTS) {
	test(`T6: la expansión de ${name} solo sustituye la línea de argumento`, async () => {
		const { expand, templates } = await loadExpander();
		const template = templates.find((t) => t.name === name);
		assert.ok(template, `falta el prompt ${name}`);
		assert.ok(template.content.includes("${@:-(ninguno)}"), `${name} no tiene la línea de argumento`);
		assert.equal(expand(`/${name} X`), template.content.replace("${@:-(ninguno)}", "X"));
	});
}
