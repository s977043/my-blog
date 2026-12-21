# Talk Visual Contract

## Contract Snapshot

- audience: AI コーディングエージェントを業務で使い始めた開発者（仮・著者未確認）
- duration_minutes: 10
- core_thesis: AI にコードを書かせる前に、人が計画を承認する。承認の有無を、人の注意ではなくツールで検査する。

## Base

- design_system: talks/DESIGN.md

## Visual Intent

「書かせる前に止める」流れを、左から右への 5 段の流れと、承認の位置の強調で見せる。

> 承認のゲートが、実装の手前にあることが一目で分かる。

## Audience Environment

- delivery: unknown
- room_size: unknown
- aspect_ratio: 16:9
- notes: 会場未定のため、後方の席でも読める文字サイズを前提にする

## Attention Strategy

- primary_attention: 各スライドで 1 つの語句または 1 つの図
- progressive_disclosure: 5 フェーズの流れ図を 1 段ずつ出す
- density_strategy: 1 枚に箇条書き 3 行まで

## Visual Tone

- 余白を広くとる
- 承認のゲートだけを強調色にする
- 図中は短いラベルだけにする

## Key Visual Metaphors

1. ゲート（承認の手前で止める）
2. 5 段の流れ

## Key Figures

| id | purpose | attention target | build steps |
|---|---|---|---|
| flow | 5 フェーズの型を見せる | 承認のゲート | 5 |

## Selected Slide Families

- Hook: hook
- Evidence: evidence
- Model: progressive-diagram
- Application: application
- Takeaway: takeaway

## Talk-specific Exceptions

- none

## Machine Constraints

```json
{
  "aspectRatio": "16:9",
  "maxColumns": 2,
  "maxBullets": 5,
  "maxCodeLines": 12,
  "minFigureFontPt": 16,
  "requireAttentionTarget": true,
  "requireRenderVerification": true,
  "requireRehearsalVerification": true
}
```

## Validation Intent

- Focus: 各スライドの注目先が 1 つである
- Flow: 課題 → 型 → 検査 → 導入 の順で聞ける
- Hierarchy: 見出しが最も大きく、本文が続く
- Legibility: 後方の席でも読める文字サイズである
- Truthfulness: PlanGate の公開 README と一致している
- Speakability: 8:45 で話し切れる
