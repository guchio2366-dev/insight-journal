# アトラス共通：現在の状態

更新：2026-11-30。このファイルは「アトラス共通」の現行の到達点と残件を1か所にまとめたもの。詳しい経緯は `history/` の各文書を参照する。

## 範囲

- ページ：全地域
- データ：`src/components/atlas/`、`src/scripts/`、`src/lib/`

## 現在の到達点

地域展開の品質基準（米国との操作・表示の一致）、検証済み地域地図の統合（2026-10-11）、軽量化（2026-10-15）、E2EとCIの調査（2026-10-15）を記録。共通の書き方は `docs/atlas-editorial-and-map-guidelines.md`。地図を作る手順（取得→加工→出典記録→描画→試験）は [map-building-playbook.md](map-building-playbook.md)。

## 残件

未記録。

## 経緯の文書（新しい順）

| 日付 | 文書 | 内容 |
| --- | --- | --- |
| 2026-10-15 | [atlas-lightweight-followup-20261015.md](history/atlas-lightweight-followup-20261015.md) | 軽量化の追加検証（2026-10-15） |
| 2026-10-15 | [atlas-lightweight-20261015.md](history/atlas-lightweight-20261015.md) | Atlas internal load reductions (2026-10-15) |
| 2026-10-15 | [atlas-e2e-ci-investigation-20261015.md](history/atlas-e2e-ci-investigation-20261015.md) | 既存17失敗と本番CIの調査 |
| 2026-10-11 | [map-integration-20261011.md](history/map-integration-20261011.md) | 検証済み地域地図の統合（2026-10-11） |
| — | [atlas-region-quality-contract.md](history/atlas-region-quality-contract.md) | 地域展開の品質基準 — 米国との操作・表示の一致 |
| — | [atlas-qa.md](history/atlas-qa.md) | Atlas QA — 2026-09-13 |
