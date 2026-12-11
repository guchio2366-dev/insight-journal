# アフリカ：現在の状態

更新：2026-12-11。このファイルは「アフリカ」の現行の到達点と残件を1か所にまとめたもの。詳しい経緯は `history/` の各文書を参照する。

## 範囲

- ページ：`/atlas/africa/`
- データ：`src/data/atlas/africa-*`、`public/assets/atlas/africa-*`

## 現在の到達点

4分野の国別統計地図から始まり、第2・第3弾で自然分布・産業・文化を収録した。主要産業は、承認済みの主案23品目と追加案9品目をすべて収録している（2026-10-14の記録）。

2026-12-11、農林業の地図を北米ページにそろえた。作物・家畜の色の上、名前の下に主要7河川（Natural Earth 1:50m）と地形名7つを重ね、場所が読めるようにした。地図の下に「分布のつながり」として、北アフリカの小麦と冬雨・ナイル灌漑、エチオピア高原の小麦、キャッサバの熱帯帯、牛とツェツェバエの4つの問いを置いた。各問いの数値はSPAM 2020・GLW4・ケッペン区分から自分で数え、根拠はFAO・CIMMYTの公表資料で確かめた（`src/data/atlas/africa-farming-relations.ts`）。地図づくりの手順は `docs/atlas/common/map-building-playbook.md`（PR #378）に従った。

## 残件

森林全域、南アフリカ東部の人工林、ガーナ16州の形状、帯水層、カカオ分布、キリスト教宗派、具体言語などは原資料待ち（2026-10-13の台帳）。

## 経緯の文書（新しい順）

| 日付 | 文書 | 内容 |
| --- | --- | --- |
| 2026-10-14 | [atlas-africa-industry-approved-20261014.md](history/atlas-africa-industry-approved-20261014.md) | アフリカ主要産業・採用と資料台帳（2026年10月14日） |
| 2026-10-13 | [atlas-africa-remaining-20261013.md](history/atlas-africa-remaining-20261013.md) | アフリカ既承認残件の台帳（2026-10-13） |
| 2026-10-12 | [atlas-africa-third-review-20261012.md](history/atlas-africa-third-review-20261012.md) | アフリカ第三弾：分布の読みやすさと原資料待ち |
| 2026-10-12 | [atlas-africa-industry-sectors-20261012.md](history/atlas-africa-industry-sectors-20261012.md) | アフリカ主要産業・三部門（2026-10-12） |
| 2026-10-11 | [atlas-africa-source-evidence-20261011.md](history/atlas-africa-source-evidence-20261011.md) | アフリカ第二弾：保存原資料からの追加と入力待ち |
| 2026-10-11 | [atlas-africa-round2-review-20261011.md](history/atlas-africa-round2-review-20261011.md) | アフリカ第二弾・統合レビュー |
| 2026-10-11 | [atlas-africa-natural-presentation-20261011.md](history/atlas-africa-natural-presentation-20261011.md) | アフリカ第二弾：自然分布データ |
| 2026-10-11 | [atlas-africa-industry-culture-data-20261011.md](history/atlas-africa-industry-culture-data-20261011.md) | アフリカ第2弾：産業・文化の原資料と表示契約 |
| 2026-10-11 | [atlas-africa-forestry-round2-20261011.md](history/atlas-africa-forestry-round2-20261011.md) | アフリカ林業第二弾：共通表示と森林面取得の残件 |
| 2026-10-11 | [atlas-africa-abuja-20261011.md](history/atlas-africa-abuja-20261011.md) | アブジャ：表示位置・人口定義・資料年 |
| 2026-10-10 | [atlas-africa-industry-main-20261010.md](history/atlas-africa-industry-main-20261010.md) | Africa 産業：main への収録と残る範囲 |
| 2026-10-10 | [atlas-africa-beverages-20261010.md](history/atlas-africa-beverages-20261010.md) | アフリカのコーヒー・茶：概略生産帯の根拠 |
| 2026-10-03 | [atlas-africa-agriculture-20261003.md](history/atlas-africa-agriculture-20261003.md) | アフリカ：2020年の作物と家畜のモデル分布 |
| — | [atlas-africa.md](history/atlas-africa.md) | アフリカ：4分野の国別統計地図 |
