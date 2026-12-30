import { parse } from 'svelte/compiler';
import type { Fact } from './registry';

/**
 * Logic of `pnpm run check:copy` (scripts/check-copy.ts). Two rules:
 *
 * - wording: phrases listed in scripts/copy-rules.json must not appear.
 * - figure: a number with a unit must be a figure of facts.json with the same value and unit,
 *   and the fact must list the file in `usedIn`. Being strict on the file keeps `usedIn`
 *   true, and stops "3 m" registered for one claim from covering another claim elsewhere.
 */
export type Rule = 'wording' | 'figure';
/** A run of visible text and the line it starts on */
export type Segment = { text: string; line: number };
export type Violation = { file: string; rule: Rule; text: string; line: number; hint?: string };
/** An accepted occurrence. No line number: it would change with every edit. */
export type Accepted = Pick<Violation, 'file' | 'rule' | 'text'>;

// ---------------------------------------------------------------- visible text

type Node = { type: string; start: number; [key: string]: unknown };

const INLINE = new Set('a abbr b em i mark small span strong sub sup time wbr'.split(' '));
const VISIBLE_ATTRIBUTE = /^(alt|title|placeholder|label|content|aria-(label|description))$/;
const HIDDEN_PROP = /^(style|href|src|id|size|width|height|variant)$|class$/i;
const SKIPPED_NODES =
	/^(Comment|StyleDirective|ClassDirective|Import\w+|ExportAllDeclaration|TS(?!As|Satisfies|NonNull|TypeAssertion)\w+)$/;
const SKIPPED_KEYS = new Set(['metadata', 'typeAnnotation', 'leadingComments', 'trailingComments']);

/** Visible text of a .svelte file: markup, readable attributes and strings in the code. */
export function svelteText(source: string): Segment[] {
	const segments: Segment[] = [];
	const lineAt = (offset: number) => source.slice(0, offset).split('\n').length;
	const emit = (text: string, start: number) => {
		if (text.trim()) segments.push({ text, line: lineAt(start) });
	};

	// Text split by inline tags ("within <b>3</b> m") is read as one run.
	let run: { text: string; start: number } | undefined;
	const append = (text: string, start: number) => {
		if (!run && !text.trim()) return;
		run ??= { text: '', start: start + text.length - text.trimStart().length };
		run.text += text;
	};
	const flush = () => {
		if (run) emit(run.text, run.start);
		run = undefined;
	};

	function visitChildren(node: Node) {
		for (const [key, value] of Object.entries(node)) {
			if (!SKIPPED_KEYS.has(key)) visit(value);
		}
	}

	function visitAttribute(node: Node, isElement: boolean) {
		const name = node.name as string;
		const visible = isElement
			? VISIBLE_ATTRIBUTE.test(name) || name.startsWith('on')
			: !HIDDEN_PROP.test(name);
		if (!visible || node.value === true) return;
		const parts = [node.value].flat() as Node[];
		emit(parts.map((part) => (part.type === 'Text' ? part.data : '{}')).join(''), node.start);
		parts.filter((part) => part.type !== 'Text').forEach(visitChildren);
	}

	function visit(value: unknown): void {
		if (Array.isArray(value)) return value.forEach(visit);
		const node = value as Node | null;
		if (typeof node?.type !== 'string' || SKIPPED_NODES.test(node.type)) return;

		switch (node.type) {
			case 'Text':
				return append(node.data as string, node.start);
			case 'ExpressionTag': {
				const expression = node.expression as Node;
				if (typeof expression.value === 'string') return append(expression.value, node.start);
				append('{}', node.start);
				return visit(expression);
			}
			case 'Literal':
				if (typeof node.value === 'string') emit(node.value.replace(/\n/g, ' '), node.start);
				return;
			case 'TemplateLiteral': {
				const quasis = node.quasis as { value: { cooked: string } }[];
				emit(quasis.map((quasi) => quasi.value.cooked).join('{}'), node.start);
				return visit(node.expressions);
			}
			case 'Property': {
				// Object keys are not copy, and `--name` holds a CSS value.
				const key = node.key as Node;
				if (!String(key.value ?? '').startsWith('--')) visit(node.value);
				return;
			}
			case 'RegularElement':
			case 'Component': {
				const name = node.name as string;
				if (name === 'script' || name === 'style') return;
				const isElement = node.type === 'RegularElement';
				if (!INLINE.has(name)) flush();
				for (const attribute of node.attributes as Node[]) {
					if (attribute.type === 'Attribute') visitAttribute(attribute, isElement);
					else visit(attribute);
				}
				visit(node.fragment);
				if (!INLINE.has(name)) flush();
				return;
			}
		}
		const isBlock = /(Block|^Svelte\w+|^TitleElement)$/.test(node.type);
		if (isBlock) flush();
		visitChildren(node);
		if (isBlock) flush();
	}

	const root = parse(source, { modern: true });
	visit(root.module?.content);
	visit(root.instance?.content);
	visit(root.fragment);
	flush();
	return segments;
}

/** Strings of a .ts file. The Svelte parser reads TypeScript, so one walker serves both. */
export const tsText = (source: string) => svelteText(`<script lang="ts">${source}\n</script>`);

/** A news or blog post, without its HTML comments (line numbers are kept). */
export const postText = (source: string): Segment[] => [
	{ text: source.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' ')), line: 1 }
];

// ---------------------------------------------------------------- rules

/** Full-width digits, letters and signs become their ASCII form. */
const normalize = (text: string) => text.normalize('NFKC');
const compact = (text: string) => text.replace(/\s+/g, ' ').trim();
const lineOf = (text: string, index: number) => text.slice(0, index).split('\n').length - 1;

export function findWording(segments: Segment[], phrases: string[]) {
	const patterns = phrases.map((phrase) => {
		const escaped = normalize(phrase).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		return { phrase, regex: new RegExp(escaped.replace(/\s+/g, '\\s+'), 'gi') };
	});
	return segments.flatMap(({ text, line }) => {
		const clean = normalize(text);
		return patterns.flatMap(({ phrase, regex }) =>
			[...clean.matchAll(regex)].map((m) => ({ text: phrase, line: line + lineOf(clean, m.index) }))
		);
	});
}

/**
 * Dates, clock times, links and CSS values: replaced by spaces before looking for figures. Not by a
 * word character: FIGURE skips a number that follows one, as in "1日30分".
 */
const NOT_FIGURES = [
	/https?:\/\/\S+/g,
	/[\w:-]+-\[[^\]]*\]/g, // Tailwind arbitrary value
	/\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/g,
	/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{1,4}(,? \d{4})?/g,
	/\d+\s*月\s*\d+\s*日(\s*(\(.\))?\s*[-–~〜]\s*\d+\s*日)?/g,
	/\d+\s*時\s*\d+\s*分/g,
	/(?<![\d.~〜–-])1日(?!間|以内|で)/g, // "per day"
	/(?<![\d.,])0\s*(円|yen|JPY)/gi
];

/** [name used to compare units, spellings]. A null name means the spelling is the unit. */
const UNITS: [string | null, string][] = [
	[null, '分の\\d+|h\\s?\\d+\\s?m(?:in)?(?![a-z0-9])'],
	['km/h', 'km/h'],
	['m/s', 'm/s'],
	['m2', '(?:m2|sqm|square met(?:er|re)s?)(?![a-z0-9])|平方メートル'],
	['km', '(?:km|kilomet(?:er|re)s?)(?![a-z0-9])|キロメートル'],
	['cm', '(?:cm|centimet(?:er|re)s?)(?![a-z0-9])|センチ(?:メートル)?'],
	['mm', '(?:mm|millimet(?:er|re)s?)(?![a-z0-9])|ミリ(?:メートル)?(?!秒)'],
	['m', '(?:m|met(?:er|re)s?)(?![a-z0-9])|メートル'],
	['%', '%|percent|パーセント'],
	['seconds', '(?:sec|seconds?)(?![a-z])|秒'],
	['minutes', '(?:min|mins|minutes?)(?![a-z])|分(?![野割類析散岐])'],
	['hours', '(?:h|hrs?|hours?)(?![a-z0-9])|時間(?!帯)'],
	['days', '(?:business )?days?(?![a-z])|営業日|日間|日(?!に(?!短縮)|\\(|付|発|号|本)'],
	['weeks', 'weeks?(?![a-z])|週間'],
	['months', 'months?(?![a-z])|[かヶカヵ箇]月'],
	// "12階" and "12th floor" are places, not counts.
	['floors', 'floors?(?![a-z])|フロア|階建て|階層'],
	['steps', 'steps?(?![a-z])|ステップ'],
	['times', 'x(?![a-z0-9]|\\s*\\d)|×(?!\\s*\\d)|times(?![a-z])|fold(?![a-z])|倍'],
	['JPY', '(?:JPY|yen)(?![a-z])|円(?![滑形])'],
	[null, '[^\\d\\s、。]{1,3}(?=以内)']
];

const NUMBER = '\\d+(?:,\\d{3})*(?:\\.\\d+)?\\s?[万億]?';
const FIGURE = new RegExp(
	// Not inside a longer number, a name (v2, GP8) or a code (03-1234-5678)
	`(?<![\\w[]|\\w-|\\d[.,])(${NUMBER}(?:\\s?(?:[-–—~〜]|to)\\s?${NUMBER})?)\\+?[\\s-]?` +
		`(?:${UNITS.map(([, spellings]) => `(${spellings})`).join('|')})`,
	'gi'
);

const SCALE: Record<string, number> = { 万: 1e4, 億: 1e8 };
/** "1–3" → "1-3", "1,530万" → "15300000" */
const canonicalValue = (value: string) =>
	normalize(value)
		.split(/[-–—~〜]|to/i)
		.map((part) => {
			const digits = part.replace(/[,\s万億]/g, '');
			const scale = SCALE[part.trim().slice(-1)] ?? 1;
			return String(Math.round(Number(digits) * scale * 1e6) / 1e6);
		})
		.join('-');

export function findFigures(segments: Segment[]) {
	return segments.flatMap(({ text, line }) => {
		const clean = NOT_FIGURES.reduce(
			(rest, pattern) => rest.replace(pattern, (m) => m.replace(/[^\n]/g, ' ')),
			normalize(text)
		);
		return [...clean.matchAll(FIGURE)].flatMap((match) => {
			const index = UNITS.findIndex((_, i) => match[i + 2] !== undefined);
			const spelling = match[index + 2];
			if (/^[MHX]$/.test(spelling)) return []; // "5M" is not metres
			return {
				text: compact(match[0]),
				line: line + lineOf(clean, match.index),
				value: canonicalValue(match[1]),
				unit: UNITS[index][0] ?? spelling.toLowerCase()
			};
		});
	});
}

/** Figures that no fact covers for this file */
export function findUnregistered(file: string, segments: Segment[], facts: readonly Fact[]) {
	const known = facts.flatMap((fact) => {
		if (fact.kind !== 'figure') return [];
		const unit = findFigures([{ text: `1 ${fact.unit}`, line: 1 }])[0]?.unit ?? fact.unit;
		return { ...fact, value: canonicalValue(fact.value), unit };
	});
	return findFigures(segments).flatMap(({ text, line, value, unit }) => {
		const same = known.filter((fact) => fact.value === value && fact.unit === unit);
		if (same.some((fact) => fact.usedIn.includes(file))) return [];
		const ids = same.map((fact) => `"${fact.id}"`).join(' or ');
		const hint = ids
			? `if this is ${ids}, add the file to its usedIn in facts.json`
			: 'register it in src/lib/facts/facts.json, or remove it';
		return { text, line, hint };
	});
}

// ---------------------------------------------------------------- review dates

/** Review dates (`reviewedOn`) in a guide's copy.ts that are more than twelve months old */
export function findStaleReviews(source: string, today: string): string[] {
	// ISO dates sort as text
	const limit = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
	const dates = [...source.matchAll(/\breviewedOn\s*[:=]\s*['"](\d{4}-\d{2}-\d{2})['"]/g)];
	return dates.map(([, date]) => date).filter((date) => date < limit);
}

// ---------------------------------------------------------------- baseline

/** Each entry accepts one occurrence. `fixed` counts entries that match nothing any more. */
export function compareWithBaseline(violations: Violation[], baseline: Accepted[]) {
	const left = [...baseline];
	const added = violations.filter(({ file, rule, text }) => {
		const index = left.findIndex((a) => a.file === file && a.rule === rule && a.text === text);
		if (index >= 0) left.splice(index, 1);
		return index < 0;
	});
	return { added, remaining: baseline.length - left.length, fixed: left.length };
}
