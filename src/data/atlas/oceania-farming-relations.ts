/** "Why is it grown here?" questions for the Oceania farming map, following
 * the North America relations list. Each one opens the map on the layer and
 * comparison it is about; statements are limited to what the cited pages say.
 */
export const oceaniaFarmingRelationsCheckedAt = '2026-12-11';

export const oceaniaFarmingRelations = [
  {
    id: 'wheat-winter-rain',
    question: 'なぜ小麦は南部に弧を描いて並ぶ？',
    preview: '冬と春の雨と、乾いた内陸のあいだ。',
    title: '小麦と冬の雨',
    takeaway: '小麦は、沿岸の多雨地域と乾いた内陸の牧畜地域にはさまれた、南部の弧に並ぶ。',
    body: '小麦の収穫面積は、西オーストラリア州南西部から南オーストラリア州、ビクトリア州、ニューサウスウェールズ州の内陸側へ弧を描いて分布する。穀物研究開発公社（GRDC）は、西部の産地は地中海性気候で、収量は冬と春の雨で決まると説明している。南東部でも秋と春の雨が収量を左右する。弧の外側は、雨の多い沿岸部と、雨の少ない内陸の牧畜地域である。農業資源経済科学局（ABARES）も農場調査で、牧畜地域・小麦羊地域・多雨地域を分けて扱っている。',
    caveat: '地図は2020年の収穫面積で、生産量ではない。比べる降水量は年合計で、雨の季節は描いていない。',
    params: { layer: 'wheat', view: 'comparison', compare: 'precipitation' },
    action: '小麦と年降水量を並べる',
    sources: [
      { label: 'GRDC：Growing regions（地域別の雨と作物）', url: 'https://grdc.com.au/about/our-industry/growing-regions' },
      { label: 'ABARES：Farm surveys definitions and methods（牧畜・小麦羊・多雨地域）', url: 'https://www.agriculture.gov.au/abares/research-topics/surveys/farm-definitions-methods' },
    ],
  },
  {
    id: 'northern-cattle',
    question: 'なぜ北部と内陸は牛の地域になる？',
    preview: '雨季と乾季のある天然草地での放牧。',
    title: '北部の牛と雨季・乾季',
    takeaway: '北部の牛は、天然草地を広く使う少投入の放牧で飼われ、草の質は雨季と乾季で変わる。',
    body: 'オーストラリア北部の肉牛産業は、クイーンズランド州と北部準州の全域、西オーストラリア州のキンバリー・ピルバラ地方に広がる。CSIROの学術誌に載った総説は、天然または改良した草地を広く放牧する、投入も産出も少ない方式が主流だとしている。北部の草地は栄養価の低いC4型の草が中心で、草の質は乾季に低く雨季に高い。気候区分と牛の密度を並べると、この雨季・乾季のある地域と牛の分布の重なりを確かめられる。',
    caveat: '牛の密度は頭／km²のモデル推定で、肉牛と乳牛を分けない。密度が淡くても、広い面積では頭数が少ないとは限らない。',
    params: { layer: 'cattle', view: 'comparison', compare: 'climate' },
    action: '牛と気候区分を並べる',
    sources: [
      { label: 'Charmley ほか（2025）Reimagining the northern Australian beef industry, The Rangeland Journal', url: 'https://www.publish.csiro.au/RJ/fulltext/RJ25009' },
    ],
  },
  {
    id: 'sheep-pasture',
    question: '羊はなぜ南部とニュージーランドに多い？',
    preview: '小麦と組み合わせる経営と、一年中の放牧。',
    title: '羊と牧草',
    takeaway: '豪州南部では小麦と羊を組み合わせる地域があり、NZでは牧草地で一年中放牧する仕組みが発達した。',
    body: 'ABARESは、小麦と羊を組み合わせる「小麦羊地域」を、牧畜地域や多雨地域と区別している。羊の密度を小麦の輪郭と重ねると、両者が同じ南部の弧に重なるかを確かめられる。ニュージーランドについて、政府のオンライン百科事典Te Araは、農家が多くの家畜を一年中屋外の牧草地で効率よく放牧する仕組みを発達させたと説明する。ライグラスとクローバーの牧草は、肥沃で干ばつの少ない温和な気候でよく育つ。',
    caveat: '羊の密度からは、羊毛用と食肉用の内訳は分からない。重なりは近さを示すだけで、同じ農場で両方を営むことの証明ではない。',
    params: { layer: 'sheep' },
    action: '羊と小麦の輪郭を重ねる',
    sources: [
      { label: 'ABARES：Farm surveys definitions and methods（小麦羊地域）', url: 'https://www.agriculture.gov.au/abares/research-topics/surveys/farm-definitions-methods' },
      { label: 'Te Ara：Pastures（NZの通年放牧と牧草）', url: 'https://teara.govt.nz/en/pastures/print' },
    ],
  },
  {
    id: 'melanesia-cacao',
    question: 'カカオはなぜメラネシアの島々にある？',
    preview: '赤道近くの暑さと雨、そして低地。',
    title: 'カカオと熱帯の低地',
    takeaway: 'カカオは赤道をはさむ南北20度ほどの熱帯で、標高の低い場所によく育つ。',
    body: '国際ココア機関（ICCO）によると、カカオは赤道の南北およそ20度の帯でよく育ち、適温は18〜32℃、年降水量は1,000〜3,000mmが目安で、多くは標高400m未満で栽培される。パプアニューギニアやソロモン諸島はこの帯に入る。高い山地の多いパプアニューギニアでは、標高図と並べると、カカオが低地に分布するかを確かめられる。収穫後の発酵と乾燥は品質を左右する。',
    caveat: '小さな島は元の格子が粗く、未収録になる場合がある。空白を栽培なしとは読まない。',
    params: { layer: 'cacao', view: 'comparison', compare: 'elevation', place: 'PNG', scope: 'country' },
    action: 'PNGのカカオと標高を並べる',
    sources: [
      { label: 'ICCO：FAQ（カカオの栽培条件）', url: 'https://www.icco.org/faq' },
      { label: 'ICCO：Harvesting & Post-harvest（発酵・乾燥と品質）', url: 'https://www.icco.org/harvesting-post-harvest-new/' },
    ],
  },
] as const;
