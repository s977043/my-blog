# Story Architecture

## Contract Snapshot

- audience: AI コーディングエージェントを業務で使い始めた開発者（仮・著者未確認）
- duration_minutes: 10
- core_thesis: AI にコードを書かせる前に、人が計画を承認する。承認の有無を、人の注意ではなくツールで検査する。
- takeaways: 承認済みの計画が揃うまで書かせない / 承認と改変を hook と CLI で検査できる / Level 1 から始められる

## Narrative Arc

| section | purpose | key message | target time |
|---|---|---|---:|
| Hook | 聞く理由を作る | 承認なし、コードなし | 0:30 |
| Problem | 課題を共有する | 実装の前に、何を承認していますか | 1:00 |
| Experience / Evidence | 事実を置く | 承認済みの計画・タスク・受入テストが揃うまで書かせない | 1:30 |
| Model | 再利用可能な形にする | 計画 → 承認 → 実装 → 検証 → 引き継ぎ | 2:00 |
| Insight | 何に気づいたか | 承認の有無と改変は、hook を配線するとツールで検査できる（Level 3 以降） | 1:30 |
| Application | 明日どう使うか | Level 1（計画の承認だけ）から始め、検査は Level 3 から | 1:30 |
| Takeaway | 一文で持ち帰らせる | 書かせる前に承認し、承認を検査する | 0:45 |

合計 8:45。10 分の枠に対して 1:15 の余白を残す。

## Progressive Disclosure Candidates

1. 5 フェーズの流れ図: 計画 → 承認 → 実装 → 検証 → 引き継ぎ を 1 つずつ順に出す
2. 検査できる 3 つの不変条件を 1 行ずつ出す

## Cut List

1. Insight の 3 つ目の不変条件
2. Application の Level 2 以降の説明
