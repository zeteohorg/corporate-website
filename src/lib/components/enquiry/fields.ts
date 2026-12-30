// The values the form can send. The chat notice shows no others, and a test compares these lists
// with the options EnquiryForm.svelte renders.
export const FORM_NAME = 'contact-form';
export const FORM_LANGUAGES = ['en', 'ja'] as const;
export const INQUIRY_TYPES = ['astra_poc', 'demo', 'vendor', 'other'] as const;
export const SOURCES = [
	'ceatec-2026',
	'search',
	'social-media',
	'ai-assistant',
	'referral',
	'event',
	'other'
] as const;
export const DOORS = ['site', 'embed', 'quote', ''] as const;

export type Door = (typeof DOORS)[number];
export type FieldErrors = Partial<Record<string, 'required' | 'invalidEmail'>>;

/** The door named in the address (`?door=embed`); '' when missing or unknown. */
export function parseDoor(params: URLSearchParams): Door {
	const value = params.get('door');
	return DOORS.find((door) => door === value) ?? '';
}

export function validate(data: FormData): FieldErrors {
	const errors: FieldErrors = {};
	for (const field of ['name', 'email', 'company']) {
		if (!String(data.get(field) ?? '').trim()) errors[field] = 'required';
	}
	const email = String(data.get('email') ?? '').trim();
	if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'invalidEmail';
	return errors;
}

/** The url-encoded body to post. `page` may be a path or a full address; only its path is sent. */
export function buildBody(data: FormData, page: string, door: Door): string {
	// Iterates over every entry, so repeated names (the site-type[] checkboxes) are all kept
	const body = new URLSearchParams(data as unknown as Record<string, string>);
	body.set('sf_page', new URL(page, 'https://path.invalid').pathname);
	body.set('sf_door', door);
	return body.toString();
}
