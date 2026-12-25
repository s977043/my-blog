# Talk Brief

## Metadata

- slug: _wip-plangate-lt-poc
- title: 承認なし、コードなし ― AI に実装させる前に計画を承認する
- audience: AI コーディングエージェントを業務で使い始めた開発者（仮・著者未確認）
- duration_minutes: 10
- event: 未定（#1090 の PoC 用ドラフト。応募・登壇の予定はない）
- source: https://github.com/s977043/PlanGate （公開 README）
- status: draft

> これは既存の LT 原本ではない。原本の所在・公開可否は未確認のため、公開 README だけから起こした新規ドラフトで、レンダリング基盤の PoC 用。論旨・聴衆・持ち帰りは著者が確認するまで仮置き。

## Core Thesis

> AI にコードを書かせる前に、人が計画を承認する。承認の有無を、人の注意ではなくツールで検査する。

## Audience Problem

- AI に実装を任せると、計画が曖昧なまま大量のコードが出てくる
- 「承認した」はずの計画が、あとから書き換わっても気づけない

## Takeaways

1. PlanGate は、承認済みの計画・タスク・受入テストが揃うまで AI に本番コードを書かせない
2. 承認の有無と、承認後の計画の改変は、hook を配線すると hook と CLI で検査できる（Level 3 以降）
3. 導入は Level 1（計画の承認だけ）から始められる。ツールによる検査は Level 3 から

## Evidence

| claim | type | source / evidence | status |
|---|---|---|---|
| 人が承認した計画・タスク・受入テストが揃うまで、AI に本番コードを書かせない | official_fact | PlanGate README の冒頭説明 | verified |
| 型は「計画 → 承認 → 実装 → 検証 → 引き継ぎ」 | official_fact | PlanGate README「PlanGate の本質的価値」の表 | verified |
| plan.md のない本番コード編集、C-3 承認のない実装、承認後の plan.md 改変を検査できる | official_fact | PlanGate README「不変条件を hook / CLI で検査できます」の一覧 | verified |
| 導入は Level 1（plan 承認だけ）から Level 5 までの 5 段階。初回は Level 1 を推奨 | official_fact | PlanGate README「段階的導入レベル」 | verified |
| 不変条件の検査は Level 3（+ hooks / validate）から。Level 1 は plan 承認だけ | official_fact | PlanGate README「段階的導入レベル」の表 | verified |
| 「承認」を人の注意に頼ると、改変に気づけない | author_interpretation | 著者の確認待ち | unverified |

## Constraints

- 題材は個人リポジトリ（s977043/PlanGate）の公開情報だけ。会社リポジトリの観測は使わない
- 数値・バージョン番号はスライドに載せない（README は頻繁に更新される）

## Non-goals

- PlanGate の全機能の紹介
- 他のエージェントフレームワークとの優劣の比較

## Success Condition

登壇後、聴衆が次の一文を自分の言葉で説明できること。

> AI に書かせる前に人が計画を承認し、その承認をツールで検査するのが PlanGate。
