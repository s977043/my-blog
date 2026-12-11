---
seed_id: seed-20261211-qa-agent-verify-the-verifier
title: "AIが出したPASSを、どこまで信じていいのか"
date: 2026-12-11
status: seed
topics:
  - ai-driven-development
  - qa
  - code-review
source: experience
source_url: https://github.com/s977043/my-blog/issues/1125
source_ref: s977043/river-review#2952
evidence_status: observed
promoted_to:
  - articles_note/new/qa-agent-verify-the-verifier.md
article_type_candidates:
  - experience
  - analysis
---

# AIが出したPASSを、どこまで信じていいのか

## 最近起きたこと

個人 OSS の QA・受け入れ検査の記録を整理した。受け入れ条件がすべて PASS でも、比較の抜け、期待値の出どころ、判定器の迂回、未実行の混入という形で、確かめる側に穴があった。事例、数値の母数、限界は調査記録（[#1134](https://github.com/s977043/my-blog/pull/1134) の `docs/article-research/2026-12-11-qa-agent-verify-the-verifier.md`）を正とする。

## Draft Article Plan: note/qa-agent-verify-the-verifier

- approved_at:
- channel: note
- slug: qa-agent-verify-the-verifier
- article_type: experience
- reader_problem: 実装と検査を AI に任せても、PASS をそのまま信じてよいか、何を確かめれば使えるのかが分からない。
- central_claim: AI の PASS を使うには、どの版を、どの期待値で、何を実行して出したかが最低限要る。そろっていても、条件の抜けと、検査が悪いものを落とせるかを確かめる。
- out_of_scope: 指示を変えた比較実験とその効果、モデル間の優劣、QA 製品の紹介と導入手順、会社の事例、前回記事で扱った期待値のずれの詳細。
- claim_boundary: 個人 OSS の記録の分析。判定役と監査役は同じモデル、同じ親セッションで、独立した QA ではない。欠陥が減るなどの改善効果は主張しない。QA の PASS は承認ではない。
- recommended_channel_reason: 判断と経験が中心のため

### Evidence Boundary

- Observed:
  - River Review の受け入れ検査は全条件 PASS だったが、判定役の出力に Gate が緩む差があり、別の役が見つけてマージ前に直した（2026-11-25。全件 PASS と役割は手元の記録）
  - 比較器が空の出力どうしを一致と数えた（2026-11-28、手元の記録）
- Verified:
  - 不具合、原因、修正: https://github.com/s977043/river-review/pull/2952
  - 判定器の迂回: https://github.com/s977043/dynamic-agent-topology/blob/ea1f46dd/research/antigravity-cli-poc-342/PLAN.md
  - 自己照合の指摘: https://github.com/s977043/PlanGate/blob/b76c6430/docs/working/TASK-1623/review-external.md
  - 受理と確認の区別: https://github.com/s977043/river-review/pull/3004
  - 未実行が残る緑の集計: https://github.com/s977043/PlanGate/actions/runs/48090694628
- Unverified:
  - 指示や役割分離の効果、実モデルの応答で同じ退行が起きるか、本番の欠陥への影響

### 2026-12-11 方針

著者の判断: 比較実験はせず、経験の記事として書く（#1125 の比較計画は今回の本文に含めない）。中心主張の案は指定がないため、調査記録の推奨案を採った。締めの言葉は著者の確認が必要。

## 次に試したいこと

- [ ] 指示の有無を変えた比較は、別の企画で扱う
