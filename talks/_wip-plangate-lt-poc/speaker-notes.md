# Speaker Notes

## Talk Contract

- audience: AI コーディングエージェントを業務で使い始めた開発者（仮・著者未確認）
- duration_minutes: 10
- core_thesis: AI にコードを書かせる前に、人が計画を承認する。承認の有無を、人の注意ではなくツールで検査する。

## Notes

### Slide 1

- target_time: 0:30
- say: 「承認なし、コードなし」。AI に実装させる前に、計画を承認する話をします。
- transition: 最初に、皆さんの運用を聞きます。
- describe_visual: タイトルだけが大きく出ている。
- do_not_say: PlanGate の機能一覧

### Slide 2

- target_time: 1:00
- say: AI に実装を任せるとき、実装の前に、何を承認していますか。
- transition: PlanGate の答えは、計画・タスク・受入テストです。
- describe_visual: 問いだけが出ている。
- do_not_say: 他社ツールとの比較

### Slide 3

- target_time: 1:30
- say: PlanGate は、人が承認した計画・タスク・受入テストが揃うまで、AI に本番コードを書かせません。
- transition: その流れは 5 つの段です。
- describe_visual: 承認した計画・タスク・受入テストの 3 点から、ゲートを通って本番コードに進む図。
- do_not_say: バージョン番号や件数

### Slide 4

- target_time: 2:00
- say: 計画、承認、実装、検証、引き継ぎの順に進めます。承認は実装の手前にあります。
- transition: 承認したかどうかは、人の注意に頼りません。
- describe_visual: 5 つの段が左から右に並び、承認と、その後ろのゲートが強調されている。
- do_not_say: 各フェーズの内部手順

### Slide 5

- target_time: 1:30
- say: 計画のないコード編集、承認のない実装、承認後の計画の改変を、hook と CLI で検査できます。ただし hook を配線した場合、導入レベルでは Level 3 以降です。
- transition: 全部を最初から使う必要はありません。
- describe_visual: 3 行の箇条書きが出ている。
- do_not_say: hook の ID や実装の詳細

### Slide 6

- target_time: 1:30
- say: 導入は 5 段階です。最初は Level 1、計画の承認だけから始めます。ツールによる検査は Level 3 からです。
- transition: 最後に一文でまとめます。
- describe_visual: 「Level 1」が強調されている。
- do_not_say: Level 2 以降の詳細

### Slide 7

- target_time: 0:45
- say: 書かせる前に承認し、承認を検査する。これが持ち帰りです。
- transition: なし
- describe_visual: 一文だけが出ている。
- do_not_say: 新しい論点

## Timing

| range | planned | cumulative |
|---|---:|---:|
| Slide 1-2 | 1:30 | 1:30 |
| Slide 3-4 | 3:30 | 5:00 |
| Slide 5-6 | 3:00 | 8:00 |
| Slide 7 | 0:45 | 8:45 |

## Rehearsal

- status: UNVERIFIED
- run_count: 0
- measured_minutes:
- timing_notes:
- transition_notes:
- attention_sync_notes:
- cut_candidates: Slide 5 の 3 つ目、Slide 6 の説明

## Q&A Candidates

- Q: Level 1 だけでも、承認なしの実装は止まりますか
  - A: 止まらない。Level 1 は計画の承認だけで、hook による検査は Level 3（+ hooks / validate）から（README「段階的導入レベル」）
