import type { GuideContent } from '../../../../lib/components/guide/types';
import { TOP_LINKS } from '../../../../lib/config/top';
import { ja as top } from '../../../../lib/i18n/translations/top';

const { recorded, notRecorded } = top.problem;

/**
 * Japanese only: the page has no English version (see pages.json).
 *
 * Statements about tunnels and underground sites stay general. Statements about the product are
 * ids of facts.json, are read from the home page, or repeat the construction page, the limits
 * page, the guides and the news post of 2026-06-09. The page makes no safety claim.
 */
export const ja: GuideContent = {
	pageId: 'tunnels',
	meta: {
		title: 'トンネル・地下現場の位置測位｜作業班と車両の動線を記録',
		description:
			'トンネル工事、地下工事、地下施設での位置測位の活用アイデアをまとめました。GPSが届かない坑内での作業班や車両の位置の確認、測位設備の設置が難しい理由、記録の範囲、試験導入の進め方を説明します。'
	},
	title: 'トンネルや地下の現場で、作業班や車両の位置はどのように把握できますか？',
	answer:
		'GPSが届かない坑内や地下でも、作業員が携帯するスマホで位置と動線を記録し、作業や運行の段取りを見直す材料にできます。当社の「TRAILS」は設備の設置が不要なため、作業場所が移るたびに測位用の機器を増設する必要はありません。',
	sections: [
		{
			id: 'crews',
			heading: '坑内のどこで、どの作業が進んでいるか？',
			paragraphs: [
				'トンネル工事では、前方での掘削と後方でのコンクリート打設など、複数の作業が離れた場所で同時に進みます。坑内にはGPSが届かないため、各班の現在の場所は、無線や電話で確認するのが一般的です。',
				'位置の記録があれば、どの班がどの区間で作業していたかを後から確認できます。作業の順番や資機材の置き場所、班どうしの引き継ぎを見直す材料にすることが考えられます。'
			]
		},
		{
			id: 'vehicles',
			heading: '車両は、どこで待っているか？',
			paragraphs: [
				'坑内の通路は幅が限られ、ダンプトラックやミキサー車などは、すれ違いや前の工程の完了を待つことがあります。待ちが重なると全体の段取りに影響しますが、どこでどれだけ待っているかは見えにくいものです。',
				'車両に乗る作業員の位置の記録から、待ちが生じている場所を確認し、運行の段取りを見直すきっかけにできます。なお、位置の精度は数メートルの水準のため、人と車両の間隔の計測には使えません。'
			]
		},
		{
			id: 'rounds',
			heading: '地下施設の点検で、予定した区画をすべて回れているか？',
			paragraphs: [
				'地下の通路や機械室などの点検では、離れた区画を順に回ります。似た景色が続く場所では、どこまで回ったかを後から正確に思い出すのが難しいこともあります。',
				'動線の記録があれば、予定した経路と実際の経路を見比べ、回れなかった区画がないかを確かめる手がかりにできます。点検の順番や、資機材を取りに戻る移動の見直しにも活かせます。'
			]
		},
		{
			id: 'equipment',
			heading: '作業場所が日々移る現場で、測位設備の設置が難しいのはなぜですか？',
			paragraphs: [
				'位置を測る方法には、ビーコンなどの機器を現場に取り付けるものがあります。掘削が進む現場では測りたい範囲も日々変わるため、一度設置すれば終わりというわけにはいきません。',
				'TRAILSは現場に機器を取り付けないため、こうした増設や移設の作業は発生しません。一方で、現場の図面とデバイスの準備は必要です。掘削の進行などで図面が現状と大きく異なる場合は、早めにご相談ください。'
			],
			table: {
				caption: '坑内や地下に機器を設置する場合の主な検討事項',
				headers: ['項目', '一般に必要になること'],
				rows: [
					['掘削の進行', '切羽（掘削の最前面）が進むのに合わせて、機器を追加し、配置を見直す'],
					['電源', '電源のない区間への配線、または電池の交換を計画する'],
					['坑内の環境', '粉じん、湿気、漏水などの影響を考えて、機器と取り付け場所を選ぶ'],
					['ほかの作業との調整', '掘削や車両の通行の妨げにならない時間帯に、取り付けや点検を行う'],
					['工程の切り替わり', '覆工などの工程に合わせて、機器を移設または撤去する']
				]
			}
		},
		{
			id: 'records',
			heading: '何が記録され、何が記録されないのですか？',
			paragraphs: [
				'TRAILSが記録するのは、「どこを、どの順で回ったか」です。その場所で行った作業の内容や、立ち止まった理由は分かりません。作業日報や点検表は、これまでどおり必要です。',
				'手元の作業まで残したい場合は、装着型カメラ「Astra」を組み合わせ、作業映像を位置情報と同期して記録する方法があります。AstraはPoC（試験導入）の受付中です。'
			],
			table: {
				caption: '残したい内容と、記録の方法',
				headers: ['残したい内容', '記録の方法'],
				rows: [
					[notRecorded.items[0], 'TRAILSで、位置と動線を記録します。'],
					[notRecorded.items[2], 'TRAILSだけでは記録されません。Astraの作業映像で記録します。'],
					[recorded.items[0], 'TRAILSでは記録されません。点検表などに記録します。'],
					[
						'デバイスを携帯していない人や、載せていない車両の位置',
						'記録されません。位置は、デバイスのある場所で測ります。'
					],
					['位置測位の精度', { facts: ['positioning-accuracy'] }],
					['Astraの提供状況', { facts: ['astra-availability', 'astra-development-stage'] }]
				]
			}
		},
		{
			id: 'evidence',
			heading: '固定設備に頼らない位置測位は、どのような環境で検証されていますか？',
			paragraphs: [
				'当社は鉄道事業者との連携により、走行中の新幹線車内で位置データを取得する実証実験（PoC）を実施しました。振動や激しい加減速を伴う環境で、固定設備に頼らずに位置データの取得に挑戦したものです。',
				'これは新幹線の車内での結果であり、トンネル工事や地下施設での精度を示すものではありません。実際の現場での結果は、試験導入で確かめる必要があります。詳しくは、このページの「関連ページ」にあるニュースをご覧ください。'
			],
			table: {
				caption: '発表した検証結果',
				headers: ['項目', '内容'],
				rows: [
					['結果', { facts: ['moving-train-accuracy'] }],
					['発表時期', { facts: ['moving-train-announcement-date'] }]
				]
			}
		},
		{
			id: 'trial',
			heading: '試験導入は、どのように進みますか？',
			paragraphs: [
				'小規模な試験導入から承ります。たとえば、対象を一つの区間や一つの点検経路に絞ると、作業日報などの記録と見比べやすくなります。AstraのPoCは次の流れで進めます。TRAILSのPoCも、下のフォームからご依頼いただけます。'
			],
			list: { ordered: true, items: top.poc.flow },
			table: {
				caption: '試験導入の前に確認しておきたいこと',
				headers: ['項目', '内容'],
				rows: [
					['確かめたいこと', '作業区間の確認、車両の待ち、点検経路の見直しなど、目的を一つ決める'],
					['対象の範囲', '対象とする区間や階、工程と、参加する作業班を決める'],
					[
						'持ち込みの規則',
						'坑内や施設内でスマホを携帯できるかを確認する。携帯できない場合は、事前に相談する'
					],
					['通信環境', '坑内や地下で通信が届く範囲を確認し、相談の際に伝える'],
					['作業員への説明', '記録の目的、記録する時間帯、データを見る担当者を決め、事前に伝える'],
					['ご用意いただくもの', { facts: ['floor-plans-needed', 'supported-devices'] }],
					['設定作業', { facts: ['setup-by-zeteoh'] }],
					['設置工事', { facts: ['no-installation-work'] }],
					['データの扱い', { facts: ['data-ownership'] }]
				]
			}
		}
	],
	reviewedOn: '2026-12-31',
	related: ['construction', 'positioning-without-gps', 'what-to-prepare', 'limits'],
	posts: [
		{
			id: 'moving-train-news',
			label: 'ニュース：新幹線車内の位置データ取得に関するPoC結果',
			href: `/ja/news/${TOP_LINKS.evidenceNewsSlug}/`
		}
	]
};
