export type Door = 'site' | 'embed' | '';
export type FieldErrors = Partial<Record<string, 'required' | 'invalidEmail'>>;

/** The door named in the address (`?door=embed`); '' when missing or unknown. */
export function parseDoor(params: URLSearchParams): Door {
	const door = params.get('door');
	return door === 'site' || door === 'embed' ? door : '';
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
