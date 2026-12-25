---
seed_id: seed-20261209-review-verify-approve
title: "AIの「確認しました」を、レビュー・検証・承認に分ける"
date: 2026-12-09
status: seed
topics:
  - ai-driven-development
  - verification
  - planning
source: experience
source_url: https://github.com/s977043/PlanGate/pull/1692
source_ref: https://github.com/s977043/PlanGate/pull/1692
evidence_status: observed
promoted_to:
  - articles/plangate-review-verify-approve.md
article_type_candidates:
  - experience
  - insight
---

# AIの「確認しました」を、レビュー・検証・承認に分ける

## 観測事実

PlanGate（個人リポジトリ）の解説ドキュメント追加をAIに依頼した PR #1692 の本文記録（2026-12-09 時点で OPEN・未マージ、head `3be0002`）。

- 依頼の言葉「PR作成まで進めて」は Draft PR の準備の指示として扱われ、計画承認（C-3）の記録は作られなかった。
- 初版のレビューは単一モデルの役割別レビューで、独立レビューの証跡ではないと明記された。
- 後の独立レビューで軽微な指摘が出た。承認経路の図は320px幅で表示幅288pxに対しスクロール幅490px。初回の修正でもはみ出しが残り、行を短くして解消した。
- 最終 head の CI は12件すべて成功。CLI 例の実走、モバイル実機、スクリーンリーダー、公開デプロイは未検証。人間の最終承認（C-4）は未実施。

## 違和感 / Reader Problem

AIの「確認しました」「問題ありません」が、指摘を探しただけなのか、動かして確かめたのか、次へ進んでよいと決めたのか分からない。

## 今の仮説

AIに任せる前の計画で、完了の条件と、レビュー・検証・承認を分けて決めておくと、一つの「OK」で次へ進みにくくなる。効果は未測定。

## 記事化の角度

- Experience: 解説ドキュメントのPRに残った記録
- Insight: 計画の時点で3つを分ける

## 次に試すこと

- [ ] 著者が本人語りを確認する
- [ ] PR #1692 のマージ後に、未マージの記述と参照先を差し替える

## Draft Article Plan: zenn/plangate-review-verify-approve

- channel: zenn
- slug: plangate-review-verify-approve
- article_type: tech
- channel_change: 2026-12-09 に note から Zenn へ変更（ユーザー承認を親セッションが伝達）。中心主張は変えず、成果物とゲートへの対応を深掘りする。
- reader_problem: AIに実装や文書作成を任せている人が、AIの「確認しました」を受けて次へ進んでよいか判断できない。
- central_claim: AIに任せる前の計画で、何ができたら完了かを決め、レビュー（問題を探す）・検証（条件と実際の結果を照らす）・承認（次へ進むと決める）を別のものとして置く。
- out_of_scope: PlanGate の機能・識別子・Mode の網羅（説明に要るゲートと成果物だけ扱う）、CLI と Hook の手順、ai-loop の自律承認、生産性や品質の改善効果、アーキテクチャ解説ドキュメントの紹介。
- reader_promise: 次の依頼で、完了の条件と「誰が何を見て次へ進めるか」を3行で書ける。

### Evidence Boundary

- Observed: PR #1692 の本文に残るレビュー指摘、320px幅の実測と再修正、CI 12件成功、未検証項目、未承認の状態（2026-12-09 確認）。
- Verified: PlanGate main（`b76c6430`）の README の Plugin 導入手順と、`plugin/plangate/skills/ai-dev-plan/SKILL.md`（計画・ToDo・テストケースの作成、enforcement 層は Plugin に含まれない）。
- Hypothesis: 3つを分けて計画すると、読者の判断が楽になる。未測定。

### Outline

1. 導入: 「確認しました」は何を確認したのか。
2. 実例: 解説ドキュメントのPRで、指摘・修正・再確認・未承認が別々に残った。
3. 3つに分ける（図）。
4. 計画で先に書く（架空例: 通知の重複）。
5. PlanGate のゲートと成果物への対応。
6. 混ぜないための決まり。
7. Plugin（強制は別）。
8. 結び: 次の依頼で3行書く。

### 重複を避ける理由

既存の Zenn はフローとテンプレート（`plangate-ai-coding-workflow`）、Hook と計測、設計変遷、MERGE_READY、ゲートの呼び出し計測。本稿は承認の前後にある「確認」の中身を分けることに絞る。
