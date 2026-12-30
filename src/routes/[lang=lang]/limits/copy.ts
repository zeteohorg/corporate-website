import type { GuideContent } from '../../../lib/components/guide/types';

/**
 * Every limit follows from facts.json, the home and industry pages, the beacon guide or the
 * comparison article in the blog (2024-02-12). Leave out what none of them supports.
 */
const reviewedOn = '2026-12-31';

export const en: GuideContent = {
	pageId: 'limits',
	meta: {
		title: 'Limits of TRAILS and Astra: what they do not do',
		description:
			'What TRAILS and Astra do not do: accuracy, devices, floor plans, what is recorded and product stage, and when another positioning technology fits better.'
	},
	title: 'What can TRAILS and Astra not do?',
	answer:
		'They do not measure positions to the centimeter, and they do not locate a person or object without a device. Setup needs a floor plan, TRAILS records only positions and routes, and the wearable camera Astra is still in development.',
	sections: [
		{
			id: 'overview',
			heading: 'What are the limits, and what fits better?',
			paragraphs: [
				'The technologies named here are described in the comparison of indoor positioning technologies on our blog.'
			],
			table: {
				caption: 'Limits at a glance',
				headers: ['Limit', 'What applies today', 'What fits better'],
				rows: [
					[
						'Accuracy',
						{ facts: ['positioning-accuracy'] },
						'UWB, when you need sub-meter accuracy and it matters more than cost.'
					],
					[
						'Devices',
						{ facts: ['supported-devices'] },
						'Beacon systems, when a small transmitter can be worn or attached but a smartphone cannot be carried.'
					],
					[
						'Floor plan',
						{ facts: ['floor-plans-needed'] },
						'Not a reason to choose beacons: planning them starts from a floor plan too.'
					],
					[
						'What is recorded',
						'TRAILS records where workers went, and in what order.',
						'A camera, when you need to see the work itself.'
					],
					[
						'Stage of Astra',
						{ facts: ['astra-availability', 'astra-images'] },
						'We name no alternative: our comparison does not cover cameras.'
					]
				]
			}
		},
		{
			id: 'accuracy',
			heading: 'Which tasks need better accuracy than this?',
			paragraphs: [
				'Positions are accurate to a few meters, not centimeters. Do not use them to guide a tool or a machine to a part, or to measure the gap between a person and a vehicle. Route records can help you find places where workers tend to come close to vehicle lanes, but they do not give the exact distance.',
				'If you need sub-meter accuracy, look at UWB. It needs beacons, costs more than BLE or WiFi, and is affected by metal structures. No technology in our comparison is listed as accurate to a few centimeters, so a task at that level needs a method the comparison does not cover.'
			]
		},
		{
			id: 'devices',
			heading: 'What happens if someone does not carry a device?',
			paragraphs: [
				'They do not appear in the record. The position comes from the smartphone or from Astra, so the record shows where the device was: a smartphone left on a desk stays on the desk. If smartphones cannot be carried on your site, TRAILS cannot be used there with smartphones.',
				'Some beacon systems work the other way round: people or objects carry a small transmitter, and receivers fixed to the building pick up the signal. They require equipment to be installed and maintained. If you only need to know that someone reached a certain point, and not in real time, touching an NFC tag can be enough.'
			]
		},
		{
			id: 'floor-plan',
			heading: 'Can we start without a floor plan?',
			paragraphs: [
				'No. Preparing the floor plan of your site is the first step, before we do the setup. If you do not have one, you need to obtain it first.',
				'Choosing beacons does not remove this step. Their placement is planned on a floor plan as well, and then checked on site.'
			]
		},
		{
			id: 'records',
			heading: 'What is recorded, and what is not?',
			paragraphs: [
				'A route shows where someone went. It does not explain why their work stopped at a certain spot. Changing to another positioning technology does not solve this, because a position is still only a position. Seeing the work takes video.'
			],
			table: {
				caption: 'What each product records',
				headers: ['Product', 'Recorded', 'Not recorded'],
				rows: [
					[
						'TRAILS',
						'Where workers went, and in what order',
						'Video of the work, what workers did at each place, and why they stopped'
					],
					[
						'Astra (in development)',
						'What workers handled, and how, as video synced to location',
						'Anything outside the view of the chest-mounted camera'
					]
				]
			}
		},
		{
			id: 'astra-stage',
			heading: 'Can we roll out Astra across our sites now?',
			paragraphs: [
				'No. Astra is in development and is open for PoC (trial) projects only. The images on this site show a design-stage prototype, and the actual product specifications may differ.',
				'The uses of Astra on our industry pages, including 3D hand pose estimation, are possible uses, not finished functions. Do not base a rollout plan on them. TRAILS is available now, but it does not record video.'
			]
		},
		{
			id: 'data-handling',
			heading: 'What does this site not tell you about data handling?',
			paragraphs: [
				'This site does not state the following points for data captured at your site. If your security review depends on them, ask us before you plan a trial.'
			],
			list: {
				items: [
					'Where the data is stored',
					'How long it is kept, and how it is deleted',
					'How access rights are managed'
				]
			}
		}
	],
	reviewedOn,
	related: ['blog', 'factory', 'construction', 'logistics']
};

export const ja: GuideContent = {
	pageId: 'limits',
	meta: {
		title: 'TRAILS・Astraにできないこと｜屋内位置測位の制約',
		description:
			'屋内位置測位「TRAILS」と装着型カメラ「Astra」にできないことをまとめました。精度、デバイス、図面、記録の範囲、開発段階の制約と、ほかの位置測位技術が適している場合を説明します。'
	},
	title: 'TRAILSとAstraにできないことは、何ですか？',
	answer:
		'センチメートル単位の位置測位と、デバイスを持たない人や物の位置測位はできません。導入には現場の図面が必要で、TRAILSが記録するのは位置と動線のみであり、装着型カメラ「Astra」はまだ開発中です。',
	sections: [
		{
			id: 'overview',
			heading: 'どのような制約があり、代わりに何が適していますか？',
			paragraphs: [
				'ここで挙げる技術については、当社ブログの屋内位置測位技術の比較記事で説明しています。'
			],
			table: {
				caption: '制約の一覧',
				headers: ['制約', '現在の条件', 'より適した方法'],
				rows: [
					[
						'精度',
						{ facts: ['positioning-accuracy'] },
						'メートル未満の精度が必要で、コストより精度を優先する場合は、UWBが適しています。'
					],
					[
						'デバイス',
						{ facts: ['supported-devices'] },
						'スマホは携帯できなくても、小型の発信機なら身に付けられる、または物に取り付けられる場合は、ビーコンを使う方法が適しています。'
					],
					[
						'図面',
						{ facts: ['floor-plans-needed'] },
						'ビーコンを選ぶ理由にはなりません。ビーコンの配置も図面をもとに検討します。'
					],
					[
						'記録の範囲',
						'TRAILSが記録するのは、どこを、どの順で回ったかです。',
						'作業そのものを確認したい場合は、カメラが必要です。'
					],
					[
						'Astraの開発段階',
						{ facts: ['astra-availability', 'astra-images'] },
						'比較記事ではカメラを扱っていないため、代わりの製品は挙げていません。'
					]
				]
			}
		},
		{
			id: 'accuracy',
			heading: 'この精度では足りないのは、どのような作業ですか？',
			paragraphs: [
				'位置の精度は数メートルの水準で、センチメートル単位ではありません。工具や機械を部品の位置に合わせる作業や、人と車両の間隔の計測には使えません。動線の記録は、重機の通路に近づきやすい場所を洗い出す手がかりになりますが、正確な距離は分かりません。',
				'メートル未満の精度が必要な場合は、UWBを検討してください。ただし、UWBはビーコンの設置が必要で、BLEやWiFiより高価であり、金属製の構造物の影響も受けます。比較記事には、数センチメートルの精度を目安とする技術はありません。その水準が必要な作業には、記事で扱っていない方法が必要です。'
			]
		},
		{
			id: 'devices',
			heading: 'デバイスを持っていない人は、どうなりますか？',
			paragraphs: [
				'記録に残りません。位置はスマホまたはAstraで測るため、記録されるのはデバイスのあった場所です。スマホを机に置いたまま離れると、記録上の位置も机のままになります。スマホを携帯できない現場では、スマホによるTRAILSの利用はできません。',
				'ビーコンを使う方法には、人や物に小型の発信機を付け、建物に固定した受信機で信号を受け取る方式もあります。この場合は、機器の設置と保守が必要です。特定の場所に来たことだけが分かればよく、リアルタイム性が不要なら、NFCタグに触れる方法で足りることもあります。'
			]
		},
		{
			id: 'floor-plan',
			heading: '図面がなくても始められますか？',
			paragraphs: [
				'始められません。現場のレイアウト図面の準備が最初のステップで、当社での設定作業はその後になります。図面がない場合は、先にご用意いただく必要があります。',
				'ビーコンを選んでも、この準備はなくなりません。ビーコンの配置も図面で検討し、そのうえで現地で確認します。'
			]
		},
		{
			id: 'records',
			heading: '何が記録され、何が記録されませんか？',
			paragraphs: [
				'動線から分かるのは、どこを通ったかです。なぜそこで手が止まっていたのかまでは分かりません。ほかの位置測位技術に替えても、得られるのは位置情報なので、この点は変わりません。作業の様子を確認するには、映像が必要です。'
			],
			table: {
				caption: '製品ごとの記録の範囲',
				headers: ['製品', '記録するもの', '記録しないもの'],
				rows: [
					[
						'TRAILS',
						'どこを、どの順で回ったか',
						'作業の映像、それぞれの場所で何をしたか、なぜ立ち止まったか'
					],
					[
						'Astra（開発中）',
						'何を、どう扱ったか（位置と同期した映像）',
						'胸元に装着したカメラに映らないもの'
					]
				]
			}
		},
		{
			id: 'astra-stage',
			heading: 'Astraを、今すぐ全拠点に導入できますか？',
			paragraphs: [
				'できません。Astraは開発中で、受け付けているのはPoC（試験導入）のみです。当サイトに掲載している画像は設計段階のもので、実際の製品仕様とは異なる場合があります。',
				'業種別のページで紹介しているAstraの使い方は、3Dハンドポーズ推定を含めて活用イメージであり、完成した機能ではありません。これを前提に本導入の計画を立てないでください。TRAILSは提供中ですが、映像は記録しません。'
			]
		},
		{
			id: 'data-handling',
			heading: 'データの取り扱いについて、当サイトに記載がないことは何ですか？',
			paragraphs: [
				'現場で取得するデータについて、次の点は当サイトに記載していません。セキュリティ審査で必要な場合は、試験導入を計画する前にお問い合わせください。'
			],
			list: {
				items: ['データの保存場所', '保存期間と削除の方法', 'アクセス権限の管理方法']
			}
		}
	],
	reviewedOn,
	related: ['blog', 'beacon-upkeep', 'approval-pack', 'factory', 'construction', 'logistics']
};
