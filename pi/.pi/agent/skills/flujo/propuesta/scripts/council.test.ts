import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "council.ts");

/** Ejecuta `council.ts` con `args` y devuelve salida y código de salida. */
function council(...args: string[]) {
	const r = spawnSync("node", [SCRIPT, ...args], { encoding: "utf8" });
	return { code: r.status, out: r.stdout, err: r.stderr };
}

const MAP = "A=gpt,B=claude,C=gemini";

test("tally: el voto propio no suma y gana la de más puntos", () => {
	// gpt vota A (la suya) → se descarta, su primera válida es B.
	const r = council(
		"tally", "--map", MAP,
		"--vote", "gpt=RANKING: A > B > C",
		"--vote", "claude=RANKING: A > B > C",
		"--vote", "gemini=RANKING: A > C > B",
	);
	assert.equal(r.code, 0, r.err);
	assert.match(r.out, /^GANADORA: A$/m);
	assert.match(r.out, /A 2/);
	assert.match(r.out, /B 1/);
	assert.match(r.out, /C 0/);
});

test("tally: el voto propio no suma aunque fuera el único que la apoyara", () => {
	const r = council(
		"tally", "--map", MAP,
		"--vote", "gpt=RANKING: A > C > B",
		"--vote", "claude=RANKING: C > A > B",
		"--vote", "gemini=RANKING: B > A > C",
	);
	assert.equal(r.code, 0, r.err);
	assert.match(r.out, /^GANADORA: C$/m);
	assert.match(r.out, /A 0/);
});

test("tally: un empate devuelve todas las empatadas", () => {
	const r = council(
		"tally", "--map", "A=gpt,B=claude",
		"--vote", "gpt=RANKING: A > B",
		"--vote", "claude=RANKING: B > A",
	);
	assert.equal(r.code, 0, r.err);
	assert.match(r.out, /^EMPATE: A, B$/m);
	assert.doesNotMatch(r.out, /GANADORA/);
});

test("tally: un votante sin propuesta vota entero", () => {
	// gemini no entregó propuesta: su primera (B) suma 1 sin quitar nada.
	const r = council(
		"tally", "--map", "A=gpt,B=claude",
		"--vote", "gpt=RANKING: A > B",
		"--vote", "claude=RANKING: B > A",
		"--vote", "gemini=RANKING: B > A",
	);
	assert.equal(r.code, 0, r.err);
	assert.match(r.out, /^GANADORA: B$/m);
	assert.match(r.out, /B 2/);
	assert.match(r.out, /A 1/);
});

test("tally: un ranking mal formado falla con motivo", () => {
	const r = council("tally", "--map", MAP, "--vote", "gpt=me gusta la B");
	assert.notEqual(r.code, 0);
	assert.match(r.err, /gpt/);
	assert.match(r.err, /RANKING/);
});

test("tally: un ranking con letras inexistentes falla con motivo", () => {
	const r = council("tally", "--map", "A=gpt,B=claude", "--vote", "claude=RANKING: B > A > Z");
	assert.notEqual(r.code, 0);
	assert.match(r.err, /claude/);
	assert.match(r.err, /Z/);
});

test("tally: el ranking se lee de la última línea con RANKING", () => {
	const r = council(
		"tally", "--map", "A=gpt,B=claude",
		"--vote", "claude=Prefiero A por X.\nRANKING: A > B",
	);
	assert.equal(r.code, 0, r.err);
	assert.match(r.out, /^GANADORA: A$/m);
});

const ADVISERS = ["claude", "gpt", "gemini"];

for (const n of [1, 2, 3]) {
	test(`assign: ${n} consejero(s) → biyección con letras consecutivas desde A`, () => {
		const names = ADVISERS.slice(0, n);
		const r = council("assign", ...names);
		assert.equal(r.code, 0, r.err);
		const map = JSON.parse(r.out) as Record<string, string>;
		assert.deepEqual(Object.keys(map).sort(), "ABC".slice(0, n).split(""));
		assert.deepEqual(Object.values(map).sort(), [...names].sort());
	});
}

test("assign: el reparto es aleatorio", async () => {
	const { assign } = await import("./council.ts");
	const seen = new Set(Array.from({ length: 50 }, () => JSON.stringify(assign(ADVISERS))));
	assert.ok(seen.size > 1, "50 repartos idénticos: no se baraja");
});

test("assign: sin consejeros falla con motivo", () => {
	const r = council("assign");
	assert.notEqual(r.code, 0);
	assert.match(r.err, /consejero/);
});

test("assign: corre también cuando se invoca por un symlink de directorio (stow)", () => {
	const tmp = mkdtempSync(join(tmpdir(), "council-"));
	try {
		symlinkSync(dirname(SCRIPT), join(tmp, "scripts"));
		const r = spawnSync("node", [join(tmp, "scripts", "council.ts"), "assign", "claude", "gpt"], { encoding: "utf8" });
		assert.equal(r.status, 0, r.stderr);
		assert.deepEqual(Object.keys(JSON.parse(r.stdout)), ["A", "B"]);
	} finally {
		rmSync(tmp, { recursive: true });
	}
});
