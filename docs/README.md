# ドキュメントの案内

更新：2026-11-30。どこに何があるかを示す入口。各地域・各分野の「今どうなっているか」は `CURRENT_STATE.md` を最初に読む。

## 構成

```
docs/
  README.md                      この案内
  atlas-editorial-and-map-guidelines.md   地図と一緒に読むための共通編集・UI指針（全地域共通）
  site/                          サイト全体（構成・公開手順・受入確認・コンテンツモデル）
  atlas/
    regions/<地域>/              地域ごと
      CURRENT_STATE.md           現在の到達点・残件・経緯文書の一覧
      history/                   設計・実装・レビューの経緯
      <下位地域>/                アジア（east・southeast・south-central）、北米（us・canada・mexico）
    fields/<分野>/               分野ごとの共通設計（nature・agriculture・industry・population）
    common/                      地域をまたぐ品質基準・統合・軽量化・CI
      map-building-playbook.md   地図づくりの手引き（北米を手本にした手順と決めごと）
  qa/  review/  reviews/  images/  data/   検証の成果物（スクリプト・テスト・CIが参照するため位置を固定）
```

## 地域

| 地域 | 現在の状態 |
| --- | --- |
| アフリカ | [regions/africa](atlas/regions/africa/CURRENT_STATE.md) |
| アジア | [regions/asia](atlas/regions/asia/CURRENT_STATE.md)（[東](atlas/regions/asia/east/CURRENT_STATE.md)・[東南](atlas/regions/asia/southeast/CURRENT_STATE.md)・[南・中央](atlas/regions/asia/south-central/CURRENT_STATE.md)） |
| 西アジア・中東 | [regions/west-asia](atlas/regions/west-asia/CURRENT_STATE.md) |
| ヨーロッパ | [regions/europe](atlas/regions/europe/CURRENT_STATE.md) |
| ロシア | [regions/russia](atlas/regions/russia/CURRENT_STATE.md) |
| オセアニア | [regions/oceania](atlas/regions/oceania/CURRENT_STATE.md) |
| 日本 | [regions/japan](atlas/regions/japan/CURRENT_STATE.md) |
| 北米 | [regions/north-america](atlas/regions/north-america/CURRENT_STATE.md)（[米国](atlas/regions/north-america/us/CURRENT_STATE.md)・[カナダ](atlas/regions/north-america/canada/CURRENT_STATE.md)・[メキシコ](atlas/regions/north-america/mexico/CURRENT_STATE.md)） |
| 中南米 | [regions/latin-america](atlas/regions/latin-america/CURRENT_STATE.md) |

## 分野

| 分野 | 現在の状態 |
| --- | --- |
| 自然環境 | [fields/nature](atlas/fields/nature/CURRENT_STATE.md) |
| 農林業 | [fields/agriculture](atlas/fields/agriculture/CURRENT_STATE.md) |
| 主要産業 | [fields/industry](atlas/fields/industry/CURRENT_STATE.md) |
| 人口 | [fields/population](atlas/fields/population/CURRENT_STATE.md) |
| 共通 | [common](atlas/common/CURRENT_STATE.md) |

## 共通ツリー（データとページの対応方針）

文書は上の構成に移した。データとページは、出典ファイルに記録したパスとハッシュを崩さないよう、地域ごとに出典記録と一緒に移す（未実施）。移行後の目標形は次のとおり。

```
地域 / 切り口（overview・nature・agriculture・industry・population・society） / ジャンル（必要な地域だけ）
例：europe/agriculture/cereals   europe/agriculture/livestock   japan/nature
```

切り口までは全地域でそろえる。ジャンルによる細分化は、塗り分けが読めなくなる地域（ヨーロッパの農業など）だけに置く。

## 旧位置に残した文書

次の文書は、コード・テスト・CI・配信データから参照されているため移動していない。各地域の CURRENT_STATE からリンクしている。

- `atlas-asia-social-detail.md`、`atlas-europe-pc-review.md`、`atlas-livestock-statistics-data.md`、`atlas-southeast-climate-sources-20261021.md`、`east-asia-round2-20261011.md`、`oceania-crop-belt-selection-20261013.json`、`oceania-russia-climate-cities-review-20261010.md`
