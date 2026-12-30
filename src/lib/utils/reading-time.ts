export function formatReadingTime(content: string, locale: string = 'en'): string {
	const wordsPerMinute = locale === 'ja' ? 400 : 200;

	// A tag becomes a space, so that the text of neighbouring table cells stays separate.
	const text = content.replace(/<[^>]+>/g, ' ');
	const words = text.trim().split(/\s+/).length;
	const minutes = Math.ceil(words / wordsPerMinute);

	if (locale === 'ja') {
		return `約${minutes}分で読めます`;
	}
	return `${minutes} min read`;
}
