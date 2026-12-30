import { expect, it } from 'vitest';
import { packText } from './pack-text';

const page = (body: string, attributes = 'class="approval-pack z-container"') =>
	`<body><header>Menu</header><article ${attributes}>${body}</article><footer>End</footer></body>`;

it('reads the article only', () => {
	expect(packText(page('<h1>資料</h1><p>本文</p>'))).toBe('資料 本文');
});

it('ignores whitespace, comments, class names and attributes', () => {
	const plain = packText(page('<h1>資料</h1><p>本文です</p>'));
	const other = page(
		'\n<!--[--><h1 class="a > b">\n資料 </h1>\t<p id="x">本文<!---->です</p><!--]-->',
		'class="z-section approval-pack svelte-1abc"'
	);
	expect(packText(other)).toBe(plain);
});

it('leaves out what is not printed, however deep', () => {
	const form = '<form><input name="a"><br/><div><label>Name</label></div></form>';
	const html = page(`<p>A</p><div class="screen-only svelte-1">${form}Send</div><p>B</p>`);
	expect(packText(html)).toBe('A B');
	expect(packText(page('<p class="not-screen-only">A</p>'))).toBe('A');
});

it('changes with the text', () => {
	expect(packText(page('<p>A</p>'))).not.toBe(packText(page('<p>B</p>')));
});

it('fails on a page without the article', () => {
	expect(() => packText('<body></body>')).toThrow('no approval pack');
});
