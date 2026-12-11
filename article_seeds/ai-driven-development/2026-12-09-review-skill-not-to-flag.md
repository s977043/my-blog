---
seed_id: seed-20261209-review-skill-not-to-flag
title: "AIレビューの「指摘しない」を設計する"
date: 2026-12-09
status: draft
topics:
  - code-review
  - river-review
source: experience
source_url: https://github.com/s977043/river-review
source_ref: "s977043/river-review PR #1529, #1536, main 583cdd50"
evidence_status: verified
promoted_to:
  - articles/review-skill-not-to-flag.md
article_type_candidates:
  - analysis
  - experience
---

# AIレビューの「指摘しない」を設計する

## 観測事実

- River Review の PR #1529 で、パース失敗の調査用にログ出力を足した。出力する `debug.rawLlmOutput`（以前から存在）は、表示用コメントにはかかっていたマスク処理を通らずに生の応答を保持していた。Gemini Code Assist が指摘し、格納する時点でマスクする修正を採用した
- PR #1536（2026-07-12）で、この観点を `logging-observability` Skill に追加した。指摘しない側の記述は、実行前ゲート、Non-goals、False-positive guards に分かれている
- 同 Skill には、検出する例（fixture 04）と検出しない例（fixture 05）がある。差は格納する行の `redactSecrets` の有無（とコメント）
- main `583cdd50` では、同 Skill の `eval/promptfoo.yaml` が読む `prompt/system.md` / `prompt/user.md` に、マスク迂回の観点も対応する抑制条件も入っておらず、`{{diff}}` の埋め込み先もない

## 自分の解釈

「指摘しない」は1種類ではない。レビューしない、担当しない、満たしている、の3つを分けて書くと、外れたときに直す場所が決まる。例を置くことと、追加した基準を評価することは別。

## 違和感 / Reader Problem

AIレビューの Skill やルールに指摘条件を足すほど、直し済みのコードや担当外の話まで指摘される。

## 今の仮説

指摘条件を1つ足すときは、指摘しない側の3か所と、検出する例・しない例の対まで書き、評価が実際に読むファイルを確かめる。

## 既存知識との接続

既存記事との分担:

- `articles/river-review-judgment-placement.md` と PR #1105（Qiita）: 判断をどの層に置くか
- `articles/river-review-core-design.md`: 全体の設計（指摘しない条件は1行で触れるのみ）
- `Qiita/public/river-review-advent-skill.md`: fixture / golden と `NO_ISSUES` / `NO_REVIEW`
- 本記事: 1つの Skill の中で「指摘しない」をどこに書き分けるか

## Draft Article Plan: zenn/review-skill-not-to-flag

- channel: zenn（個人。2026-12-09 に note から変更。依頼元セッション経由でユーザー承認）
- reader_problem: AIレビューの Skill やルールを書いていて、直し済みのコードや担当外の指摘を減らしたいエンジニア
- central_claim: レビュー基準は、指摘条件だけでなく「指摘しない」を分けて書くと直しやすくなる
- takeaway: 指摘条件を足すときに、指摘しない側の3か所と例の対を書き、評価が読むファイルを確かめる

### Evidence Boundary

- Observed: PR #1529 の指摘と対応コメント（`gh api repos/s977043/river-review/pulls/1529/comments`）
- Verified: main `583cdd50` の `skills/midstream/logging-observability/`（SKILL.md、fixtures 04/05、golden 04/05、eval/promptfoo.yaml、prompt/）、`skills/agent-skills/river-review/SKILL.md`、`commands/setup-team.md`。`claude -p`（claude-sonnet-5-5、ツールなし、各3回）で `SKILL.md` の記述を消しても、fixtures 04/05 のマスク迂回の指摘の有無は変わらなかった（条件と結果はレビュー記録）
- Interpretation: 「レビューしない / 担当しない / 満たしている」の3分類は記事側の整理。判定の順序を保証する実装ではない
- Unverified: promptfoo の評価は実行していない。Claude Code 上で Plugin の手順も実行していない。誤指摘がどれだけ減るかは測っていない

### 範囲

- out_of_scope:
  - 守る線: CLI の使い方、PR #3001（Draft・未マージ）の追加ページを公開済みとして紹介・リンクすること、効果の数値主張
  - 触れてよい: 判断の配置と fixture / golden の詳細（既存記事へのリンクで済ませる）
