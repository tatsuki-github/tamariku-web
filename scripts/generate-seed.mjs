import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const manifest = JSON.parse(
	await readFile(path.resolve("scripts/media-manifest.json"), "utf8"),
);

const drive = (id) => `https://drive.google.com/file/d/${id}/view?usp=drive_link`;

const seed = {
	$schema: "https://emdashcms.com/seed.schema.json",
	version: "1",
	meta: {
		name: "玉名市陸上競技協会",
		description: "熊本県玉名市陸上競技協会 公式情報ポータル",
		author: "玉名市陸上競技協会",
	},
	settings: {
		title: "玉名市陸上競技協会",
		tagline: "陸上競技を ここ 玉名市から 盛り上げたい！！ 選手として頑張る皆様を 全力でサポート致します。",
	},
	collections: [
		{
			slug: "news",
			label: "新着情報",
			labelSingular: "新着情報",
			urlPattern: "/events",
			supports: ["drafts", "revisions", "preview", "search"],
			fields: [
				{ slug: "title", label: "タイトル", type: "string", required: true, searchable: true },
				{ slug: "published_date", label: "掲載日（YYYY.MM.DD）", type: "string", required: true },
				{ slug: "category_label", label: "種別", type: "string" },
				{ slug: "link_url", label: "リンク先URL", type: "string" },
			],
		},
		{
			slug: "events",
			label: "大会申し込み＆お知らせ",
			labelSingular: "大会案内",
			urlPattern: "/events",
			supports: ["drafts", "revisions", "preview", "search", "seo"],
			fields: [
				{ slug: "title", label: "大会・選考会名", type: "string", required: true, searchable: true },
				{ slug: "event_date", label: "期日", type: "string", required: true },
				{ slug: "venue", label: "会場", type: "string", required: true },
				{ slug: "details", label: "詳細・競技時間", type: "text", searchable: true },
				{ slug: "entry_form_url", label: "申し込みフォームURL", type: "url" },
				{ slug: "guideline_pdf_url", label: "要項・基準PDF URL", type: "url" },
				{ slug: "content", label: "補足本文", type: "portableText", searchable: true },
			],
		},
		{
			slug: "results",
			label: "大会結果",
			labelSingular: "大会結果",
			urlPattern: "/results/{slug}",
			supports: ["drafts", "revisions", "preview", "search", "seo"],
			fields: [
				{ slug: "title", label: "大会名", type: "string", required: true, searchable: true },
				{ slug: "year", label: "開催年", type: "integer", required: true },
				{ slug: "event_date", label: "開催日", type: "string" },
				{ slug: "summary", label: "概要", type: "text" },
				{ slug: "awards", label: "受賞情報", type: "text" },
				{ slug: "pdf_url", label: "結果PDF URL（単一PDF直リンク時）", type: "url" },
				{ slug: "pdf_groups", label: "種目別結果PDF一覧", type: "json" },
				{ slug: "is_unavailable", label: "元サイト未掲載（404）", type: "boolean" },
				{ slug: "content", label: "結果詳細・補足", type: "portableText", searchable: true },
			],
		},
		{
			slug: "galleries",
			label: "ギャラリー",
			labelSingular: "ギャラリー",
			urlPattern: "/gallery/{slug}",
			supports: ["drafts", "revisions", "preview", "search", "seo"],
			fields: [
				{ slug: "title", label: "大会・イベント名", type: "string", required: true, searchable: true },
				{ slug: "year", label: "開催年", type: "integer", required: true },
				{ slug: "event_date", label: "開催日", type: "string" },
				{ slug: "cover_image", label: "カバー画像", type: "image" },
				{ slug: "cover_src", label: "移行カバー画像パス", type: "string" },
				{ slug: "photo_count_label", label: "写真枚数", type: "string" },
				{ slug: "notes", label: "説明", type: "text" },
				{ slug: "sections", label: "セクション別写真一覧", type: "json" },
				{ slug: "content", label: "追加写真（PortableText）", type: "portableText" },
			],
		},
		{
			slug: "practices",
			label: "練習会",
			labelSingular: "練習会",
			urlPattern: "/practice",
			supports: ["drafts", "revisions", "preview", "search"],
			fields: [
				{ slug: "title", label: "練習会名", type: "string", required: true, searchable: true },
				{ slug: "schedule_text", label: "日時", type: "string", required: true },
				{ slug: "venue", label: "集合場所・会場", type: "string", required: true },
				{ slug: "fee_text", label: "参加費", type: "string" },
				{ slug: "deadline", label: "申込締切", type: "string" },
				{ slug: "description", label: "紹介文", type: "text" },
				{ slug: "individual_form_url", label: "個人申込フォームURL", type: "url" },
				{ slug: "group_sheet_url", label: "団体申込シートURL", type: "url" },
				{ slug: "content", label: "案内詳細", type: "portableText", searchable: true },
			],
		},
		{
			slug: "schedules",
			label: "スケジュール",
			labelSingular: "スケジュール",
			urlPattern: "/schedule",
			supports: ["drafts", "revisions", "preview"],
			fields: [
				{ slug: "fiscal_year", label: "年度", type: "integer", required: true },
				{ slug: "date_label", label: "月日・日程", type: "string", required: true },
				{ slug: "title", label: "大会・行事名", type: "string", required: true },
				{ slug: "venue", label: "会場", type: "string" },
				{ slug: "note", label: "備考", type: "string" },
				{ slug: "sort_order", label: "表示順", type: "integer", required: true },
			],
		},
		{
			slug: "pages",
			label: "固定ページ",
			labelSingular: "固定ページ",
			urlPattern: "/{slug}",
			supports: ["drafts", "revisions", "preview", "search", "seo"],
			fields: [
				{ slug: "title", label: "タイトル", type: "string", required: true, searchable: true },
				{ slug: "content", label: "本文", type: "portableText", searchable: true },
			],
		},
	],
	menus: [
		{
			name: "primary",
			label: "メインナビゲーション",
			items: [
				{ type: "custom", label: "ホーム", url: "/" },
				{ type: "custom", label: "大会申し込み＆お知らせ", url: "/events" },
				{ type: "custom", label: "大会結果", url: "/results" },
				{ type: "custom", label: "ギャラリー", url: "/gallery" },
				{ type: "custom", label: "練習会", url: "/practice" },
				{ type: "custom", label: "スケジュール", url: "/schedule" },
				{ type: "custom", label: "お問い合わせ", url: "/contact" },
			],
		},
	],
	content: {
		news: [
			{
				id: "news-2026-10-29",
				slug: "tamana-marathon-49-entry",
				status: "published",
				data: {
					title: "『第49回玉名市民マラソン大会』申し込み開始。",
					published_date: "2026.10.29.",
					category_label: "大会案内",
					link_url: "/events",
				},
			},
			{
				id: "news-2026-10-15",
				slug: "kumanichi-ekiden-selection",
				status: "published",
				data: {
					title: "『郡市対抗熊日駅伝』選手(男女)選考要項掲載。",
					published_date: "2026.10.15.",
					category_label: "選考会",
					link_url: "/events",
				},
			},
			{
				id: "news-2026-03-18",
				slug: "kanakuri-ekiden-54-result",
				status: "published",
				data: {
					title: "『第54回金栗駅伝大会』大会結果掲載。",
					published_date: "2026.03.18.",
					category_label: "大会結果",
					link_url: "/results/kanakuri-ekiden-2026",
				},
			},
			{
				id: "news-2025-12-01",
				slug: "tamana-marathon-48-result",
				status: "published",
				data: {
					title: "『第48回玉名市民マラソン大会』大会結果掲載。",
					published_date: "2025.12.01.",
					category_label: "大会結果",
					link_url: "/results",
				},
			},
			{
				id: "news-2025-08-20",
				slug: "kenmin-taiikusai-practice",
				status: "published",
				data: {
					title: "県民体育祭強化練習会日程掲載",
					published_date: "2025.08.20.",
					category_label: "練習会",
					link_url: "/practice",
				},
			},
			{
				id: "news-2025-08-07",
				slug: "tamana-champ-47-gallery",
				status: "published",
				data: {
					title: "『第４７回玉名陸上競技選手権大会』写真掲載。",
					published_date: "2025.08.07.",
					category_label: "ギャラリー",
					link_url: "/gallery/tamana-championship-2025-photos",
				},
			},
			{
				id: "news-2025-08-05",
				slug: "tamana-champ-47-result",
				status: "published",
				data: {
					title: "『第４７回玉名陸上競技選手権大会』大会結果を掲載。",
					published_date: "2025.08.05.",
					category_label: "大会結果",
					link_url: "/results/tamana-championship-2025",
				},
			},
			{
				id: "news-2025-03-11",
				slug: "kanakuri-ekiden-53-gallery",
				status: "published",
				data: {
					title: "『第５３回金栗駅伝大会』写真を掲載致しました。",
					published_date: "2025.03.11.",
					category_label: "ギャラリー",
					link_url: "/gallery/kanakuri-ekiden-2025-photos",
				},
			},
			{
				id: "news-2025-03-10",
				slug: "kanakuri-ekiden-53-result",
				status: "published",
				data: {
					title: "『第５３回金栗駅伝大会』結果を掲載致しました。",
					published_date: "2025.03.10.",
					category_label: "大会結果",
					link_url: "/results/kanakuri-ekiden-2025",
				},
			},
		],
		events: [
			{
				id: "event-yearend-selection-2026",
				slug: "tamana-yearend-selection-2026",
				status: "published",
				data: {
					title: "＼　玉名市年末選考会　／",
					event_date: "令和8年12月30日（水） 集合 9:00 ／ 終了 12:30（予定）",
					venue: "おおはまふれあいセンター（選考は玉名いだてんマラソンコース）",
					details:
						"本年度も2月14日の郡市対抗熊日駅伝にむけて、玉名市一丸となって挑みたいと思います。先日の玉名市民マラソン大会はご参加ありがとうございました。引き続き、第二次選考を行います。年末の忙しい時期ではありますが、ご参加よろしくお願い致します。\n\n【競技時間】\n・中１男女：10時20分～ 3km\n・中学生男子・女子：10時35分～ 4km\n・高校・一般男子：11時00分～ 7km",
					entry_form_url:
						"https://docs.google.com/forms/d/e/1FAIpQLSc2n0245NcRh1XPdVxsE7DJnscx3kA98M7mV3kZWS7F-31Sig/viewform?usp=header",
				},
			},
			{
				id: "event-kumanichi-criteria-2026",
				slug: "kumanichi-ekiden-selection-criteria",
				status: "published",
				data: {
					title: "【郡市対抗熊日駅伝　玉名市選考基準】",
					event_date: "令和8年度 郡市対抗熊日駅伝大会に向けて",
					venue: "指定大会・玉名市年末選考会",
					details:
						"今年度も熊日駅伝に向けて、玉名市一丸となって挑みたいと思っています。例年通り、指定した大会・選考会から選手を選出する予定です。選考基準の詳細は以下の選考要項をご確認ください。ご参加よろしくお願いいたします。",
					guideline_pdf_url: drive("14ZoLh5wT3pvyzrV-JjLwqKDVizjXTlsg"),
				},
			},
		],
		results: [
			{
				id: "result-marathon-2026",
				slug: "tamana-marathon-2026",
				status: "published",
				data: {
					title: "第49回玉名市民マラソン大会",
					year: 2026,
					event_date: "2026年11月29日（日）",
					summary: "第49回玉名市民マラソン大会の公式結果（PDF）です。",
					pdf_url: drive("1DxfrBTcECZG3v_7QObU9uy7paMmlcjeh"),
				},
			},
			{
				id: "result-kanakuri-2026",
				slug: "kanakuri-ekiden-2026",
				status: "published",
				data: {
					title: "第54回金栗駅伝大会",
					year: 2026,
					event_date: "2026年3月15日（日）",
					summary: "第54回金栗駅伝大会の各部門別結果および総合成績です。",
					pdf_groups: [
						{
							group: "【１部】",
							items: [
								{ label: "小学男子", url: drive("1JsrxgbdUhEX6rfUF2Mvxbl0IJR9oXHXa") },
								{ label: "小学女子", url: drive("1fwfj124R_sM00bGrcwtyZ8JaJYTia7Pp") },
							],
						},
						{
							group: "【２部】",
							items: [{ label: "中学女子", url: drive("1h8DhXmsHGckQSDYLXwhlbi48lfHor5OD") }],
						},
						{
							group: "【３部】",
							items: [{ label: "中学男子", url: drive("1winisE0r0L033AmXY4LT70KVk7UIgV8u") }],
						},
						{
							group: "【４部】",
							items: [
								{ label: "混合中学男女", url: drive("13493gO9iFfg67EYkhcaHGnAJDdHf7r35") },
								{ label: "混合高校・一般男女", url: drive("1qhlXXBDacuzFRVWuSi6XLBML6HBkwSTP") },
							],
						},
						{
							group: "【５部】",
							items: [
								{ label: "高校男子", url: drive("12hqi2lBBhgI7wIEaEwAUJdoO3Ekd1Ajy") },
								{ label: "一般男子", url: drive("1_op3VYhcT5kolNh49bJS9IJkose2FKn_") },
							],
						},
						{
							group: "【総合成績】",
							items: [{ label: "記録（まとめ）", url: drive("1HarNhjFN5xc77KIMVS9ctdroHNy2KIUY") }],
						},
					],
				},
			},
			{
				id: "result-marathon-2025",
				slug: "tamana-marathon-2025",
				status: "published",
				data: {
					title: "第48回玉名市民マラソン大会",
					year: 2025,
					event_date: "2025年11月30日（日）",
					summary: "第48回玉名市民マラソン大会の公式結果（PDF）です。",
					pdf_url: drive("1gMeOyWNPAGuEMjkGtxoSPhWp8SePXzQG"),
				},
			},
			{
				id: "result-champ-2025",
				slug: "tamana-championship-2025",
				status: "published",
				data: {
					title: "第47回玉名陸上競技選手権大会",
					year: 2025,
					event_date: "2025年8月2日（土）",
					summary:
						"2025年8月2日(土) 桃田運動公園にて開催致しました。暑い中、たくさんのご参加ありがとうございました。",
					pdf_groups: [
						{
							group: "【大会結果】",
							items: [{ label: "リザルト（PDF）", url: drive("1H-Pdc9VTKsXHhvAX9TZirzD8MgAgMgtT") }],
						},
					],
				},
			},
			{
				id: "result-kanakuri-2025",
				slug: "kanakuri-ekiden-2025",
				status: "published",
				data: {
					title: "第53回金栗駅伝大会",
					year: 2025,
					event_date: "2025年3月9日（日）",
					summary:
						"2025年3月9日絶好の天気の中、金栗駅伝大会が行われました。今回は43チームの参加がありました。皆様のご協力のおかげで、スムーズに大会を進めることが出来ました。ご参加、応援、また、お手伝い等ありがとうございました。",
					pdf_groups: [
						{
							group: "【１部】",
							items: [
								{ label: "小学男子", url: drive("1xEmK1PbOlU2b_cnSlb4SocTf2Mup0T2i") },
								{ label: "小学女子", url: drive("1hAMWqG0HbQ5hdYBrC7b7v1sTIUtWVj4y") },
							],
						},
						{
							group: "【２～４部】",
							items: [
								{ label: "中学男子", url: drive("1_VSnlxpQGpZQVT2zdAbxrWfq0bmxCIoW") },
								{ label: "中学女子", url: drive("1kqXnh5_S5DpToIBPIfQc13poZQEWGKGM") },
								{ label: "混合（中学男女）", url: drive("1nLtJiv_8qa9pfl0ahtUHjbpyfU3W6c1m") },
								{ label: "混合（高校一般男女）", url: drive("1CB0ypJCRsKjZukSDUmQjbskty6VACjef") },
							],
						},
						{
							group: "【５部】",
							items: [
								{ label: "高校男子", url: drive("1WDyupGGEdFLA6_eoIJheKMaSKZxNtC4W") },
								{ label: "一般男子", url: drive("1WNaOMR8_rlPtvok_P6QDtwGvn4SbtkKb") },
							],
						},
					],
				},
			},
			{
				id: "result-marathon-2024",
				slug: "tamana-marathon-2024",
				status: "published",
				data: {
					title: "第47回玉名市民マラソン大会",
					year: 2024,
					event_date: "2024年11月24日（日）",
					summary: "2024年11月24日（日）玉名市横島町にて『玉名市民マラソン大会』が開催されました。",
					awards: "＼最優秀選手賞／ 米村和真（有明中学校） 5km 16′10″（大会新記録）",
					pdf_groups: [
						{
							group: "【２ｋｍ】",
							items: [
								{ label: "小学男子", url: drive("1KBsG6k5rU9oFl6SP-UpbmJn4EQNd6doc") },
								{ label: "小学女子", url: drive("1Px_XMe4Dl7oJGjPDQsbidrAOz1LWy77y") },
							],
						},
						{
							group: "【３ｋｍ】",
							items: [{ label: "中学女子・高校女子・一般女子", url: drive("12co02uvuCe7CSiZFnHoQyHujaILRXrqb") }],
						},
						{
							group: "【５ｋｍ】",
							items: [{ label: "中学男子・一般男子", url: drive("1NtxkywnN2of0P1riY0LI8FhfHVflxp8p") }],
						},
						{
							group: "【１０ｋｍ】",
							items: [{ label: "高校男子・一般男子", url: drive("1cVAzVHPMEa20D9Z1_y4_9ICh_UBHKBFL") }],
						},
					],
				},
			},
			{
				id: "result-champ-2024",
				slug: "tamana-championship-2024",
				status: "published",
				data: {
					title: "第46回玉名陸上競技選手権大会",
					year: 2024,
					event_date: "2024年8月3日（土）",
					summary: "※移行元サイトにて結果ページが未掲載（404）のため、現在準備中です。",
					is_unavailable: true,
				},
			},
			{
				id: "result-kanakuri-2024",
				slug: "kanakuri-ekiden-2024",
				status: "published",
				data: {
					title: "第52回金栗駅伝大会",
					year: 2024,
					event_date: "2024年3月10日（日）",
					summary: "2024年3月10日（日）好天の中の金栗駅伝大会となりました。",
					awards: "＼最優秀選手賞／ 有田 大将 さん（ARITA UNITED）／ 5部：一般男子 5区（5.3km） 16'25\"",
					pdf_groups: [
						{
							group: "【部門別結果】",
							items: [
								{ label: "小学男子", url: drive("13qtN6bDH-ovwHMSHLzeDwR6RwRQ7Drm-") },
								{ label: "小学女子", url: drive("1vgoIA2XhkAb36I9fkAlGN8itxckP2-uE") },
								{ label: "中学男子", url: drive("1_swPD5fUAVJch8JoAysuhCQJaWFEPgDl") },
								{ label: "中学女子", url: drive("10UFf5SPBF5cjK1HDA-PUjG62OO3stPyI") },
								{ label: "混合（中学男女）", url: drive("1mQlLfhM21A0zfCuv-zSJKrs2W_Cshmpn") },
								{ label: "高校男子", url: drive("1TWjdLN1Yt0oWeEbRrtm4pz2TFPaHCPfU") },
								{ label: "一般男子", url: drive("1Z2ZLOtFYpccPmNh1kbkvGqzwmF65lxfD") },
							],
						},
					],
				},
			},
			{
				id: "result-marathon-2023",
				slug: "tamana-marathon-2023",
				status: "published",
				data: {
					title: "第46回玉名市民マラソン大会",
					year: 2023,
					event_date: "2023年11月26日（日）",
					summary: "2023年11月26日（日）第46回玉名市民マラソン大会を横島町にて開催いたしました。",
					awards: "＼最優秀選手賞／ 池田真大 様（千原台高校）／ 10km記録 30'46\"",
					pdf_groups: [
						{
							group: "２ｋｍ 【小学男子】",
							items: [
								{ label: "３年以下の部", url: drive("1AN5vf5ASOZdjuvin6_IGJKgvtcHKIHu4") },
								{ label: "４年の部", url: drive("1LkaFjxxtCmOvWEa6DSN4uZr_oVUE0nep") },
								{ label: "5年の部", url: drive("1kKQR4TNRqQRNNuUSv-Q0NmyMNE09XseX") },
								{ label: "６年の部", url: drive("1LubLSprmhzPfrq1I_LN0HzYFtAP5c9-y") },
							],
						},
						{
							group: "２ｋｍ 【小学女子】",
							items: [
								{ label: "３年以下の部", url: drive("1-C-CJzSfXUFGqXFQ8xujShmQzQCsKlcE"), broken: true },
								{ label: "4年の部", url: drive("1tvOJOu1Vc-VwH2nfcHJvFGgeNHkJzidc"), broken: true },
								{ label: "5年の部", url: drive("1_v4ujv6e7SvS13dddF3sWD-UoYYW9b4A") },
								{ label: "6年の部", url: drive("17cQXOXLZwSDP1QopUc0WZKIG5gcJM_s8") },
							],
						},
						{
							group: "３ｋｍ",
							items: [{ label: "中学女子の部", url: drive("18LaWVeUSJnwGagQlCLUWqytYtw-R3ISF") }],
						},
						{
							group: "５ｋｍ",
							items: [
								{ label: "中学男子の部", url: drive("1YZYhQDNuZn1X8Zsn8Ron9u8iw6yJjbNb") },
								{ label: "一般男子５０歳以上の部", url: drive("1WjOSvf2gh5spKnblwimuBgoyy84Bzrbz") },
							],
						},
						{
							group: "１０ｋｍ",
							items: [
								{ label: "高校男子の部", url: drive("1lTr9a1IBK8vD0HLFq8z37fk5ucKvOyrI") },
								{ label: "一般男子３９歳以下の部", url: drive("1SSXQkGMlTbz_vPG4gruIevYIzIMnUFCC") },
								{ label: "一般男子40歳代の部", url: drive("1CI0PVxafNSCY4hTTVAlGHj4k7-uGrrln") },
								{ label: "一般男子５０歳以上の部", url: drive("1hCW8GBQf3Se6tWzkWeXTqplPN7yYBxQB") },
							],
						},
					],
				},
			},
			{
				id: "result-champ-2023",
				slug: "tamana-championship-2023",
				status: "published",
				data: {
					title: "第45回玉名陸上競技選手権大会",
					year: 2023,
					event_date: "2023年8月5日（土）",
					summary: "2023年8月5日（土）、桃田運動公園金栗にて、第45回玉名陸上競技選手権大会を開催致しました。",
					awards:
						"＼最優秀選手賞／ 宮田大貴（天水中学校 3年）\n＼優秀選手賞／ 鹿子木歩（玉名高校附属中学校 1年）",
					pdf_groups: [
						{
							group: "【100m予選】",
							items: [
								{ label: "男子（中学１年）", url: drive("1NBGBUg32-V4z83XpME7DNx7fwPvjGHmL") },
								{ label: "男子（中学代表）", url: drive("1F5N_ltbzfCWtqco9AdfHHelWAeYhjEQt") },
								{ label: "女子（中学代表）", url: drive("1BA0IHI_cOoKuzlWQgiLqTsKUtFn6Hfun") },
								{ label: "女子（中学1年）", url: drive("1zvf24ZQVHBVZgZpBZylQMMBhUfkhOsBD") },
							],
						},
						{
							group: "【100m決勝】",
							items: [
								{ label: "男子（小学）", url: drive("16ebuZ6f_I2MtEiUbBxpWq4K4y0l4PcUT") },
								{ label: "女子（小学）", url: drive("1Eb579wBDwnpplHH19ioAQ6kjk0q4BD5_") },
								{ label: "男子（中学1年、中学代表）", url: drive("10dNYjqYiQDKbOO0I1lTGAm1WpwuFI2qH") },
								{ label: "女子（中学1年、中学代表、高校）", url: drive("1kMlQJpZCk2MPKdMzMQzaBkyt9cv4nEdt") },
							],
						},
						{
							group: "【800m決勝】",
							items: [
								{ label: "男子（小学）", url: drive("1mliGv9-KyS5BGzkiA9jGtNTBT5qkA3sw") },
								{ label: "女子（小学）", url: drive("1IgtRq0_dxWNDpC0hETa-5WD8cjA8PhpN") },
								{ label: "女子（中学１年、中学代表）", url: drive("1WrRnPv9asLCLfIH8-UG-MXmR8pBkstKG") },
							],
						},
						{
							group: "【1500m決勝】",
							items: [
								{ label: "男子（中学１年）", url: drive("10v7MFGVxdw1cMqY61IkIRhN4D3JDKBbY") },
								{ label: "男子（中学代表）", url: drive("1m9MwvcLM56EJbIV_ea1LovmGGlnZHPHw") },
								{ label: "男子（高校、一般）", url: drive("1vzUH-B8xRT5swXaqkzxQZTxX6IiJWFh0") },
								{ label: "女子（中学、高校）", url: drive("1SdVYsNFlFeMLXW2YR_ZmWv8FGPZDzNZf") },
							],
						},
						{
							group: "【3000m決勝】",
							items: [{ label: "男子（中学、一般）", url: drive("15OsyWxs38VfifTX2Eyis0iOODIRUT8SQ") }],
						},
						{
							group: "【走幅跳決勝】",
							items: [{ label: "男女（小学・中学・高校）", url: drive("1gh_g27bWgm2FybqXm3L8kZixFVtgkMfS") }],
						},
					],
				},
			},
			{
				id: "result-kanakuri-2023",
				slug: "kanakuri-ekiden-2023",
				status: "published",
				data: {
					title: "第51回金栗駅伝大会",
					year: 2023,
					event_date: "2023年3月13日（日）",
					summary:
						"2023年3月12日（日）たすけあいの里・小田（小田小学校）を拠点として、金栗駅伝大会が4年ぶりに開催されました。※記録集計の間違いや遅れにつきましてお詫び申し上げます。",
					awards: "【最優秀選手賞】 専修大学玉名高等学校 マイナ・ダンカン さん",
					pdf_groups: [
						{
							group: "【１部】",
							items: [
								{ label: "小学男子", url: drive("1oGFNxDsmOrK7UsmZoQbr_HuB7UEbklGy") },
								{ label: "小学女子", url: drive("1yztn6Csd7C415U7SDbOio45zgTdZR89U") },
							],
						},
						{
							group: "【２部】",
							items: [
								{ label: "高校・一般女子", url: drive("1WfE_0eZBjwIMfCoe-7ZTJSj07-BniIzQ") },
								{ label: "中学女子", url: drive("12FteeFkC9q0M97mZmt1GcPwD22SHe8KS") },
							],
						},
						{
							group: "【３部】",
							items: [{ label: "中学男子", url: drive("1KMeBPRuXNZ5_nmgMOPesH8IVP5ju0WLa") }],
						},
						{
							group: "【４部】",
							items: [
								{ label: "混合：中学男女", url: drive("1OKx62p1hVu2tU2gWhQ8uBbBYVDP_IAp4") },
								{ label: "混合：高校・一般男女", url: drive("1Jq9YEeLnnfMbco6WSHvKL19Z2bQHmw3m") },
							],
						},
						{
							group: "【５部】",
							items: [
								{ label: "高校男子", url: drive("16sxmcDWzljpr6FlRhrAAthajSnfHBd5Y") },
								{ label: "一般男子", url: drive("1XQZT_Xe8R6dUzYSYap2lupOGvk2OoBT0") },
							],
						},
					],
				},
			},
			{
				id: "result-marathon-2022",
				slug: "tamana-marathon-2022",
				status: "published",
				data: {
					title: "玉名市民マラソン大会（2022）",
					year: 2022,
					event_date: "2022年11月27日（日）",
					summary: "2022年11月27日（日）に玉名市横島町で行われました。",
					pdf_groups: [
						{
							group: "２ｋｍ（小学男子）",
							items: [
								{ label: "小学男子３年以下の部", url: drive("1f_CQKM44iv8YBbaUIWQQV6RyoEmAbKVq") },
								{ label: "小学男子４年の部", url: drive("18BQuatjyhBajlMnehBzdvbOi-81lQpJ5") },
								{ label: "小学男子５年の部", url: drive("1gC3uY0dTwrn9ePkEfWARK-YuVFEGZgL7") },
								{ label: "小学男子6年の部", url: drive("1gIgC1ssGWahFJEyqOLq0xX5xSJx6xFoH") },
							],
						},
						{
							group: "２ｋｍ（小学女子）",
							items: [
								{ label: "小学女子３年以下の部", url: drive("1sVsNiN6_Dk_5Zot4id6NfL1hJkfMXybh") },
								{ label: "小学女子4年の部", url: drive("10ACpsyHZlG92lLIEGVL2FH3THdCx5IKk") },
								{ label: "小学女子５年の部", url: drive("1usG09xftlW7n4TuIt8OGTVn7y9xDfznA") },
								{ label: "小学女子６年の部", url: drive("17fCeUHqU826Q-c0q-suM8YEx4SLq62wO") },
							],
						},
						{
							group: "３ｋｍ",
							items: [{ label: "３ｋｍ中学女子の部", url: drive("16SW4feEl3s6OotQ5Qd23I313He7t-xAw") }],
						},
						{
							group: "５ｋｍ",
							items: [
								{ label: "５ｋ中学男子の部", url: drive("1D1hzvnHkAkNmhkv0RIjBoVHggnpr6g_o") },
								{ label: "５ｋｍ一般男子５０歳未満の部", url: drive("1D4B94tZS1hy9OZM0bqP0c4oep45hBD4s") },
							],
						},
						{
							group: "１０ｋｍ",
							items: [
								{ label: "１０ｋｍ高校の部", url: drive("1pcLY3p3esyYsTSiEY4St1FIkB_MtJgRD") },
								{ label: "１０ｋｍ一般男子５０歳未満の部", url: drive("1M1sZCBVKe4FSVPlnu-f8UcIW-7t1AFKj") },
								{ label: "１０ｋｍ一般男子５０歳以上の部", url: drive("1GmsbXWYiw00y3gGgq85uLVNk2X8n63a2") },
							],
						},
					],
				},
			},
		],
		galleries: [
			{
				id: "gallery-champ-2025",
				slug: "tamana-championship-2025-photos",
				status: "published",
				data: {
					title: "第47回玉名陸上競技選手権大会",
					year: 2025,
					event_date: "2025年8月2日（土）",
					cover_src: manifest.galleries["tamana-championship-2025-photos"]?.coverSrc,
					photo_count_label: `${manifest.galleries["tamana-championship-2025-photos"]?.count ?? 95}枚`,
					notes:
						"お届けしたい写真がたくさんで、読み込み・容量の関係上、画像を圧縮しているため画質が落ちている場合があります。元の画像（圧縮前）をご希望の方は、メールまたは Instagram にメッセージをお送りください。",
					sections: manifest.galleries["tamana-championship-2025-photos"]?.sections ?? [],
				},
			},
			{
				id: "gallery-kanakuri-2025",
				slug: "kanakuri-ekiden-2025-photos",
				status: "published",
				data: {
					title: "第53回（第56回表記）金栗駅伝大会",
					year: 2025,
					event_date: "2025年3月9日（日）",
					cover_src: manifest.galleries["kanakuri-ekiden-2025-photos"]?.coverSrc,
					photo_count_label: `${manifest.galleries["kanakuri-ekiden-2025-photos"]?.count ?? 34}枚`,
					notes: "開会式・レース・閉会式の様子を掲載しています。",
					sections: manifest.galleries["kanakuri-ekiden-2025-photos"]?.sections ?? [],
				},
			},
			{
				id: "gallery-champ-2024",
				slug: "tamana-championship-2024-photos",
				status: "published",
				data: {
					title: "第46回玉名陸上競技選手権大会",
					year: 2024,
					event_date: "2024年8月3日（土）",
					cover_src: manifest.galleries["tamana-championship-2024-photos"]?.coverSrc,
					photo_count_label: `${manifest.galleries["tamana-championship-2024-photos"]?.count ?? 25}枚`,
					sections: manifest.galleries["tamana-championship-2024-photos"]?.sections ?? [],
				},
			},
			{
				id: "gallery-champ-2023",
				slug: "tamana-championship-2023-photos",
				status: "published",
				data: {
					title: "第45回玉名陸上競技選手権大会",
					year: 2023,
					event_date: "2023年8月5日（土）",
					cover_src: manifest.galleries["tamana-championship-2023-photos"]?.coverSrc,
					photo_count_label: `${manifest.galleries["tamana-championship-2023-photos"]?.count ?? 38}枚`,
					sections: manifest.galleries["tamana-championship-2023-photos"]?.sections ?? [],
				},
			},
			{
				id: "gallery-marathon-2022",
				slug: "tamana-marathon-2022-photos",
				status: "published",
				data: {
					title: "玉名市民マラソン大会 2022",
					year: 2022,
					event_date: "2022年11月27日（日）",
					cover_src: manifest.galleries["tamana-marathon-2022-photos"]?.coverSrc,
					photo_count_label: `${manifest.galleries["tamana-marathon-2022-photos"]?.count ?? 35}枚`,
					sections: manifest.galleries["tamana-marathon-2022-photos"]?.sections ?? [],
				},
			},
		],
		practices: [
			{
				id: "practice-summer-bbq-2026",
				slug: "summer-practice-bbq-2026",
				status: "published",
				data: {
					title: "＼　夏季練習会＆BBQ開催！！　／",
					schedule_text: "2026年9月22日（火祝） 午前8時集合",
					venue: "おおはまふれあいセンター",
					fee_text: "学生 1,000円 ／ 一般 2,000円",
					deadline: "2026年9月10日（木）",
					description:
						"連日続く猛暑も、朝夕は少し涼しく感じられ、走りやすい季節もすぐそこに感じる頃なってきました。陸上競技も駅伝シーズン到来・・・本年度も熊日駅伝にむけて親睦を深めるべく、練習会を開催したいと思います☆彡練習会後にはみんなでBBQ～（*＾ω＾*）♪陸上好きな方は誰でも大歓迎！！玉名市外でももちろんOK！！みんなで走って食べて飲んで盛り上がりましょう～！！",
					individual_form_url: "https://forms.gle/wrkSwBcESuhxE5Dd6",
					group_sheet_url:
						"https://docs.google.com/spreadsheets/d/1GIy54N5kE6HXFamq7gQSfrFW6KftupjS/edit?usp=drive_link&ouid=112952637203827997755&rtpof=true&sd=true",
				},
			},
		],
		schedules: [
			// 2026年度
			{
				id: "schedule-2026-08",
				slug: "2026-tamana-championship",
				status: "published",
				data: {
					fiscal_year: 2026,
					date_label: "8月",
					title: "第48回玉名陸上競技選手権大会",
					venue: "玉名市桃田運動公園陸上競技場",
					note: "詳細・要項は公開次第お知らせします",
					sort_order: 10,
				},
			},
			{
				id: "schedule-2026-09",
				slug: "2026-summer-practice",
				status: "published",
				data: {
					fiscal_year: 2026,
					date_label: "9月22日（火祝）",
					title: "夏季練習会＆BBQ",
					venue: "おおはまふれあいセンター",
					note: "練習会ページより申込",
					sort_order: 20,
				},
			},
			{
				id: "schedule-2026-11",
				slug: "2026-tamana-marathon",
				status: "published",
				data: {
					fiscal_year: 2026,
					date_label: "11月29日（日）",
					title: "第49回玉名市民マラソン大会",
					venue: "玉名市内コース",
					note: "10月29日申込開始",
					sort_order: 30,
				},
			},
			{
				id: "schedule-2026-12",
				slug: "2026-yearend-selection",
				status: "published",
				data: {
					fiscal_year: 2026,
					date_label: "12月30日（水）",
					title: "玉名市年末選考会（郡市対抗熊日駅伝 第二次選考）",
					venue: "おおはまふれあいセンター／玉名いだてんマラソンコース",
					note: "大会申し込み＆お知らせページ参照",
					sort_order: 40,
				},
			},
			// 2023年（元サイト記載）
			{
				id: "schedule-2023-01-15",
				slug: "2023-tamana-ekiden",
				status: "published",
				data: {
					fiscal_year: 2023,
					date_label: "1月15日（日）",
					title: "玉名駅伝大会※",
					venue: "—",
					note: "※は本協会主催ではないものです",
					sort_order: 10,
				},
			},
			{
				id: "schedule-2023-01-29",
				slug: "2023-kumanichi-women",
				status: "published",
				data: {
					fiscal_year: 2023,
					date_label: "1月29日（日）",
					title: "熊日郡市対抗女子駅伝大会※",
					venue: "—",
					note: "※は本協会主催ではないものです",
					sort_order: 20,
				},
			},
			{
				id: "schedule-2023-02-12",
				slug: "2023-kumanichi-ekiden",
				status: "published",
				data: {
					fiscal_year: 2023,
					date_label: "2月12日（日）",
					title: "郡市対抗熊日駅伝大会※",
					venue: "—",
					note: "※は本協会主催ではないものです",
					sort_order: 30,
				},
			},
			{
				id: "schedule-2023-03-05",
				slug: "2023-tamana-half",
				status: "published",
				data: {
					fiscal_year: 2023,
					date_label: "3月5日（日）",
					title: "玉名ハーフマラソン※",
					venue: "—",
					note: "※は本協会主催ではないものです",
					sort_order: 40,
				},
			},
			{
				id: "schedule-2023-03-12",
				slug: "2023-kanakuri-ekiden",
				status: "published",
				data: {
					fiscal_year: 2023,
					date_label: "3月12日（日）",
					title: "金栗駅伝大会",
					venue: "たすけあいの里・小田",
					note: "主催大会",
					sort_order: 50,
				},
			},
			// 2022年（元サイト記載）
			{
				id: "schedule-2022-05-29-a",
				slug: "2022-joint-practice",
				status: "published",
				data: {
					fiscal_year: 2022,
					date_label: "5月29日（日）",
					title: "玉名市合同練習会",
					venue: "—",
					note: "主催",
					sort_order: 10,
				},
			},
			{
				id: "schedule-2022-05-29-b",
				slug: "2022-kenmin-qualifiers",
				status: "published",
				data: {
					fiscal_year: 2022,
					date_label: "5月29日（日）",
					title: "熊本県民体育祭玉名市予選会",
					venue: "—",
					note: "主催",
					sort_order: 20,
				},
			},
			{
				id: "schedule-2022-08-06-a",
				slug: "2022-tamana-championship",
				status: "published",
				data: {
					fiscal_year: 2022,
					date_label: "8月6日（土）",
					title: "玉名選手権大会",
					venue: "—",
					note: "主催",
					sort_order: 30,
				},
			},
			{
				id: "schedule-2022-08-06-b",
				slug: "2022-mitsuka-clinic",
				status: "published",
				data: {
					fiscal_year: 2022,
					date_label: "8月6日（土）",
					title: "三津家貴也ランニングクリニック",
					venue: "—",
					note: "—",
					sort_order: 40,
				},
			},
			{
				id: "schedule-2022-09-17",
				slug: "2022-kenmin-taiikusai",
				status: "published",
				data: {
					fiscal_year: 2022,
					date_label: "9月17～18日（土日）",
					title: "熊本県民体育祭※",
					venue: "—",
					note: "※は本協会主催ではないものです",
					sort_order: 50,
				},
			},
			{
				id: "schedule-2022-11-27",
				slug: "2022-tamana-marathon",
				status: "published",
				data: {
					fiscal_year: 2022,
					date_label: "11月27日（日）",
					title: "玉名市民マラソン大会",
					venue: "玉名市横島町",
					note: "主催大会",
					sort_order: 60,
				},
			},
		],
		pages: [
			{
				id: "page-contact",
				slug: "contact",
				status: "published",
				data: {
					title: "お問い合わせ",
					content: [
						{
							_type: "block",
							style: "normal",
							children: [
								{
									_type: "span",
									text: "玉名市の陸上界をより良いものにする為、皆様のお声をお聞きしたく、ご意見箱を設置致しました。",
									_key: "c1",
								},
							],
							_key: "c0",
						},
					],
				},
			},
		],
	},
};

await writeFile(path.resolve("seed/seed.json"), JSON.stringify(seed, null, "\t") + "\n", "utf8");
console.log("Generated seed/seed.json successfully.");
