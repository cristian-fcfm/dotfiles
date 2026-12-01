import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));

test("niveles y baseline existen, el baseline cita LLM01/02/05/06/07/10 y lleva el marcador YAGNI", () => {
	const nivelesPath = join(DIR, "NIVELES.md");
	const baselinePath = join(DIR, "BASELINE-LLM.md");
	assert.ok(existsSync(nivelesPath), "debe existir NIVELES.md");
	assert.ok(existsSync(baselinePath), "debe existir BASELINE-LLM.md");

	const niveles = readFileSync(nivelesPath, "utf8");
	for (const needle of [
		"Nivel 1",
		"Nivel 2",
		"Nivel 3",
		"issue (blocking)",
		"suggestion (non-blocking)",
		"question:",
		"praise:",
		"nitpick",
	]) {
		assert.match(niveles, new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
	}
	assert.doesNotMatch(niveles, /\bagentes-[a-z0-9-]+\b|\bddia-[a-z0-9-]+\b|\bsimplicidad-[a-z0-9-]+\b/);

	const baseline = readFileSync(baselinePath, "utf8");
	for (const code of ["LLM01", "LLM02", "LLM05", "LLM06", "LLM07", "LLM10"]) {
		assert.match(baseline, new RegExp(`\\b${code}\\b`), `BASELINE-LLM.md debe cubrir ${code}`);
	}
	assert.match(baseline, /QueryJobConfig\s*\(\s*query_parameters/);
	assert.doesNotMatch(baseline, /\bagentes-[a-z0-9-]+\b|\bddia-[a-z0-9-]+\b|\bsimplicidad-[a-z0-9-]+\b/);
	assert.match(
		baseline.trimEnd(),
		/YAGNI: ML cl[áa]sico \(leakage, skew, baseline de m[ée]tricas\) — techo: primer repo que entrene o eval[úu]e modelos\.?$/,
	);
});

const PINNED_PROVIDER = "anthropic";

function readSkill(): string {
	const skillPath = join(DIR, "SKILL.md");
	assert.ok(existsSync(skillPath), "debe existir SKILL.md");
	return readFileSync(skillPath, "utf8");
}

function extractPiInvocations(markdown: string): string[] {
	const blocks = [...markdown.matchAll(/```(?:sh|bash)\n([\s\S]*?)```/g)].map((m) => m[1]);
	const joined = blocks.map((b) => b.replace(/\\\n/g, " "));
	return joined
		.flatMap((b) => b.split("\n"))
		.map((l) => l.trim())
		.filter((l) => /(?:^|&&\s*|;\s*)(?:env\b[^|;&]*\s+)?pi\s+/.test(l));
}

test("T1 modelo anthropic y flags de aislamiento", () => {
	const skill = readSkill();
	const models = [...skill.matchAll(/--model\s+(\S+)/g)].map((m) => m[1]);
	assert.ok(models.length >= 2, "SKILL.md debe fijar --model tanto para relanzar la sesión como para los revisores");
	assert.deepEqual(
		models.filter((m) => !m.startsWith(`${PINNED_PROVIDER}/`)),
		[],
		"todo --model de SKILL.md debe empezar por anthropic/",
	);
	assert.doesNotMatch(skill, /modelo por defecto/i);

	const invocations = extractPiInvocations(skill);
	assert.ok(invocations.length > 0, "SKILL.md debe incluir el comando canónico de invocación de pi para los ejes");
	const reviewerInvocations = invocations.filter((cmd) => cmd.includes("--print"));
	assert.ok(reviewerInvocations.length > 0, "SKILL.md debe incluir invocación --print para los revisores");
	for (const cmd of reviewerInvocations) {
		assert.match(cmd, /--no-context-files\b/, `falta --no-context-files en: ${cmd}`);
		assert.match(cmd, /--no-approve\b/, `falta --no-approve en: ${cmd}`);
		const toolsMatch = cmd.match(/--tools\s+(\S+)/);
		assert.ok(toolsMatch, `falta --tools explícito en: ${cmd}`);
		const tools = toolsMatch[1].split(",");
		assert.ok(!tools.includes("bash"), `--tools no puede incluir bash: ${cmd}`);
	}
	assert.equal(
		invocations.length,
		reviewerInvocations.length,
		"ningún bloque ejecutable sh/bash de SKILL.md debe invocar pi sin modo --print aislado",
	);
});

test("T2 sin gh auth switch/pr checkout", () => {
	const skill = readSkill();
	for (const line of skill.split("\n")) {
		if (/gh\s+auth\s+switch|gh\s+pr\s+checkout/.test(line)) {
			assert.match(line, /nunca/i, `línea con comando prohibido sin «nunca»: ${line}`);
		}
	}
});

test("V1 valida O, R y N antes de usarlos en comandos", () => {
	const v1 = readSkill().match(/^## V1\b[\s\S]*?(?=^## )/m);
	assert.ok(v1, "SKILL.md debe tener sección V1");
	assert.match(v1[0], /"\$O"\s*=~\s*\^\[A-Za-z0-9\]\[A-Za-z0-9-\]\*\$/, "V1 debe validar O sin `.` ni `-` inicial");
	assert.match(v1[0], /"\$R"\s*=~\s*\^\[A-Za-z0-9\._-\]\+\$/, "V1 debe validar R admitiendo repos como `.github`");
	assert.match(v1[0], /"\$R"\s*!=\s*"\.\."/, "V1 debe rechazar R = `..`");
	assert.match(v1[0], /"\$N"\s*=~\s*\^\[1-9\]\[0-9\]\*\$/, "V1 debe validar N como entero positivo");
});

test("V5 ante 422 por pendiente previa muestra cuál es antes de parar", () => {
	const skill = readSkill();
	const v5 = skill.match(/^## V5\b[\s\S]*?(?=^## )/m);
	assert.ok(v5, "SKILL.md debe tener sección V5");
	assert.match(
		v5[0],
		/select\(\.user\.login\s*==\s*\$me\s+and\s+\.state\s*==\s*"PENDING"\)/,
		"V5 debe localizar la review pendiente de Cristian",
	);
	assert.match(v5[0], /\.html_url/, "V5 debe mostrar el html_url de la pendiente encontrada");
	assert.match(v5[0], /test\s+-n\s+"\$ME"/, "V5 debe comprobar que obtuvo el login antes de filtrar");
	assert.match(v5[0], /no\s+localizada/, "V5 debe decir si no encontró la pendiente");
});

test("T4 disable-model-invocation", () => {
	const skill = readSkill();
	const fm = skill.match(/^---\n([\s\S]*?)\n---/);
	assert.ok(fm, "SKILL.md debe empezar con frontmatter YAML");
	assert.match(fm[1], /^name:\s*revisar-pr\s*$/m);
	assert.match(fm[1], /^disable-model-invocation:\s*true\s*$/m);
});

test("T3 sin event, /events, gh pr review ni gh pr merge", () => {
	const skill = readSkill();
	assert.match(skill, /^##\s+V5\b/m, "SKILL.md debe definir la sección V5 de creación de review pendiente");
	assert.match(
		skill,
		/gh\s+api\s+-X\s+POST\s+"?repos\/\$O\/\$R\/pulls\/\$N\/reviews"?\s+--input\s+"\$A\/payload\.json"/,
		"V5 debe crear la review pendiente vía POST repos/$O/$R/pulls/$N/reviews --input \"$A/payload.json\"",
	);
	assert.match(skill, /jq\s+-n\b/, "V5 debe armar payload.json con jq -n sin interpolar texto libre en el shell");
	assert.match(skill, /\.state\s*==\s*"PENDING"/, "V5 debe verificar que .state == \"PENDING\"");
	assert.match(skill, /html_url/, "V5 debe mostrar html_url de la review pendiente");

	assert.doesNotMatch(skill, /\bevent\b/i, "SKILL.md no puede contener event");
	assert.doesNotMatch(skill, /\/events\b/i, "SKILL.md no puede llamar al endpoint /events");
	assert.doesNotMatch(skill, /\bgh\s+pr\s+review\b/i, "SKILL.md no puede contener gh pr review");
	assert.doesNotMatch(skill, /\bgh\s+pr\s+merge\b/i, "SKILL.md no puede contener gh pr merge");
});

test("V7 y V8 cubren re-revisión incremental, tope de rondas, borrado de $A y gaps anonimizados", () => {
	const skill = readSkill();
	assert.match(skill, /^##\s+V7\b/m, "SKILL.md debe definir la sección V7 de re-revisión incremental");
	assert.match(skill, /^##\s+V8\b/m, "SKILL.md debe definir la sección V8 de cierre y limpieza");

	// V7: última review enviada (distinta de PENDING), fallback por force-push, delta, estado de blockings y tope de rondas.
	assert.match(skill, /gh\s+api\s+user\s+--jq\s+\.login/, "V7 debe obtener el login actual con gh api user --jq .login");
	assert.match(
		skill,
		/gh\s+api\s+--paginate\s+--slurp\s+"?repos\/\$O\/\$R\/pulls\/\$N\/reviews"?/,
		"V7 debe listar las reviews paginadas del PR",
	);
	for (const line of skill.split("\n").filter((l) => /gh\s+api\s+--paginate\b/.test(l))) {
		assert.match(line, /--paginate\s+--slurp\b/, `--paginate sin --slurp concatena un array por página: ${line}`);
		assert.doesNotMatch(line, /\|\s*jq\b/, `gh api en tubería con jq oculta un fallo de gh como lista vacía: ${line}`);
	}
	assert.doesNotMatch(skill, /jq\s+'add'/, "add sin alternativa devuelve null ante una lista vacía");
	assert.match(skill, /no\s+lo\s+trates\s+como\s+ronda\s+1/, "V7 debe parar si no pudo leer las reviews previas");
	assert.match(skill, /git\s+-C\s+"\$A\/repo"\s+cat-file\s+-e\s+"\$LAST"/, "V7 debe comprobar si $LAST sigue alcanzable o hubo force-push");
	assert.match(skill, /previo\/delta\.patch/, "V7 debe guardar el diff incremental en previo/delta.patch");
	assert.match(skill, /no-repetir\.md/, "V7 debe escribir no-repetir.md para no repetir hallazgos");
	assert.match(
		skill,
		/`\.body`\s+de\s+cada\s+review/,
		"V7 debe incluir los comentarios del .body de reviews enviadas en no-repetir.md y blockings.json",
	);
	assert.match(skill, /isResolved/, "V7 debe consultar el estado de resolución de hilos (isResolved)");
	assert.match(
		skill,
		/comments\(first:\s*50\)\s*\{\s*nodes\s*\{[\s\S]*?\bstate\b/,
		"V7 debe pedir state en comments.nodes de GraphQL para ignorar hilos aún en PENDING",
	);
	for (const estado of ["resuelto", "sin cambios", "el autor respondió"]) {
		assert.match(skill, new RegExp(estado), `V7 debe reportar el estado «${estado}» para cada blocking previo`);
	}
	assert.match(skill, /ronda\s+`k\s*>=\s*3`/, "V7 debe fijar el tope en la tercera ronda");
	assert.match(skill, /no\s+repitas\s+el\s+comentario\s+inline/, "a partir de la tercera ronda V7 no repite el inline");
	assert.match(skill, /hablarlo\s+directamente\s+con\s+el\s+autor/, "a partir de la tercera ronda V7 sugiere conversar");

	// V8: limpieza de $A y propuesta de gaps anonimizados con confirmación humana antes de aprendizaje.yaml.
	assert.match(skill, /rm\s+-rf\s+"\$A"/, "V8 debe borrar el directorio temporal $A");
	assert.match(skill, /test\s+!\s+-e\s+"\$A"/, "V8 debe comprobar que $A ya no existe");
	assert.match(skill, /confirme\s+explícitamente/, "V8 solo escribe en aprendizaje.yaml lo que Cristian confirme");
	assert.match(skill, /aprendizaje\.yaml/, "V8 debe referenciar aprendizaje.yaml para gaps confirmados");
	assert.match(
		skill,
		/revisi[óo]n de PR de trabajo/,
		"V8 debe anonimizar detectado_en como «revisión de PR de trabajo, <fecha>»",
	);
});



