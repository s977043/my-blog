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
- central_claim: AI に実装を任せるほど、差分レビューとは別に受け入れ条件を動かして確かめる役割を設け、何を正解として検証しているかも確認することが重要。
- out_of_scope: レビューを何本重ねるかの話（公開済み note で扱った）、レビュー・検証・承認の成果物の対応（Zenn の別原稿で扱う）、会社の事例と会社の QA 手順、形式手法ツールの使い方、探索的テストの手法解説・導入効果、未測定の効果の数値
- claim_boundary: QA の5件PASS・約119秒は2026-12-11のSeed記録による1回の観測。元Issueの候補条件（高リスクならT2固定）とPoCの条件（高リスク専用ルールの指定先）の違いを扱う。現行仕様の欠陥、別セッションの因果的効果、探索的テストの実施済みを主張しない。未確認区分は提案、受け入れ判断は人の責務。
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
  - QAの生ログ、5条件の原文、実行環境の完全な再現、レビュー結果を渡す場合との比較、探索的テストの実施・効果は未確認。

### 2026-12-11 改訂方針

著者との対話で、冒頭・まとめ・締めを重点改善し、PoCの説明を圧縮、期待値のずれを前出し、探索的テストとの補完関係を短く追加する方向への支持を得た。公開承認・正式なPlan承認の日付は未記入のまま維持する。

- 参考資料: ISTQB CTFL Syllabus v4.0.1 §4.4.2（https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf#page=44）。探索的テストの定義を原文の該当ページで確認。今回の実行は探索的テストとして計画したものではない。
- 期待値のずれは、固定されたT2の仮説とPoCの設定参照型の候補条件の差。Seedに残る追加検査では、高リスク分岐の先頭移動とT0への指定変更の両方を行った。現行ルールは変更していない。
- 最小の持ち帰り: 次の変更の前に条件を1件書き、別セッションの検査結果と期待値の根拠を確認する。追加発見は合否と分け、次の条件改善へ返す。

