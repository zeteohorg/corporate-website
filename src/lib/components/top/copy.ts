/** Text of the "two doors" block (Doors.svelte). */
export const en = {
	eyebrow: 'WHERE TO START',
	title: 'What do you need indoor positioning for?',
	site: {
		title: 'Use it on your site',
		body: "Indoor positioning where GPS can't reach, with no infrastructure to install."
	},
	embed: {
		title: 'Build it into your product',
		body: 'For makers, integrators and resellers who want indoor positioning in the product or service they sell.',
		link: 'Contact us about building it in →'
	}
};

export const ja: typeof en = {
	eyebrow: '目的から選ぶ',
	title: '屋内の位置測位を、どのように活用しますか？',
	site: {
		title: '現場で使う',
		body: 'GPSの届かない屋内でも、設備を設置せずに位置測位ができます。'
	},
	embed: {
		title: '製品に組み込む',
		body: '自社の製品やサービスに屋内の位置測位を組み込みたい、メーカー・システムインテグレーター・販売会社の方へ。',
		link: '組み込みについて問い合わせる →'
	}
};
