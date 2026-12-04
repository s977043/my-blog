# Qiita記事レビュー: river-review-advent-skill

対象: `Qiita/public/river-review-advent-skill.md` / 本文 blob `1936e7e4c0f33dda235e0a34c787388dbf57d68f`
レビュー日: 2026-11-25 / GPT-6.2（同一モデルの観点別レビュー。独立レビューではない）
Plan: article_seeds/ai-driven-development/2026-09-29-river-review-core-design.md (qiita/river-review-advent-skill)

## 判定

DRAFTED / NEEDS_VERIFICATION。主張と構成を維持し6回のレビュー・修正を反映。公開承認ではない。

## 3ループのレビューと対応

| ループ | レビュー → 対応 | 再レビュー → 再対応 |
| --- | --- | --- |
| 1 | 固定版 Skill、fixture、golden と検出器の対象差を確認。NO_REVIEW と NO_ISSUES、コメントだけの catch と return 系の期待を区別。 | 実際の評価スクリプトで --phase がフィルタではなく上書きであることを確認し削除。dryRun・planSkills、APIキー前提を明示。 |
| 2 | fixture/golden/実測を混同しないように用語、適用範囲、評価を分割。 | 標準ケースの return/return null/ログあり対照表と実行結果の読み方を追加。 |
| 3 | 安全なログ例、カレンダー、固定版ショーケース、実行状態/承認の比較表を追加。CodeRabbitの利用・比較を主張しない。 | LLM評価とdry-run、review-localと個別Skill実行保証を区別。 |

## 根拠・実行した確認

- v1.139.5 の README.md、pages/guides/starter-cookbook.md、pages/guides/representative-skills.md、pages/explanation/what-is-river-review.md を照合。
- skills/midstream/logging-observability/{SKILL.md,fixtures/01-silent-catch.diff,fixtures/02-proper-error-handling.diff,golden/01-silent-catch-happy.md,golden/02-proper-error-handling.md} の固定版を確認。01 は指摘を期待、02 は NO_ISSUES。Skill の対象外条件は NO_REVIEW。
- package.json/package-lock.json、scripts/evaluate-review-fixtures.mjs、src/lib/review-fixtures-eval.mjs、src/lib/heuristic-review.mjs、tests/fixtures/review-eval/cases.json で経路とケースを照合。--phase は上書き、dryRun:true、includeFallback:false。
- 期待出力・仕様の静的照合。実際の fixture eval / LLM レビューは未実行。

## 共通確認

- 参加枠: https://qiita.com/advent-calendar/2026/coderabbit、2026-12-15。管理Issue #1067 で登録確認済み、記事URL紐付け・公開は未実施。登録済みタイトルに一致。
- Qiita公式ガイドライン https://help.qiita.com/ja/articles/qiita-article-guideline / https://help.qiita.com/ja/articles/qiita-community-guideline を参照。タグ5件、フェンス閉じ、private:true / ignorePublish:true を確認。
- Graph: 基準 6c1513f6 の生成済み JSON/Markdown・edge を既存生成ロジックの出力形式で再構成し完全一致後、今回の promotion 1件を派生生成。完全 checkout での公式 npm 実行は未実施。3PRの共通派生ファイルは順次取り込み時に最新 main で再生成・検証する。

## 残件

- 完全取得した隔離環境で npm ci / npm run eval:fixtures、plugin実行と対象外ケースを検証し証拠保存。独立レビュー・CI最新head・著者承認は残件。
- 公式 npm run check の実行・最終レビュー・公開承認・予約・公開確認は残件。マージ・公開しない。

## 2026-12-03 ペルソナレビューと編集部反映（Claude Opus 5.5）

ペルソナ3本を並列実行（同一モデル系。独立レビューではない）: 想定読者（開発者・TL）/ Qiita 編集者 / River Review 事実照合（v1.139.5 クローンで全主張を照合）。

### 編集部判断（主張・主題は維持）

| 区分 | 指摘 | 対応 |
| --- | --- | --- |
| 必須 | 表の fixture 名が golden と対応していない（`01-silent-catch.diff` には同名 golden なし） | 一次情報で確認し、fixture `01-silent-catch-happy.md` ↔ golden 同名に修正。golden 列を追加 |
| 必須 | fixture / golden / NO_ISSUES / NO_REVIEW の初出説明不足 | 単体テストの入力・期待値として定義し、NO_ISSUES と NO_REVIEW を対比で明示。冒頭の問いと接続 |
| 必須 | タイトルの全角ダッシュ | 「：」に置換 |
| 必須 | 冒頭のフックが弱い | 告知直後に問いを太字で配置 |
| 必須 | 締めの行動が曖昧 | River Review 不要でできる3ステップに。Issue リンクを追加 |
| 必須 | Review Coverage の説明不足 | 「実行範囲を指摘件数と別に記録する実験的な仕組み」と定義 |
| 任意・採用 | 但し書きの密集 | `--phase` を note info、導入版・APIキー・Skill 実行保証を note warn に集約。評価前提を箇条書き化 |
| 任意・採用 | 図の追加 | 指摘ゼロの分岐図、fixture/golden 照合図を diagram-design で作成（PNG） |
| 任意・保留 | 節の並べ替え・タグ「テスト」の差し替え | 構成変更が大きく、公開直前の範囲外として保留 |

### 確認結果

- 事実照合: v1.139.5 で主張は OK（fixture 表の1件のみ NG→修正）。API キー不要の記述は UNVERIFIED のまま（README の記述に依拠）。
- v1.141.0 との差分で、記事が参照するファイルの変更なし。v1.139.5 固定を維持。
- `npm run eval:fixtures` を v1.139.5 で実行し exit 0（17ケース PASS）。ただし Node v26（EBADENGINE 警告）での結果のため本文には載せない。
- `npm run check` exit 0。
- 図の画像 URL は main マージ後に有効になる。

### article-visual-review（2026-12-04）

- `river-review-advent-fixture-golden.png`: KEEP（定義→図→表の順、用語・01/02 の対応が本文と一致、alt 十分）
- `river-review-advent-zero-findings.png`: KEEP（NO_ISSUES / NO_REVIEW の定義と分岐が一致。下端の一文は本文と軽く重複するが要点表示として許容）
- ADD なし（Review Coverage は表で足りる）。UPDATE / REMOVE なしのため本文・図は変更しない
- 残件: マージ後に raw URL での表示を確認する

## 2026-12-04 外部レビュー（Codex / Antigravity）とデザイン確認

| レビュー | 結果 | 主な反映 |
| --- | --- | --- |
| Codex（内容、v1.139.5 静的照合） | 必須4・任意2 | `NO_ISSUES` を「確認済みの証拠」と読める表現を修正し、実行未確認の扱いを追加。golden は自動採点されず Promptfoo は `.diff` とキーワードで検査する旨を追記。まとめの手順3を「期待した判断が出たか」の確認に変更。review-local の対象確認（`対象:`、未追跡は対象外）を追記。eval の照合内容を具体化 |
| Antigravity（日本語表現） | 必須9・任意9 | 翻訳調（「処理を失う」「入口があります」「存在します」）、主述のねじれ、硬い否定の連続、箇条書きの文体、冒頭の重複、「こと〜こと」、数詞の揺れを修正 |
| デザイン（diagram-design / design-critique 基準） | 図追加不要・UX必須2 | 「指摘ゼロを二つに分ける」節を独立させ、Coverage 節を「実行状態を指摘件数と分けて記録する」に改題して結論の重複を解消。warn を2項目に絞り API キーは本文へ |

- Codex 指摘のうち Promptfoo 設定・review-local の対象解決・Review Coverage 仕様（意図的スキップは未観測、ゲート連携は opt-in）は v1.139.5 の一次情報で確認済み。
- 図の公開 URL（Codex 必須4）はマージ後に raw URL と Qiita プレビューで確認する（残件）。
- 見送り: 図の下端キャプション削除、golden 横ラベル位置の調整（任意。図は KEEP 判定済み）。
- `npm run check` exit 0。
