# Qiita記事レビュー: dat-exp-001-advent

対象: `Qiita/public/dat-exp-001-advent.md` / 本文 blob `d195c149b953c6b4a4627396a8654094e1696f78`
レビュー日: 2026-11-25 / GPT-6.2（同一モデルの観点別レビュー。独立レビューではない）
Plan: article_seeds/ai-driven-development/2026-11-02-sakura-agent-review-comparison.md (qiita/dat-exp-001-advent)

## 判定

DRAFTED / NEEDS_VERIFICATION。主張と構成を維持し6回のレビュー・修正を反映。公開承認ではない。

## 3ループのレビューと対応

| ループ | レビュー → 対応 | 再レビュー → 再対応 |
| --- | --- | --- |
| 1 | 固定版の実験仕様とDECISIONの時点差、環境交絡を確認。完了状態、16件の感度分析、Verifier初期文脈差を追記。 | 事前採否条件、境界違反、介入、公式検査コマンドを再確認。単位・freeze/completeness/集計手順と実行未確認を明示。 |
| 2 | paired比較、事前採否条件、失敗があるタスク選び、実行された役割の記録を追加。 | 18件と9組、条件平均の比と組ごとの比を区別。冒頭を観測結果に限定、感度分析用Bashを追加。 |
| 3 | カレンダー・Quick Start・前提・観測データ保存範囲・事前採否基準の導線を追加。 | P0とT0、集計とtrace/テスト再評価を区別。実行された構成の確認を明記。 |

## 根拠・実行した確認

- 固定 revision 616a56d の実験 README.md、DECISION.md、experiment.yaml、requirements-ci.txt を照合。途中経過と PILOT COMPLETE — Keep T0 を区別。
- 18件の evaluation.yaml を再取得し保存フィールドを別途再集計。runId/condition/runtime/model/effort は一致。T0/T1 各9成功、回帰0、介入0、境界違反0。meanTotalTokens 68022 / 150080.66666666666、meanWallClockMs 44540.11111111111 / 55777.77777777778。環境差1組除外: 各8成功、回帰/介入/境界違反0、65642.125 / 145717 tokens、40625 / 56375 ms。比2.206 / 2.220、9組の比1.763149〜2.811192。
- 公式summarizer/validator再実行、実Runtime Pilot再実行、trace/テストの独立再評価ではない。

## 共通確認

- 参加枠: https://qiita.com/advent-calendar/2026/oss、2026-12-19。管理Issue #1067 で登録確認済み、記事URL紐付け・公開は未実施。登録済みタイトルに一致。
- Qiita公式ガイドライン https://help.qiita.com/ja/articles/qiita-article-guideline / https://help.qiita.com/ja/articles/qiita-community-guideline を参照。タグ5件、フェンス閉じ、private:true / ignorePublish:true を確認。
- Graph: 基準 6c1513f6 の生成済み JSON/Markdown・edge を既存生成ロジックの出力形式で再構成し完全一致後、今回の promotion 1件を派生生成。完全 checkout での公式 npm 実行は未実施。3PRの共通派生ファイルは順次取り込み時に最新 main で再生成・検証する。

## 残件

- 完全checkoutで公式freeze/completeness validationと18/16件集計を実行し結果保存。独立レビュー、現行plugin試用、CI最新head、著者承認は残件。
- 公式 npm run check の実行・最終レビュー・公開承認・予約・公開確認は残件。マージ・公開しない。

## 2026-12-03 ペルソナレビューと編集反映（Claude Opus 5.5）

main との競合（`docs/article-graph.md`）は `npm run build:article-graph` で再生成して解消。

### ペルソナとレビュー

| ペルソナ | 観点 | 結果 |
| --- | --- | --- |
| 実験設計・統計の専門家／事実確認 | DAT 616a56d の DECISION.md・README.md・experiment.yaml・scripts、main README（6b77abf）と照合 | 誤りなし。数値・条件・コマンド・プラグイン手順はすべて一致。DAT #341（さくら pilot・A/B/C 3条件）との混同なし。任意2点（標本の小ささの明示、「途中経過」文の根拠不明） |
| 想定読者（導入を迷う開発者・TL） | 導入の自分事化、用語の先出し、持ち帰り | 必須4（導入、結論文の未定義語、用語表、注記の詰め込み） |
| Qiita 編集者 | タイトル、見出し、caveat 配置、図、締め | 必須2（タイトル、caveat の分散）、図2案 |

### 編集部の選別（主張・主題は不変）

| 指摘 | 判断 | 理由 |
| --- | --- | --- |
| 導入で読者の迷いを具体化 | 採用 | 必須 |
| 結論文を平易な語に（T0/T1・Run 等は本文で定義） | 採用 | 必須 |
| 用語表（Run／受理済み Run／比較ブロック） | 採用 | 必須 |
| 限界を「この実験で言えないこと」に集約 | 採用 | caveat は削らず移動のみ |
| 標本の小ささ（各条件9 Run・n=3/シナリオ×条件、検定なし、1 Runtime・1 モデル） | 採用 | 一次情報 Limitations 13 |
| 「実験仕様の固定版には途中経過も残っている」 | 削除 | 616a56d の README は完了状態を記録しており根拠が不明 |
| P0 を「今回の対象外」と明示、見出しの平易化、再集計コマンドを `<details>` 化、締めに具体的な一手 | 採用 | 任意・低リスク |
| タイトル変更（B1） | 不採用 | Advent Calendar 登録済みタイトルと一致させるため |
| タグ変更（OSS→ClaudeCode） | 不採用 | 実験 runtime は Codex、カレンダー文脈を優先 |
| 採用判定フロー図（B8） | 不採用 | 4行の表で足りる |
| 「Skill を実行していない」文 | 制作メモとして削除 | 読者向け情報ではない |

### 図

- 追加: `images/dat-exp-001-advent/t0-vs-t1.png`（diagram-design、default style、Chrome headless で PNG 化。self_check OK）。T0/T1 の構成と結果を1枚で示す
- Worker の補足は一次情報で範囲を確かめていないため「実装役」に留めた

### 確認

- `npm run check`: exit 0
- 残件: 図の raw URL は main マージ後に有効。公式スクリプトの完全 checkout 実行・著者承認・公開は未実施
- article-visual-review: KEEP（数値・用語・alt 整合、追加図不要）

## 2026-12-04 外部レビュー（Codex・Antigravity）とデザイン確認

| レビュアー | 観点 | 主な結果 |
| --- | --- | --- |
| Codex（`codex exec` read-only） | 内容・事実・再現手順 | 主張は一次情報と一致、#341 との混同なし。必須2: 導入と図の「品質差なし」を観測した指標に限定、図 URL が main で 404（マージ前のため想定どおり） |
| Antigravity（`agy --mode plan`） | 日本語の表現・言い回し | 表記ゆれ（体/人、人の介入、件/Run、採用基準、トークン用語、そろう、記事作成）と主述ねじれ3件 |
| design-critique スキル | 図の要否・UX | 既存図 KEEP、追加図なし。必須1: alt に数値を入れる |

### 反映

- 導入・図の結論を「成功・回帰・人の介入に差なし、平均総トークン約2.2倍」に限定（Codex 必須）
- 図を再描画: 結論行の言い換え、行見出しを日本語化（design 任意）
- alt に数値を記載、図の直前に役割を示す1文（design）
- 除外ブロックの T0 はトークン算出方法も未記録と追記（DECISION.md 開示事項5で確認）
- 再集計: Python 3.12.13 で実行されたこと（DECISION.md Evidence で確認）、検査成功後に集計、件数18/16 を明記。`python3.12` に変更
- 「タスク選び」に具体例を1つ追加（Codex 任意）
- 日本語: Antigravity の必須指摘を反映（人の介入・件・ランタイム・採用基準・平均総トークン・そろう・記事作成・3体/5体・主述ねじれ・Skill の係り受け・まとめの主語）。任意の多くも反映（評価の定義、境界違反の記録、数値の意味ほか）
- 所要時間の行を「参考」と明示、締めの一文をリンク集の前へ移動（design）

### 不採用

- 手順リスト1〜5の敬体化（Antigravity 必須）: 番号付き手順は常体で書く慣例に合わせ、`check:article-sentence-style` も通過しているため維持
- 用語表の箇条書き化・限界節の再分割（design 任意）: 前回の読者レビューで表が有効と判断したため維持
- 「Runtime: Codex」等の条件リストのラベルは英語のまま（実験記録の項目名に合わせる）

### 残件

- 図の raw URL は main マージ後に有効。公開前に Qiita プレビューで表示確認が必要
