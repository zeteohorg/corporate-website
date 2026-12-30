const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
const NOT_PRINTED = /\bclass="[^"]*(?<![\w-])screen-only(?![\w-])/;

/**
 * The text of the built page that ends up in the PDF: the article without its `screen-only`
 * parts, whitespace collapsed. Markup, class names and comments do not change the result, so a
 * new build of the same text gives the same value. Used by scripts/build-pack-pdf.mjs.
 */
export function packText(html: string): string {
	const article = html.match(/<article\b[^>]*\bapproval-pack\b[\s\S]*?<\/article>/)?.[0];
	if (!article) throw new Error('The page has no approval pack article');

	let text = '';
	let end = 0;
	let hiddenDepth = 0;
	const markup = /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
	for (const match of article.matchAll(markup)) {
		const [token, slash, name, attributes] = match;
		if (!hiddenDepth) text += article.slice(end, match.index);
		end = match.index + token.length;
		if (!name) continue; // a comment
		text += ' ';
		if (VOID.test(name) || attributes.endsWith('/')) continue;
		if (slash) hiddenDepth = Math.max(0, hiddenDepth - 1);
		else if (hiddenDepth || NOT_PRINTED.test(attributes)) hiddenDepth += 1;
	}
	return text.replace(/\s+/g, ' ').trim();
}
