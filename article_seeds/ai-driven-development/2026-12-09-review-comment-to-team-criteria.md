---
seed_id: seed-20261209-review-comment-to-team-criteria
title: "レビュー指摘は「指摘しない条件」まで書くと、チームの判断基準になる"
date: 2026-12-09
status: draft
topics:
  - code-review
  - river-review
source: experience
source_url: https://github.com/s977043/river-review
source_ref: "s977043/river-review PR #1529, #1536, #3001 (head 47bf775)"
evidence_status: verified
promoted_to:
  - articles_note/new/review-comment-to-team-criteria.md
article_type_candidates:
  - experience
  - insight
---

# レビュー指摘は「指摘しない条件」まで書くと、チームの判断基準になる

## 観測事実

- River Review の PR #1529 で、調査用の出力（`debug.rawLlmOutput`）が、表示用コメントには掛かっていたマスク処理を通らずに生の応答を保持していた。Gemini Code Assist が指摘し、格納する時点でマスクする修正を採用した
- PR #1536（2026-07-12）で、この観点を `logging-observability` Skill に追加した。確認の問い、指摘しない条件、扱わない範囲、由来、検出する例としない例の fixture が残っている
- Plugin の `river-review` Skill は `.river/rules.md` をレビュー基準として扱う。`VERIFICATION.md` は、同じ誤検出が繰り返される場合の置き場所の目安を定めている
- PR #3001（Draft・未マージ）は、レビュー判断を資産にする考えと Skill の育て方をまとめた解説ページを追加する

## 自分の解釈

指摘文だけを残すと、次の人は「いつ言わなくてよいか」を判断できない。指摘しない条件と扱わない範囲まで書いて、ほかの人も使える基準になる。

## 違和感 / Reader Problem

レビューで一度した判断が PR のコメントに埋もれ、次の変更でまた同じ説明をする。ルール化しようとすると、「必ず〜する」という一行になって例外で外れる。

## 今の仮説

指摘1件を、対象、確認の問い、指摘しない条件、扱わない範囲、由来の5項目に書き直すと、チームで直せる基準になる。効果（指摘の削減やレビュー時間の短縮）は測っていない。

## 既存知識との接続

既存記事との分担:

- `articles/river-review-judgment-placement.md` と PR #1105（Qiita）: 判断をどの層に置くか
- `articles/river-review-core-design.md`: 全体の設計
- `Qiita/public/river-review-advent-skill.md`: fixture / golden で基準をテストする
- 本記事（note）: 指摘1件を、人が引き継げる基準の文章にする

## Draft Article Plan: note/review-comment-to-team-criteria

- channel: note（個人。媒体は依頼元セッションの判断で、著者は未指定）
- reader_problem: レビューした判断が PR コメントに埋もれ、次の変更で同じ説明を繰り返すエンジニア・テックリード・EM
- central_claim: レビュー指摘は「指摘しない条件」まで書くと、チームで使い直せる判断基準になる
- takeaway: 次のレビューで指摘1件を5項目に書き直す

### Evidence Boundary

- Observed: PR #1529 の指摘と対応コメント（`gh api repos/s977043/river-review/pulls/1529/comments`）
- Verified: origin/main の `skills/midstream/logging-observability/SKILL.md`、`skills/agent-skills/river-review/SKILL.md`、同 `references/VERIFICATION.md`、`commands/setup-team.md`
- Interpretation: 5項目への整理は、記事のために著者側でまとめた形。Skill のスキーマ項目そのものではない
- Unverified: 基準を残したことによる指摘数・レビュー時間の変化、`.river/rules.md` へ書いた内容がレビュー結果に反映される度合い

### 範囲

- out_of_scope:
  - 守る線: CLI の使い方、PR #3001 の未マージページを公開済みとして紹介・リンクすること、効果の数値主張
  - 触れてよい: 機械で検査できる指摘はテストや lint へ移す、という一言（詳細は Zenn の既存記事）
- 推奨の切り口からの調整: 「繰り返す指摘を残す」は保ち、中心を「指摘しない条件まで書く」に絞った。判断の配置と Skill のテストは既存記事が扱っているため。実例は1回の指摘なので、「繰り返した指摘の実例」とは書かない
