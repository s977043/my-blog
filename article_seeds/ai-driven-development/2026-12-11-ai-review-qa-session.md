---
seed_id: seed-20261211-ai-review-qa-session
title: "AIがレビューした後、誰が動かして確かめるのか"
date: 2026-12-11
status: seed
topics:
  - ai-driven-development
  - code-review
  - qa
source: mixed
source_url: https://note.com/moto_solo_works/n/nd71f6cb07ee2
source_ref: s977043/dynamic-agent-topology#336
evidence_status: observed
promoted_to:
  - articles_note/new/ai-driven-review-qa-session.md
article_type_candidates:
  - analysis
---

# AIがレビューした後、誰が動かして確かめるのか

## 最近起きたこと

- 参考記事（AI駆動開発のコードレビューの整理）を読み、AI駆動をメインにしたときのレビューと QA の流れを書きたいと著者が指示した（2026-12-11）
- 形式検証の導入を検討し、PoC では一部取り込んでいるが、CI で回す状態ではないと著者が述べた（2026-12-11）
- CI に入れていない理由は「守らせたい条件が未確定で、モデルと実装の一致も確かめられていない」で合っていると著者が確認した（2026-12-11）
- 著者の指示で QA を1回実行した（2026-12-11）
  - 対象: s977043/dynamic-agent-topology `edb04a6`（変更前 `ef76e45`）。Python 3.14.7
  - 実行者: `plangate:acceptance-tester` のサブエージェント。渡したのは Issue #335 から Claude が転記した条件5件と変更前後のコード。`docs/rfc/R0_FINITE_STATE_VERIFICATION_POC.md` は除外
  - 結果: 5件 PASS。壊したコピーでテストが失敗することも確認
  - ずれ: `audit_routing_states.py` は期待値を T2 固定ではなく `{risk: high}` ルールの topology にする。そのルールを先頭にして T0 に書き換えた入力で `NO_COUNTEREXAMPLE_IN_FINITE_ABSTRACTION`（T0=12, T1=3, 一致なし=9）。親セッションでも再現。この定義は RFC に記載あり
  - 他の指摘: 新テストは CI 未実行、実 R0 の件数はテストで固定されていない、一致なし9状態の入力は出力されない
  - 所要時間: 約2分（119秒、ツール実行40回）
  - 渡した条件5件: (1) R0 YAML を直接読む読み取り専用の探索スクリプト (2) 24通りを先勝ち順で評価 (3) 「risk=high なら常に T2」の反例がある (4) 合成ルールで検出と誤検知なしを確認 (5) Policy・Schema・必須 CI を変更していない

## Draft Article Plan: note/ai-driven-review-qa-session

- approved_at:
- channel: note
- slug: ai-driven-review-qa-session
- article_type: analysis
- reader_problem: AI が実装もレビューもするようになり、指摘がゼロでも「頼んだことができるか」を誰がどう確かめるかが決まっていない
- central_claim: レビューは差分の問題を探し、QA は受け入れ条件を動かして判定する。AI が書くほど、QA は実装とは別のセッションに分けるのがよい
- out_of_scope: レビューを何本重ねるかの話（公開済み note で扱った）、レビュー・検証・承認の成果物の対応（Zenn の別原稿で扱う）、会社の事例と会社の QA 手順、形式手法ツールの使い方、効果の数値
- recommended_channel_reason: 開発フローの考え方とチームでの運用視点が中心のため

### Evidence Boundary

- Observed:
  - 著者は形式検証を PoC で一部取り込み、CI には入れていない（本人の発言、2026-12-11）
  - QA を1回実行し、5件 PASS と条件の文面・実装のずれ1件を確認した（上記の記録、2026-12-11）
- Verified:
  - s977043/PlanGate `plugin/plangate/agents/acceptance-tester.md`（実行結果で判定、レビュー結果を読み込み禁止）
  - 同 `plugin/plangate/skills/acceptance-review/SKILL.md`（証拠のない PASS を禁止）
  - 同 `plugin/plangate/agents/qa-reviewer.md`（コードを変更しない）
  - s977043/dynamic-agent-topology `docs/rfc/R0_FINITE_STATE_VERIFICATION_POC.md`、`policies/routing/R0_dynamic.yaml`、#277、#336（24状態、反例の候補2件、一致なし9件、必須 CI へ未配線）
- Unverified:
  - 5段の流れ全体を実際の変更で通した記録と、不具合が減る効果（QA の段を1回実行しただけ）
