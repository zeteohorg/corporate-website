import { ja as company } from '../../../lib/i18n/translations/company';
import { ja as howItWorks } from '../../../lib/i18n/translations/how-it-works';
import { ja as privacy } from '../../../lib/i18n/translations/privacy-policy';
import { ja as top } from '../../../lib/i18n/translations/top';

/**
 * Japanese only: the page has no English version (see pages.json).
 *
 * Figures and product statements are ids of facts.json; steps and privacy statements are
 * read from the page that publishes them, so they cannot drift apart.
 */
export type Cell = { text: string } | { facts: string[] };
type Row = { label: string; cell: Cell };

/** For what the site does not state: said openly instead of answered with a guess. */
const ON_REQUEST = 'ご依頼に応じて、セキュリティチェックリストとあわせて回答します。';

const text = (label: string, value: string): Row => ({ label, cell: { text: value } });
const facts = (label: string, ...ids: string[]): Row => ({ label, cell: { facts: ids } });

export const ja = {
	meta: {
		title: '屋内位置測位の導入検討資料｜稟議・社内説明用',
		description:
			'屋内位置測位の導入検討や稟議に必要な情報をまとめました。できること、仕様、導入の流れ、データの取り扱い、費用の考え方を掲載しています。印刷してそのままご利用いただけます。'
	},
	title: '屋内位置測位「TRAILS」「Astra」導入検討資料',
	lead: '稟議書の添付資料や社内でのご説明に使えるよう、導入の検討に必要な情報をまとめました。',
	download: 'PDFをダウンロード',
	print: '印刷する',
	headers: { item: '項目', content: '内容' },
	overview: {
		title: '何ができるか',
		question: 'この製品で、何ができるようになりますか？',
		answer:
			'GPSの届かない屋内で、作業員の位置と動線をデータとして記録できます。「TRAILS」はスマホのみで位置を測り、設備の設置は不要です。装着型カメラ「Astra」は、手元の作業映像を位置情報と同期して記録します。',
		listTitle: '記録したデータの活用例',
		benefits: [
			{ label: '技能伝承', fact: 'benefit-skills-transfer' },
			{ label: '手順書との差分', fact: 'benefit-procedure-gaps' },
			{ label: '安全管理', fact: 'benefit-safety' }
		]
	},
	specs: {
		title: '仕様',
		question: '精度や必要な機器など、製品の仕様を教えてください。',
		answer:
			'主な仕様は次の表のとおりです。TRAILSは提供中、AstraはPoC（試験導入）の受付中で、提供状況が異なります。',
		rows: [
			facts('提供状況（TRAILS）', 'trails-availability'),
			facts('提供状況（Astra）', 'astra-availability', 'astra-development-stage'),
			facts('位置測位の精度', 'positioning-accuracy'),
			facts('使用する機器', 'supported-devices'),
			facts('Astraの装着方法と映像', 'astra-chest-mounted', 'astra-synced-video'),
			facts('設備の設置', 'no-infrastructure'),
			facts('お客様にご用意いただくもの', 'floor-plans-needed'),
			facts('検証実績', 'moving-train-accuracy', 'moving-train-announcement-date'),
			facts('学術ベンチマーク', 'benchmark-trajectory-error'),
			facts('知的財産', 'patent-granted')
		]
	},
	steps: {
		title: '導入の流れ',
		question: '導入までに、何をする必要がありますか？',
		answer:
			'お客様には、現場の図面とデバイスをご準備いただきます。設定作業は弊社が行い、設置工事は不要です。',
		setup: howItWorks.steps.map(({ title, description }) => text(title, description)),
		trialTitle: 'Astra PoC（試験導入）の流れ',
		trial: top.poc.flow
	},
	data: {
		title: 'データの取り扱い',
		question: '現場で取得したデータや個人情報は、どのように扱われますか？',
		answer:
			'現場で取得したデータは、お客様の資産です。プライバシーポリシーは当社ウェブサイトで収集する情報を対象としており、現場で取得するデータの保存場所や保存期間などは、ご依頼に応じて個別に回答します。',
		siteTitle: '現場で取得するデータ',
		site: [
			text('TRAILSが記録するもの', '作業員の位置と動線'),
			text('Astraが記録するもの', '手元の作業映像（位置情報と同期）'),
			facts('データの帰属', 'data-ownership'),
			// Wording of the news post of 2026-02-17
			text(
				'データの抽出',
				'役割、エリア、時間帯ごとにデータを抽出し、現場の停滞箇所を客観的に特定します。'
			),
			text('保存場所', ON_REQUEST),
			text('保存期間・削除', ON_REQUEST),
			text('アクセス権限の管理', ON_REQUEST)
		],
		webTitle: '当社ウェブサイトで収集する個人情報（お問い合わせを含む）',
		web: [
			text('利用目的', privacy.usage.purposes.join('、')),
			text('第三者への提供', privacy.sharing.description),
			text('アクセス・訂正・削除', privacy.rights.description.split('。')[0] + '。')
		],
		policy: 'プライバシーポリシーを見る'
	},
	cost: {
		title: '費用の考え方',
		question: '費用は、何によって決まりますか？',
		answer:
			'費用は、対象の人数やデバイスの台数、エリア、期間、分析の範囲によって変わります。次の項目をお知らせいただければ、現場の条件に合わせてお見積りします。',
		headers: { item: '費用に関わる項目', content: 'お見積りの際に伺うこと' },
		rows: [
			text('人数・デバイスの台数', '位置を測る対象の人数と、使用するデバイスの台数'),
			text('エリア', '対象とする建物、階、区画の広さ'),
			text('期間', '試験導入または本導入で利用する期間'),
			text('分析の範囲', '位置と動線の記録のみか、データの分析や作業映像まで含めるか')
		]
	},
	contact: {
		title: '見積・お問い合わせ',
		question: '見積や追加の資料は、どこに依頼すればよいですか？',
		answer:
			'お見積りやセキュリティチェックリストのご依頼は、当社ウェブサイトのお問い合わせフォームまたはメールで承ります。',
		rows: [
			text(company.info.companyName.label, company.info.companyName.value),
			facts('所在地', 'address'),
			facts('設立', 'founded'),
			facts('資本金', 'capital'),
			facts('事業内容', 'business-description'),
			text('メール', privacy.contact.email)
		]
	}
};
