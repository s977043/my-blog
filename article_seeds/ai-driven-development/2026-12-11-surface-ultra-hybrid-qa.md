---
seed_id: seed-20261211-surface-ultra-hybrid-qa
title: "もしSurface Laptop Ultraを手に入れたら、E2E失敗分析をローカルLLMから始めたい"
date: 2026-12-11
status: draft
topics:
  - ai
  - localllm
  - qa
source: mixed
source_url: https://zenn.dev/contests/zennfes-autumn-2026-microsoft
source_ref: https://github.com/s977043/river-review/blob/9333fa20cc72282804850f8386191015898d11a4/src/lib/qa-evidence.mjs
evidence_status: verified
promoted_to:
  - articles/surface-ultra-hybrid-qa.md
article_type_candidates:
  - analysis
  - insight
---

# Surface Laptop Ultraで試したいハイブリッドQA構想

## 観測事実

- Zennfes Autumn 2026の構想部門は、Surface Laptop Ultraを入手した場合の構想、現在の課題、これまでの試みと構成の選択理由を求めている。募集期限は2026-12-16。出典: https://zenn.dev/contests/zennfes-autumn-2026-microsoft / https://zenn.dev/events/zennfes-autumn-2026 （2026-12-11確認）。
- Microsoft日本向け製品ページではNVIDIA RTX Spark、最大128GBのユニファイドメモリが示されている。構成ごとに仕様は異なる。出典: https://www.microsoft.com/ja-jp/surface/devices/surface-laptop-ultra/ （2026-12-11確認）。
- 個人OSS River Reviewの固定コミットのQA evidence validatorでは、対象revision・実行コマンド・assertion・artifact参照・独立性などを判定する理由コードを定義している。独立性がunknownのときは検証済みとして数えない設計。出典: https://github.com/s977043/river-review/blob/9333fa20cc72282804850f8386191015898d11a4/src/lib/qa-evidence.mjs （冒頭・QA_REASON_CODESを2026-12-11に読み取り確認。テスト実行やSurfaceでの統合は未確認）。
- 著者は個人の開発資産ライブラリでQAのルール・証拠の扱いを整理している。非公開の原文、パス、件数や実行ログは記事に掲載しない。
- モデル候補の公開資料: https://huggingface.co/Qwen/Qwen3.5-9B / https://openai.com/open-models/ / https://platform.claude.com/docs/en/models/sonnet-5-5/overview （2026-12-11確認）。

## 自分の解釈

モデルの推論力とは別に、証拠をそろえ、観測と仮説を分け、独立確認を行う責務が必要。公開済みOSSの証拠検証の考え方を出発点に、Surface上のローカル一次分析を検討する。

## 違和感 / Reader Problem

AIによる実装とE2Eの実行が進んでも、失敗の根拠を確認して次の調査を決める仕事が残る。すべての分析をクラウドに送る必要があるのか、送信制約と品質をどう両立するのかを判断したい。

## 今の仮説

証拠点検を先に行い、ローカルLLMで一次分析し、必要かつ許可される場合だけクラウドへ追加分析を委ねれば、既存の品質基準を維持しながら確認時間や総費用を改善できる可能性がある。実機での効果は未測定。

## 既存知識との接続

- 個人OSS River ReviewのQA evidence validator（固定コミット参照、統合済み機能とは主張しない）。
- Qwen3.5-9B、gpt-oss-20b、Claude Sonnet 5.5の公式モデル情報。
- AAT（個人の共通ルール・評価基準）の位置付け。非公開本文の転載はしない。

## 記事化の角度

- Analysis: ローカル・クラウドへの振り分け条件と比較設計。
- Insight: 実行結果・分析・独立確認・承認の分離。

## 次に試すこと

- [ ] Surfaceの入手後にOS・推論ランタイム・モデル互換性を確認。
- [ ] 合成ケース1件で証拠点検と一次分析を検証。
- [ ] 固定条件で分析品質と運用全体の評価を分けて実施。
- [ ] Zennの実表示確認、著者承認、公開後の応募。

## 追記ログ

### 2026-12-11

- 会話内で準備・レビュー済みの構想稿v3をリポジトリへ移すため、著者が支持した中心主張と範囲を維持してPlanを記録。初稿v3はリポジトリ外で先行作成されたため、リポジトリ上では本Planを先に記録し、改訂稿を追加する。
- 端末入手後の構想をタイトルと冒頭に前出しする。構想部門であるため、未実施の改善を実績として扱わない。

## Draft Article Plan: zenn/surface-ultra-hybrid-qa

- reader_problem: AIコーディングと既存E2Eを運用し、失敗したテストの根拠確認と追加調査に負担がある開発者。どの分析をローカルに置き、どの条件でクラウドを利用するかを判断したい。
- central_claim: E2E失敗の一次分析をローカルLLMから始め、必要かつ許可されるときだけクラウドへ渡す構想では、テストの証拠・独立QA・承認権限を変更せず、品質と運用上の価値を分けて検証する。
- out_of_scope: Surfaceでの実機動作・性能・節約効果の断定、実案件の障害ログ、非公開AAT資産の転載、QA全体の自律化、モデルによる合否・承認権限の移譲、他端末との性能優劣。
- article_type: 設計・アーキテクチャ（構想）
- provisional_title: もしSurface Laptop Ultraを手に入れたら、E2E失敗分析をローカルLLMから始めたい
- publication_target: Zennfes Autumn 2026「私の考えるハイブリッドLLM～実践と構想～」構想部門。公開・応募は別途著者承認。

### Evidence Boundary

- Observed: River Reviewの公開コードを固定コミットで読み取り、QA_REASON_CODESおよびPRODUCTION_INDEPENDENCEの定義を確認した。https://github.com/s977043/river-review/blob/9333fa20cc72282804850f8386191015898d11a4/src/lib/qa-evidence.mjs 。これはコードの観測であり、今回のハイブリッド構成の実行結果ではない。
- Verified: Zennfesの構想部門と募集期間、Surfaceの製品仕様、候補モデルの存在・Claude API IDを公式資料で確認。上記「観測事実」のURLを参照。
- Hypothesis: ローカル一次分析の品質、クラウド昇格率、人間の確認負荷、端末負荷、費用、採否条件は未実測。説明例は合成データ。

### Outline

1. 手に入れたら何を試したいか、現状の課題と合成E2E失敗例。
2. 既存のQA資産から、実行・分析・独立確認・承認の分離。
3. Surfaceの想定環境とモデル候補の選択理由。
4. 証拠点検、外部送信ゲート、ルーティング、合成入出力。
5. 実機入手後の品質評価・運用比較。
6. 採否条件と読者の最小の一歩。
