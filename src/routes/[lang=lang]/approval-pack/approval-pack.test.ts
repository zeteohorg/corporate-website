import { describe, expect, it } from 'vitest';
import { findFigures, tsText } from '../../../lib/facts/copy-check';
import { fact } from '../../../lib/facts/registry';
import { alternatesFor, prerenderEntries } from '../../../lib/pages/registry';
import { load } from './+page';
import { ja, type Cell } from './copy';
import source from './copy.ts?raw';

const rows: Array<{ label: string; cell: Cell }> = [
	...ja.specs.rows,
	...ja.steps.setup,
	...ja.data.site,
	...ja.data.web,
	...ja.cost.rows,
	...ja.contact.rows
];
const open = (lang: string) => load({ params: { lang } } as Parameters<typeof load>[0]);

describe('approval pack', () => {
	it('exists in Japanese only', () => {
		expect(open('ja')).toBeUndefined();
		expect(() => open('en')).toThrow(expect.objectContaining({ status: 404 }));
		expect(prerenderEntries()).toContain('/ja/approval-pack/');
		expect(prerenderEntries()).not.toContain('/en/approval-pack/');
		expect(alternatesFor('/approval-pack/').map(({ path }) => path)).not.toContain(
			'/en/approval-pack/'
		);
	});

	it('uses registered facts only', () => {
		const ids = rows.flatMap(({ cell }) => ('facts' in cell ? cell.facts : []));
		expect(ids.length).toBeGreaterThan(0);
		for (const id of ids) expect(() => fact(id)).not.toThrow();
	});

	it('takes every specification from the registry', () => {
		expect(ja.specs.rows.filter(({ cell }) => !('facts' in cell))).toEqual([]);
	});

	it('has no figure typed by hand', () => {
		expect(findFigures(tsText(source))).toEqual([]);
	});

	it('leaves no answer empty', () => {
		expect(rows.filter(({ cell }) => 'text' in cell && !cell.text.trim())).toEqual([]);
	});
});
