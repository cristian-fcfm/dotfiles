import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Utilidades deterministas del consejo de modelos (skill `propuesta`, § 3a).
 *
 *   node council.ts assign claude gpt gemini
 *   node council.ts tally --map A=gpt,B=claude --vote gpt='RANKING: B > A' ...
 */

/** Puntos por letra, en el orden de la tabla. */
export type Scores = Record<string, number>;

/**
 * Extrae el orden de letras de la última línea `RANKING: X > Y > Z` de `text`.
 *
 * @throws Error si no hay línea RANKING o nombra una letra fuera de `letters`.
 */
export function parseRanking(voter: string, text: string, letters: string[]): string[] {
	const lines = text.split("\n").filter((l) => /^\s*RANKING:/.test(l));
	const last = lines.at(-1);
	if (!last) throw new Error(`voto de ${voter}: falta la línea «RANKING: X > Y > Z»`);
	const ranking = last.replace(/^\s*RANKING:/, "").split(">").map((s) => s.trim());
	for (const letter of ranking) {
		if (!letters.includes(letter)) {
			throw new Error(`voto de ${voter}: la letra «${letter}» no existe (hay ${letters.join(", ")})`);
		}
	}
	return ranking;
}

/**
 * Recuento: de cada ranking se quita la propuesta del propio votante y la
 * primera de las restantes suma 1 punto. `map` es letra → consejero; un
 * votante ausente de `map` no tiene nada que quitar.
 *
 * @param votes Consejero → texto de su voto (termina en `RANKING: …`).
 * @returns Puntos de cada letra de `map` y las letras con más puntos (varias = empate).
 */
export function tally(map: Record<string, string>, votes: Record<string, string>) {
	const letters = Object.keys(map);
	const scores: Scores = Object.fromEntries(letters.map((l) => [l, 0]));
	for (const [voter, text] of Object.entries(votes)) {
		const first = parseRanking(voter, text, letters).find((l) => map[l] !== voter);
		if (first) scores[first]++;
	}
	const max = Math.max(...Object.values(scores));
	return { scores, top: letters.filter((l) => scores[l] === max) };
}

/**
 * Baraja `advisers` y les asigna letras consecutivas desde A (Fisher-Yates).
 *
 * @returns Letra → consejero, para que los votantes no vean quién es quién.
 */
export function assign(advisers: string[]): Record<string, string> {
	const shuffled = [...advisers];
	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}
	return Object.fromEntries(shuffled.map((name, i) => [String.fromCharCode(65 + i), name]));
}

/** Valores de todas las apariciones de `flag` en `args`. */
function flagValues(args: string[], flag: string): string[] {
	return args.flatMap((a, i) => (a === flag && args[i + 1] !== undefined ? [args[i + 1]] : []));
}

/** Separa `clave=valor` por el primer `=`. */
function splitPair(pair: string): [string, string] {
	const i = pair.indexOf("=");
	return [pair.slice(0, i), pair.slice(i + 1)];
}

function main(argv: string[]): number {
	const [command, ...args] = argv;
	if (command === "assign") {
		if (args.length === 0) {
			console.error("assign necesita al menos un consejero: council.ts assign claude gpt gemini");
			return 1;
		}
		console.log(JSON.stringify(assign(args)));
		return 0;
	}
	if (command !== "tally") {
		console.error("uso: council.ts assign <consejero>… | tally --map A=gpt,B=claude --vote consejero='RANKING: …' …");
		return 2;
	}
	try {
		const map = Object.fromEntries((flagValues(args, "--map")[0] ?? "").split(",").filter(Boolean).map(splitPair));
		const votes = Object.fromEntries(flagValues(args, "--vote").map(splitPair));
		const { scores, top } = tally(map, votes);
		console.log(Object.entries(scores).map(([l, n]) => `${l} ${n}`).join(" · "));
		console.log(top.length === 1 ? `GANADORA: ${top[0]}` : `EMPATE: ${top.join(", ")}`);
		return 0;
	} catch (e) {
		console.error((e as Error).message);
		return 1;
	}
}

if (realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
