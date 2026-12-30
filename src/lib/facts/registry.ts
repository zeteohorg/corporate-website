import * as z from 'zod/mini';
import rawFacts from './facts.json';

/**
 * Public figures and product statements, kept in one place (facts.json).
 *
 * `text` and `condition` hold the published wording. `usedIn` lists the files
 * that state the same fact, which may word it slightly differently.
 */

// zod/mini keeps the validator small in the browser bundle of pages that use a fact.
const nonEmpty = z.string().check(z.minLength(1));
const localized = z.strictObject({ en: nonEmpty, ja: nonEmpty });

const shared = {
	/** Stable key, kebab case */
	id: z.string().check(z.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)),
	text: localized,
	/** Condition printed with the fact */
	condition: z.optional(localized),
	/** Paths from the repository root */
	usedIn: z.array(nonEmpty).check(z.minLength(1)),
	/** ISO date of the last review */
	reviewedOn: z.optional(z.iso.date())
};

const factSchema = z.discriminatedUnion('kind', [
	z.strictObject({ ...shared, kind: z.literal('figure'), value: nonEmpty, unit: nonEmpty }),
	z.strictObject({ ...shared, kind: z.literal('statement') })
]);

export type Fact = z.infer<typeof factSchema>;
export type FactLang = keyof Fact['text'];

/** Validates raw entries; throws on a wrong shape or a repeated id. */
export function parseFacts(raw: unknown): Fact[] {
	const facts = z.array(factSchema).parse(raw);
	const seen = new Set<string>();
	for (const { id } of facts) {
		if (seen.has(id)) throw new Error(`Duplicate fact id: "${id}"`);
		seen.add(id);
	}
	return facts;
}

const facts = parseFacts(rawFacts);
const factsById = new Map(facts.map((entry) => [entry.id, entry]));

/** Throws on an unknown id, which fails the build because every page is prerendered. */
export function fact(id: string): Fact {
	const entry = factsById.get(id);
	if (!entry) throw new Error(`Unknown fact id: "${id}" (see src/lib/facts/facts.json)`);
	return entry;
}

export function factText(id: string, lang: FactLang): string {
	return fact(id).text[lang];
}

export function allFacts(): readonly Fact[] {
	return facts;
}
