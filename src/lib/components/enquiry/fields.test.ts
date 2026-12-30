import { expect, it } from 'vitest';
import { buildBody, parseDoor, validate } from './fields';

function form(...extra: [string, string][]) {
	const data = new FormData();
	for (const [name, value] of [['name', 'A'], ['company', 'B'], ...extra]) data.append(name, value);
	return data;
}

it('requires name, email and company', () => {
	const missing = { name: 'required', email: 'required', company: 'required' };
	expect(validate(new FormData())).toEqual(missing);
	expect(validate(form(['email', ' ']))).toEqual({ email: 'required' });
	expect(validate(form(['email', 'a@example.com']))).toEqual({});
});

it.each(['a', 'a@b', 'a b@example.com', '@example.com'])('rejects the address %s', (email) => {
	expect(validate(form(['email', email]))).toEqual({ email: 'invalidEmail' });
});

it.each([
	['?door=embed', 'embed'],
	['?utm_source=x&door=site', 'site'],
	['?door=quote', 'quote'],
	['', ''],
	['?door=', ''],
	['?door=other', ''],
	['?door=EMBED', ''],
	['?door=other&door=embed', '']
])('reads the door from "%s"', (query, door) => {
	expect(parseDoor(new URLSearchParams(query))).toBe(door);
});

it.each(['site', 'embed', 'quote', ''] as const)(
	'sends the path without query, and door "%s"',
	(door) => {
		const data = form(['sf_door', 'old'], ['site-type[]', 'factory'], ['site-type[]', 'other']);
		const body = new URLSearchParams(buildBody(data, '/en/company/?utm_source=x#poc', door));
		expect(body.getAll('sf_page')).toEqual(['/en/company/']);
		expect(body.getAll('sf_door')).toEqual([door]);
		expect(body.getAll('site-type[]')).toEqual(['factory', 'other']);
	}
);
