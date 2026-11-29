# 日本：農林業・自然環境・人口の初便

主要産業と全国図を整えた #306 に、確認できた資料で3分野を追加しました。後続 Draft PR: https://github.com/guchio2366-dev/insight-journal/pull/310 。実装開始時の基点は #306 の `9e76627`。#306 は担当者によってmainへ統合済みで、現在のPR baseはmainです。この追加便のマージ・公開は未実行です。

## 実装範囲

| 分野 | 接続した内容 | 未整備 |
|---|---|---|
| 農林業 | 編集10品目・公的9代表産地点、選択後も他の地点を保持、小麦の供給・輸入先・自給率、2024年木材需給。林業は別サブタブ | 市町村別数量面・森林被覆・非小麦品目の需給。点は数量や園地範囲ではない |
| 自然環境 | Beck原0.1°の9気候区分、国内6気候地域の別説明、GPCC原0.25°年降水の250mm帯・線、ETOPO原60秒の500m帯・線、集水域28・地下水41・河川3例、公的3観測所の共通雨温図を右上に表示 | 全国1km気候、国内詳細河川・湖沼、日本海側・中央高地・瀬戸内などの追加平年値 |
| 人口 | 2020年既存5km密度、都市・平野の8参照地点、3都市域の元輪郭、47県の2020人口・年齢3区分と不詳 | 全国元1km人口。東京1kmは既存原資産を保持するだけで全国図へ拡大しない |

産地の点・平野の参照位置・県別統計・世界資料の集水域を区別します。任意の県や都市を初期選択せず、都市／地点選択でカメラを動かしません。全国図は北海道〜九州を大きく表示し、沖縄は明示操作で移動、緯度目盛とURLで縮尺・位置を保持します。地図下はニュース列を除いた統計領域です。

## 検証と画像

最終アプリの固定head・安全Chrome run・artifact・SHAは `evidence-provenance.json` と `report.json` を参照してください。標準Google Chrome / `chromiumSandbox:true`、ローカルホスト以外のネットワーク要求は遮断。1440×900・1024×768の50項目、45画像、pageerror 0。MapLibreの実カメラ・描画完了とレイアウトの安定を確認して検査・撮影しました。

10品目の連続切替、品目・地点・地域・解除ボタンのイベント登録が各1回であること、4タブ、直接URL・再読込、戻る／進む、東アジア復帰、東京選択による誤遷移防止、実カメラ不変、選択解除、産地点保持、県統計、共通雨温図の軸・補助線、自然の5主題・川名の読み取り、アセット失敗と再試行を検証。

| 画面 | 1440×900 | 1024×768 |
|---|---|---|
| 農林業の初期全国図 | [画像](1440x900-agriculture.jpg) | [画像](1024x768-agriculture.jpg) |
| 酪農・共有地点の品目色 | [画像](1440x900-agriculture-milk.jpg) | [画像](1024x768-agriculture-milk.jpg) |
| 小麦の選択 | [画像](1440x900-agriculture-wheat-selection.jpg) | [画像](1024x768-agriculture-wheat-selection.jpg) |
| 小麦の3列統計 | [画像](1440x900-agriculture-statistics.jpg) | [画像](1024x768-agriculture-statistics.jpg) |
| 自然・気候区分 | [画像](1440x900-natural.jpg) | [画像](1024x768-natural.jpg) |
| 右上の共通雨温図 | [画像](1440x900-natural-selected-climate.jpg) | [画像](1024x768-natural-selected-climate.jpg) |
| 年降水250mm帯・線 | [画像](1440x900-natural-precipitation.jpg) | [画像](1024x768-natural-precipitation.jpg) |
| 河川と集水域 | [画像](1440x900-natural-water.jpg) | [画像](1024x768-natural-water.jpg) |
| 地下水の地域区分 | [画像](1440x900-natural-groundwater.jpg) | [画像](1024x768-natural-groundwater.jpg) |
| 標高500m帯・線 | [画像](1440x900-natural-elevation.jpg) | [画像](1024x768-natural-elevation.jpg) |
| 人口密度と都市・平野 | [画像](1440x900-population.jpg) | [画像](1024x768-population.jpg) |
| 人口・年齢補助表 | [画像](1440x900-population-statistics.jpg) | [画像](1024x768-population-statistics.jpg) |

ローカル：全体単体1,081成功・3skip、日本関連27成功、関連E2E13成功、build・release検証成功。自然は全6,322,464表示画素を原資料・詳細海岸maskと照合して一致、全vectorの海岸clip・間隔・SHAを照合。人口は47県合計126,146,099人、各県の年齢3区分＋不詳と合計一致。詳細データQAは下記の出典文書と台帳を参照。

イベントを描画のたびに重複登録していたため、連続操作で処理が増える不具合を `b04adf4` で修正しました。初期化時の1回だけ登録します。先行失敗run 38050920477の証跡は成功扱いにせず、このフォルダは修正後run 38051436291の元画像・レポートへ置き換えました。

## 出典・取得障害と見込み

- [農林業：10採用と6次点、資料・契約](../../atlas/regions/japan/history/japan-agriculture-v2-source-review.md)
- [自然：原資料・粒度・mask・再生成](../../data/japan-nature-v2/README.md) / [全画素検証](../../data/japan-nature-v2/validation.json)
- [人口：原表・統計範囲・細格子の取得障害](../../atlas/regions/japan/history/atlas-japan-population-v2.md)

通常HTTPSの403で停止した正確な資料URLと、採用できた公的代替・既存資料を各文書に保存。回避・追加費用・権限拡大・新規API契約はありません。各画面に未整備を明示し、全分野完成とは扱いません。

農業の細地域数量と森林の詳細は原表取得後に追加1〜2日、全国元1km人口は取得後に追加60〜90分が暫定目安。国内詳細河川・追加観測所は資料取得が前提のため完成日時は未確定。国籍・民族自己認識・宗教を混同する追加、年／国比較やInsightsへの遷移、不要なpopupは追加していません。
