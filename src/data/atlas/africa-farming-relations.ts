/** "Why is it grown here?" questions for the Africa farming map, following the
 * North America relations list (docs/atlas/common/map-building-playbook.md).
 * Each one opens the farming map on the product it is about, and the nature
 * map it should be read against. Statements are limited to what the cited
 * pages say. Shares marked as counted on this map were summed from the saved
 * 2020 grids (SPAM harvested area, GLW4 density) and the saved Koppen-Geiger
 * and ETOPO grids, all inside the Africa outline.
 */
export const africaFarmingRelationsCheckedAt = '2026-12-11';

export type AfricaFarmingRelation = {
  id: string;
  question: string;
  preview: string;
  takeaway: string;
  body: string;
  caveat: string;
  params: Record<string, string>;
  action: string;
  natureParams: Record<string, string>;
  natureAction: string;
  sources: {label: string; url: string}[];
};

export const africaFarmingRelations: AfricaFarmingRelation[] = [
  {
    id: 'wheat-winter-rain-and-nile',
    question: 'なぜアフリカの小麦は、北に集まる？',
    preview: '冬に雨が降る地中海沿岸と、ナイル川の水。',
    takeaway: 'アフリカの小麦の約3分の2は北緯27度より北にある。地中海沿岸は冬の雨で、エジプトはナイル川の水で育てる。',
    body: 'この地図のデータで数えると、アフリカの小麦収穫面積の約3分の2が北緯27度より北にある。全体のうち約3割は地中海性気候（夏に乾き、冬に雨が降る）の格子に、約2割は砂漠気候の格子に入る。FAOの穀物生産見通し（2026年11月24日）によると、モロッコでは冬小麦と大麦の種まきが11月初めに始まり、穀物の多くは雨水に頼って育つ。一方、FAOのエジプトの資料は、同国の農業はほぼ全面的に灌漑に頼り、北の海岸沿いを除けば作物に役立つ雨は降らないと説明する。砂漠気候の格子にある小麦の多くはナイル川沿いにあり、ナイル下流を囲む範囲だけで全体の約13%になる。',
    caveat: '地図に灌漑の有無は描いていない。数字はモデル推定の収穫面積（2020年）を気候区分の格子ごとに足した値で、生産量ではない。',
    params: {field: 'agriculture', crop: 'wheat', overview: '0', region: 'north', zoom: 'region'},
    action: '北アフリカの小麦を見る',
    natureParams: {field: 'nature', topic: 'climate'},
    natureAction: '気候区分と比べる',
    sources: [
      {label: 'FAO GIEWS：モロッコ国別概況（2026年11月24日）', url: 'https://www.fao.org/giews/countrybrief/country.jsp?code=MAR'},
      {label: 'FAO：Fertilizer use by crop in Egypt（第2章・自然条件）', url: 'https://www.fao.org/4/y5863e/y5863e06.htm'},
    ],
  },
  {
    id: 'ethiopian-highland-wheat',
    question: '赤道に近いエチオピアで、なぜ小麦が育つ？',
    preview: '標高が高いと、熱帯でも涼しい。',
    takeaway: 'エチオピアの小麦は標高1,800m以上の高原に集まる。高さが熱帯の暑さを和らげる。',
    body: '国際トウモロコシ・コムギ改良センター（CIMMYT）の2023年12月の記事によると、エチオピアはサハラ以南のアフリカの小麦生産の約65%を占める。同年に公表された新品種は、標高1,800mを超える中高地向けと、それより低い低地向けに分けて出された。この地図のデータで数えると、エチオピア周辺（東経33〜44度、北緯3〜15度）の小麦収穫面積の約84%が標高1,800m以上にある。標高の地図と並べると、エチオピア高原の高い部分に小麦が重なる様子を確かめられる。',
    caveat: '範囲は国境ではなく緯度経度の枠で、周辺国の一部を含む。CIMMYTの記事は、低地で灌漑による小麦栽培を広げる動きにも触れている。',
    params: {field: 'agriculture', crop: 'wheat', overview: '0', region: 'east', zoom: 'region'},
    action: '東アフリカの小麦を見る',
    natureParams: {field: 'nature', topic: 'elevation'},
    natureAction: '標高と比べる',
    sources: [
      {label: 'CIMMYT：エチオピアの小麦品種とさび病（2023年12月11日）', url: 'https://www.cimmyt.org/?p=171025'},
    ],
  },
  {
    id: 'cassava-tropical-belt',
    question: 'キャッサバは、なぜ赤道の南北に集まる？',
    preview: '熱帯で育ち、やせた土や不安定な雨にも耐える。',
    takeaway: 'キャッサバの約8割は北緯10度〜南緯10度にあり、約9割は熱帯の気候区分に入る。',
    body: 'FAOの『Save and Grow: Cassava』（2013年）は、キャッサバはほぼ熱帯・亜熱帯だけで作られ、土がやせて雨が少ないか不安定な土地でも、ほかの作物が育たないところで収穫を見込めると説明する。2011年には、サハラ以南のアフリカが世界の収穫の半分以上を占めた。この地図のデータで数えると、アフリカのキャッサバ収穫面積の約79%が北緯10度〜南緯10度にあり、約89%が熱帯雨林・熱帯モンスーン・サバナの気候区分に入る。最も多いのはサバナ気候（全体の約7割）で、雨季と乾季がある地域に広がっている。',
    caveat: '気候と重なることは、気候だけで栽培地が決まる証拠ではない。主食としての需要や、加工・輸送の条件も分布を左右する。収穫面積はモデル推定（2020年）で、生産量ではない。',
    params: {field: 'agriculture', crop: 'cassava', overview: '0'},
    action: 'キャッサバを見る',
    natureParams: {field: 'nature', topic: 'climate'},
    natureAction: '気候区分と比べる',
    sources: [
      {label: 'FAO：Save and Grow: Cassava 第1章（2013年）', url: 'https://fao.org/4/i3278e/i3278e01.pdf'},
    ],
  },
  {
    id: 'cattle-and-tsetse',
    question: 'なぜコンゴ盆地の雨林には、牛が少ない？',
    preview: '牛の病気を運ぶツェツェバエと、湿った森。',
    takeaway: '牛はサヘルのステップとサバナに多く、湿潤な雨林では少ない。ツェツェバエが運ぶ病気は、牛を飼いにくくする要因の一つである。',
    body: 'FAOのアフリカ・トリパノソーマ症対策計画（PAAT）によると、ツェツェバエが運ぶこの病気はサハラ以南の37か国、900万km²以上に広がる。これはアフリカの陸地の約3分の1にあたる。約5,000万頭の牛が感染の危険にさらされ、毎年約300万頭の牛が死ぬ。この地図のデータで数えると、熱帯雨林・熱帯モンスーン気候の格子は陸地の約6%を占めるが、牛は全体の約2.5%しかいない。1km²あたりの牛は約5頭で、サバナ（約16頭）やステップ（約24頭）より少ない。',
    caveat: '病気はサバナにも広がり、雨林だけの問題ではない。森そのものや放牧地の少なさ、市場までの遠さも牛の少なさに関わり、この地図だけでは理由を分けられない。密度はGLW4のモデル推定（2020年）である。',
    params: {field: 'agriculture', topic: 'livestock', livestock: 'cattle', overview: '0'},
    action: '牛の分布を見る',
    natureParams: {field: 'nature', topic: 'climate'},
    natureAction: '気候区分と比べる',
    sources: [
      {label: 'FAO：アフリカ・トリパノソーマ症対策計画（PAAT）について', url: 'https://www.fao.org/paat/about/en'},
    ],
  },
];
