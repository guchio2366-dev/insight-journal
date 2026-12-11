/** "Why is it grown here?" questions for the Russia farming map, following the
 * North America relations list (docs/atlas/common/map-building-playbook.md).
 * Each one opens the map on the layer and comparison it is about. Statements
 * are limited to what the cited pages say; shares marked as counted on this
 * map were summed from the saved 2020 grids inside the Russia outline.
 */
export const russiaFarmingRelationsCheckedAt = '2026-12-11';

export const russiaFarmingRelations = [
  {
    id: 'winter-and-spring-wheat',
    question: 'なぜ南西部は秋まき、シベリアは春まきになる？',
    preview: '冬を畑で越せるかどうかで、小麦の作り方が分かれる。',
    takeaway: '欧州側の南部では秋にまく冬小麦、カザフスタン国境に沿うヴォルガ・ウラル・シベリアでは春にまく春小麦が中心になる。',
    body: '米国農務省海外農業局（USDA FAS）の概説によると、ロシアの小麦生産のおよそ7割は冬小麦で、主に欧州側で作られる。残る約3割の春小麦は、カザフスタンと接するシベリア・ウラル・ヴォルガ地域で作られる。冬小麦は秋にまいて畑で冬を越し、翌夏に収穫する。冬の寒さが厳しい東側では、春にまいて夏に育てる。同局の2017年の報告では、春小麦の作付面積の46%をシベリア連邦管区が占めていた。気候区分と並べると、冬小麦のロストフ付近と春小麦のオムスク付近で、冬の寒さの違いを確かめられる。',
    caveat: '地図は冬小麦と春小麦を区別しない2020年の収穫面積である。気候区分は1991〜2020年の平年値で、特定の年の天候ではない。',
    params: { layer: 'wheat', view: 'comparison', compare: 'climate' },
    action: '小麦と気候区分を並べる',
    sources: [
      { label: 'USDA FAS：Russia Wheat: General Review（冬小麦と春小麦の割合・地域）', url: 'https://www.fas.usda.gov/data/russia-wheat-general-review' },
      { label: 'USDA FAS：Russia Wheat: Evidence Points toward another Record Harvest（2017年8月、地域別の作付）', url: 'https://ipad.fas.usda.gov/highlights/2017/08/Russia%20wheat/index.htm' },
    ],
  },
  {
    id: 'black-earth-steppe',
    question: 'なぜ小麦は、森と乾いた草原のあいだの帯に集まる？',
    preview: '黒土（チェルノーゼム）の草原と、北の森・南の乾燥。',
    takeaway: '小麦は、肥えた黒土が広がる草原の帯に集まる。北は森、南は夏の乾燥が境になる。',
    body: '国連食糧農業機関（FAO）の土壌の教材によると、チェルノーゼム（黒土）は、冬が寒く夏が暑い大陸性の気候のもと、丈の高い草の草原に生まれる。草原の北側は森へ移り変わり、南へ行くほど乾いた期間が長くなる。黒土の主な作物は小麦・大麦・とうもろこしで、肥えた土と平らな地形が農業を支える。この地図のデータで数えると、ロシアの小麦収穫面積の99%以上は北緯58度より南にあり、半分以上が北緯50〜55度の帯に入る。年降水量と並べると、雨の多い北の森林地帯と雨の少ない南の乾燥地帯のあいだに、小麦の帯が伸びている様子を確かめられる。',
    caveat: 'この地図に土壌の層はない。降水量は年合計で、夏の乾燥や蒸発の多さは描いていない。',
    params: { layer: 'wheat', view: 'comparison', compare: 'precipitation' },
    action: '小麦と年降水量を並べる',
    sources: [
      { label: 'FAO：Lecture Notes on the Major Soils of the World（チェルノーゼム）', url: 'https://www.fao.org/4/y1899e/y1899e11.htm' },
    ],
  },
  {
    id: 'cattle-north-of-wheat',
    question: 'なぜ牛は、小麦より北まで広がる？',
    preview: '小麦の帯の北、森林地帯やヤクーツク付近にも牛がいる。',
    takeaway: '小麦はほぼ北緯58度より南に限られるが、牛は北の森林地帯やヤクーツク付近まで薄く広がる。',
    body: 'この地図のデータで数えると、北緯58度より北にある小麦の収穫面積は全体の1%に満たない。一方、牛の推計頭数の約1割は北緯60度より北にある。牛の分布の中心は小麦と同じく欧州側で、推計頭数の約3分の2が東経60度より西にある。人口密度と並べると、北や東に散らばる牛の分布と、人の住む場所との重なり具合を確かめられる。',
    caveat: '牛の密度は、地域別の統計頭数を約10km四方の格子に割り振ったモデル推定で、実測ではない。肉牛と乳牛を分けず、何を食べて冬を越すかもこの地図からは分からない。',
    params: { layer: 'cattle', view: 'comparison', compare: 'density' },
    action: '牛と人口密度を並べる',
    sources: [
      { label: 'CGIAR Climate Action Data Hub：GLW4 2020（牛の推計密度の作り方）', url: 'https://cgiar-climate-data-hub.github.io/catalog/glw4-2020/' },
    ],
  },
] as const;
