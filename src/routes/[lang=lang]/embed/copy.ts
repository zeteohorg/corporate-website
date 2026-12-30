import type { GuideContent, GuideTable } from '../../../lib/components/guide/types';
import type { Language } from '../../../lib/utils/language';

/**
 * What an integrator can ask for. To change what the page says about an item, change its
 * `status` here: both languages follow.
 *
 * `ask` means that the site publishes no answer for use inside another company's product, even
 * where it makes a statement about use on a site. The `question` column holds questions to
 * settle together, never an answer.
 */
export type Status = 'available' | 'on-request' | 'planned' | 'ask';
type Item = { id: string; status: Status } & Record<Language, { name: string; question: string }>;

export const statusLabels: Record<Language, Record<Status, string>> = {
	en: {
		available: 'Available',
		'on-request': 'On request',
		planned: 'Planned',
		ask: 'Ask us'
	},
	ja: {
		available: '提供中',
		'on-request': 'ご依頼に応じて提供',
		planned: '提供予定',
		ask: 'お問い合わせください'
	}
};

export const items: Item[] = [
	{
		id: 'output-format',
		status: 'ask',
		en: {
			name: 'Positioning output format',
			question: 'In what form, and how often, does your product need to receive positions?'
		},
		ja: {
			name: '測位結果の出力形式',
			question: '位置情報を、どのような形式と頻度で製品側に渡す必要がありますか？'
		}
	},
	{
		id: 'processing',
		status: 'ask',
		en: {
			name: 'On-device or server processing',
			question: 'Where should positions be calculated, and is a network connection always there?'
		},
		ja: {
			name: '端末上の処理とサーバー処理',
			question: '位置の計算をどこで行いますか？ネットワークには常に接続できますか？'
		}
	},
	{
		id: 'devices',
		status: 'ask',
		en: {
			name: 'Supported devices',
			question: 'Which device, operating system and sensors does your product use?'
		},
		ja: {
			name: '対応デバイス',
			question: '製品で使用する機器、OS、センサーは何ですか？'
		}
	},
	{
		id: 'documentation',
		status: 'ask',
		en: {
			name: 'Documentation',
			question: 'What does your development team need to read, and in which language?'
		},
		ja: {
			name: '技術資料',
			question: '開発の担当者には、どのような内容の資料が、どの言語で必要ですか？'
		}
	},
	{
		id: 'evaluation-kit',
		status: 'ask',
		en: {
			name: 'Evaluation kit',
			question: 'What do you need in hand to test positioning in your own environment?'
		},
		ja: {
			name: '評価キット',
			question: '自社の環境で位置測位を試すために、何が必要ですか？'
		}
	},
	{
		id: 'support',
		status: 'ask',
		en: {
			name: 'Support during integration',
			question: 'At which stages of development would you want help, and of what kind?'
		},
		ja: {
			name: '組み込み時の技術支援',
			question: '開発のどの段階で、どのような支援が必要ですか？'
		}
	}
];

/** One row per item, with the status in words. */
export function itemRows(lang: Language, list = items): GuideTable['rows'] {
	return list.map((item) => [
		item[lang].name,
		item[lang].question,
		statusLabels[lang][item.status]
	]);
}

/** Product statements already on the site, as ids of facts.json. */
const publishedFacts = {
	where: { facts: ['smartphone-only'] },
	infrastructure: { facts: ['no-infrastructure'] },
	accuracy: { facts: ['positioning-accuracy'] },
	devices: { facts: ['supported-devices'] },
	trails: { facts: ['trails-availability'] },
	astra: { facts: ['astra-availability', 'astra-development-stage'] }
};

const shared = {
	pageId: 'embed',
	door: 'embed',
	reviewedOn: '2026-12-31',
	related: ['factory', 'construction', 'logistics', 'company']
} satisfies Partial<GuideContent>;

export const en: GuideContent = {
	...shared,
	meta: {
		title: 'Build indoor positioning into your product',
		description:
			'For device makers, system integrators and resellers: how a collaboration on indoor positioning usually starts, and what to settle before building it in.'
	},
	title: 'How can you build indoor positioning into your own product?',
	answer:
		'It starts with a conversation about your product, followed by an evaluation and then an agreement. What can be handed over, in what form and on what terms is discussed case by case, so please ask us using the form on this page.',
	sections: [
		{
			id: 'who',
			heading: 'Who is this page for?',
			paragraphs: [
				'This page is for companies that want indoor positioning in the product or service they sell, rather than on a site they run themselves.'
			],
			list: {
				items: [
					'Device makers who want their equipment to know its position indoors',
					'System integrators who want to add positions to a system they deliver',
					'Resellers who want to include indoor positioning in what they offer'
				]
			}
		},
		{
			id: 'start',
			heading: 'How does a collaboration usually start?',
			paragraphs: [
				'It usually goes through the three steps below. An enquiry commits neither side to the next step, and the terms are not decided in advance.'
			],
			list: {
				ordered: true,
				items: [
					'Conversation: you tell us about your product, where it is used and what you need positions for.',
					'Evaluation: we agree on what to check and under which conditions, and look at the results together.',
					'Agreement: if both sides want to continue, we discuss the scope, the form of delivery and the terms.'
				]
			}
		},
		{
			id: 'needs',
			heading: 'What does an integrator typically need?',
			paragraphs: [
				'These are the points that usually need settling before positioning is built into a product. The questions can help you prepare for the first conversation; you do not need every answer to contact us.',
				'“Ask us” means that we have not published an answer for use inside another company’s product, even where we publish one for use on a site. It does not mean that the item is available.'
			],
			table: {
				caption: 'Points to settle before building positioning in',
				headers: ['Item', 'What to think about', 'Status'],
				rows: itemRows('en')
			}
		},
		{
			id: 'published',
			heading: 'What is already published about the technology?',
			paragraphs: [
				'The statements below describe TRAILS and Astra as used on a site. Whether they also hold inside your product depends on its hardware and on how it is used, so please confirm with us.'
			],
			table: {
				caption: 'Published statements about TRAILS and Astra',
				headers: ['Item', 'Statement'],
				rows: [
					['Where it works', publishedFacts.where],
					['Equipment in the building', publishedFacts.infrastructure],
					['Positioning accuracy', publishedFacts.accuracy],
					['Devices', publishedFacts.devices],
					['Availability of TRAILS', publishedFacts.trails],
					['Availability of Astra', publishedFacts.astra]
				]
			}
		},
		{
			id: 'enquiry',
			heading: 'What should you write in your enquiry?',
			paragraphs: [
				'A short outline is enough. Please leave out confidential details at this stage.'
			],
			list: {
				items: [
					'The kind of product or service you want to build positioning into',
					'Where it is used, such as a factory, a construction site or a warehouse',
					'What you want to do with the positions',
					'Any item in the table above that matters most to you'
				]
			}
		}
	]
};

export const ja: GuideContent = {
	...shared,
	meta: {
		title: '屋内位置測位を自社製品に組み込む｜メーカー・SIer・販売会社の方へ',
		description:
			'屋内の位置測位を自社の製品やサービスに組み込みたい、メーカー、システムインテグレーター、販売会社の方へ。協業の一般的な始め方と、組み込みの前に確認しておきたい項目をまとめました。'
	},
	title: '屋内の位置測位を自社製品に組み込むには、どうすればよいですか？',
	answer:
		'まず製品の概要をお聞かせいただき、評価を行ったうえで、契約についてご相談する流れが一般的です。提供できる内容や形式、条件は個別にご相談しますので、このページのフォームからお問い合わせください。',
	sections: [
		{
			id: 'who',
			heading: 'どのような企業に向けたページですか？',
			paragraphs: [
				'自社の現場で使うのではなく、販売する製品やサービスに屋内の位置測位を組み込みたい企業の方に向けたページです。'
			],
			list: {
				items: [
					'自社の機器で、屋内の位置情報を扱えるようにしたいメーカー',
					'納入するシステムに、位置情報を加えたいシステムインテグレーター',
					'取り扱う商品やサービスに、屋内の位置測位を加えたい販売会社'
				]
			}
		},
		{
			id: 'start',
			heading: '協業は、どのように始まりますか？',
			paragraphs: [
				'一般的には、次の3つの段階で進みます。お問い合わせいただいた時点で、次の段階に進むことが決まるわけではありません。条件も、あらかじめ決まっているものではありません。'
			],
			list: {
				ordered: true,
				items: [
					'ご相談：製品の概要、使用される場所、位置情報の用途をお聞かせいただきます。',
					'評価：確認する項目と条件を決め、結果を一緒に確かめます。',
					'契約：双方が継続を希望する場合に、範囲、提供の形式、条件を協議します。'
				]
			}
		},
		{
			id: 'needs',
			heading: '組み込みにあたって、一般的に何が必要ですか？',
			paragraphs: [
				'位置測位を製品に組み込む前に、確認しておくことの多い項目です。最初のご相談の準備としてご活用ください。すべての答えがそろっていなくても、お問い合わせいただけます。',
				'「お問い合わせください」は、他社の製品に組み込む場合の回答を、当社がまだ公開していない項目です。現場で使う場合の情報を公開している項目も含まれます。提供をお約束するものではありません。'
			],
			table: {
				caption: '組み込みの前に確認しておきたい項目',
				headers: ['項目', '検討しておきたいこと', '提供状況'],
				rows: itemRows('ja')
			}
		},
		{
			id: 'published',
			heading: '技術について、すでに公開している情報はありますか？',
			paragraphs: [
				'次の内容は、「TRAILS」と「Astra」を現場で使う場合のものです。製品に組み込んだ場合にも当てはまるかどうかは、機器の構成や使い方によって異なるため、個別にご確認ください。'
			],
			table: {
				caption: 'TRAILSとAstraについて公開している内容',
				headers: ['項目', '内容'],
				rows: [
					['使用できる場所', publishedFacts.where],
					['建物側の設備', publishedFacts.infrastructure],
					['位置測位の精度', publishedFacts.accuracy],
					['使用する機器', publishedFacts.devices],
					['提供状況（TRAILS）', publishedFacts.trails],
					['提供状況（Astra）', publishedFacts.astra]
				]
			}
		},
		{
			id: 'enquiry',
			heading: 'お問い合わせの際に、何を伝えればよいですか？',
			paragraphs: ['簡単な概要だけで構いません。この段階では、機密情報は記入しないでください。'],
			list: {
				items: [
					'位置測位を組み込みたい製品やサービスの種類',
					'使用される場所（工場、工事現場、倉庫など）',
					'位置情報を使って実現したいこと',
					'上の表の中で、特に重視する項目'
				]
			}
		}
	]
};
