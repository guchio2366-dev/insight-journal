# ロシア：現在の状態

更新：2026-12-11。このファイルは「ロシア」の現行の到達点と残件を1か所にまとめたもの。詳しい経緯は `history/` の各文書を参照する。

## 範囲

- ページ：`/atlas/russia/`
- データ：`src/data/atlas/russia*`、`public/assets/atlas/russia-*`

## 現在の到達点

オセアニアと共通の指針で第一段を実装（2026-10-07）。2026-10-14に主要産業の三分野版と可読性の修正を行った（分野ごとの独立地図、地図内カードの廃止）。

2026-12-11に農林業ページを北米並みに寄せた。初期範囲を小麦・牛の帯（西はロシア西端、東はアムール州、北はヤクーツク）に寄せ、下地に5本の川（Natural Earth 1:50m、`public/assets/atlas/russia-farming-rivers-v1.json`）と地域名を敷き、出典つきの「関係を読む」3項目（`src/data/atlas/russia-farming-relations.ts`）を足した。作物は今も小麦だけ（MapSPAM 2020）。

## 残件

分布資料の残件は、オセアニアと共通の台帳（`history/oceania-russia-data-dependencies-20261011.md`）にある。

## 旧位置に残す文書

コード・テスト・CIから参照されているため、移動していない。

- [`docs/oceania-russia-climate-cities-review-20261010.md`](../../../oceania-russia-climate-cities-review-20261010.md)

## 経緯の文書（新しい順）

| 日付 | 文書 | 内容 |
| --- | --- | --- |
| 2026-10-14 | [atlas-russia-industry-readability-local-20261014.md](history/atlas-russia-industry-readability-local-20261014.md) | ロシア主要産業地図：可読性のローカル修正 |
| 2026-10-14 | [atlas-russia-industry-complete-20261014.md](history/atlas-russia-industry-complete-20261014.md) | ロシア主要産業・三分野版（2026-10-14） |
| 2026-10-12 | [oceania-russia-ux-refresh-acceptance-20261012.md](history/oceania-russia-ux-refresh-acceptance-20261012.md) | オセアニア・ロシア画面更新の受入記録（2026-10-12） |
| 2026-10-11 | [oceania-russia-data-dependencies-20261011.md](history/oceania-russia-data-dependencies-20261011.md) | Oceania・Russia：分布資料の残件（2026-10-11） |
| 2026-10-10 | [atlas-russia-industry-geography-20261010.md](history/atlas-russia-industry-geography-20261010.md) | Russia：主要な資源・加工の代表位置を補完 |
| 2026-10-07 | [atlas-oceania-russia-first-stage-20261007.md](history/atlas-oceania-russia-first-stage-20261007.md) | Oceania / Russia 共通指針への第一段 |
| 2026-10-07 | [atlas-oceania-russia-farming-overlay-20261007.md](history/atlas-oceania-russia-farming-overlay-20261007.md) | Oceania / Russia 農畜産同時表示 |
