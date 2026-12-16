# Talk Review

## Contract

- audience: AI コーディングエージェントを業務で使い始めた開発者（仮・著者未確認）
- duration_minutes: 10
- core_thesis: AI にコードを書かせる前に、人が計画を承認する。承認の有無を、人の注意ではなくツールで検査する。

## Verdict

- status: UNVERIFIED
- reviewed_at: 2026-12-16
- summary: #1090 の PoC 用ドラフト。River Review のローカルレビューで「Level 1 でもツールの検査が効くと読める」過剰表現を指摘され、5・6 ページと Takeaways を Level 3 の条件つきに直した。独立レビューは未実施。論旨・聴衆は著者未確認で、レンダリングとリハーサルは未検証。
- source_verification: PASS
- render_verification: UNVERIFIED
- rehearsal_verification: UNVERIFIED

## Persona Findings

| id | persona | priority | location | finding | suggestion |
|---|---|---|---|---|---|

独立したペルソナレビューは未実施。

## Quality Axes

| axis | status | notes |
|---|---|---|
| Focus | UNVERIFIED | 目視未実施 |
| Flow | UNVERIFIED | 通読のみ |
| Hierarchy | UNVERIFIED | 3 ページを目視。見出しと本文の差は出ている。残りは未実施 |
| Legibility | UNVERIFIED | 文字の欠落はない。原寸・投影での可読性は未確認 |
| Truthfulness | UNVERIFIED | README との照合は brief.md の Evidence |
| Speakability | UNVERIFIED | リハーサル未実施 |

## Timing Check

- planned_minutes: 8.75
- measured_minutes:
- slide_count: 7
- overloaded_sections: none
- cut_candidates: Slide 5 の 3 つ目、Slide 6 の説明

## Contract Drift

- core_thesis_changed: false
- audience_changed: false
- duration_changed: false
- takeaways_changed: false
- notes: 新規ドラフトのため比較対象の原本がない

## Visual Contract Compliance

- design_system: talks/DESIGN.md
- attention_target_violations: none
- density_violations: none
- slide_family_violations: none
- exceptions_reviewed: not-applicable
- notes: 機械検査のみ

## Render Verification

- status: UNVERIFIED
- artifact: talks/_wip-plangate-lt-poc/build/render-HPOsk4/deck.pdf（Git 管理外）
- checked_at: 2026-12-16
- method: Marp CLI 4.5.1 で生成した PDF を、`pdfinfo` / `pdftotext` で測り、`pdftoppm`（50dpi）で画像化して 3 ページを目視した
- tool_results:
  - `render:talk`: 生成成功。7 ページ、960 x 540 pt（16:9）、85,647 bytes
  - `pdftotext`: 7 ページすべてで、見出し・本文・箇条書きの文字が欠落なく出ている
  - `check:talk`: PASS。WARN は「minFigureFontPt=16 は描画物での検証が必要」の 1 件
- visual_review_scope: 1・4・5 ページを 50dpi で目視。2・3・6・7 ページは文字抽出のみで、目視していない。実機のブラウザ・フォント・投影環境は未確認
- issues:
  - 4 ページの 5 段の流れは、強調が太字だけの 1 行の文字で、design.md の「承認ゲートを強調色にした図」と「1 段ずつ出す」を満たしていない。Progressive Disclosure も未実装
  - 既定テーマのままで、強調色がない。talks 共通のテーマは未整備（#1090 の計画 5 で検討）
  - 本文の文字は 50dpi の画像では小さく見える。後方の席での可読性は、原寸での確認が必要

## Rehearsal Verification

- status: UNVERIFIED
- run_count: 0
- measured_minutes:
- issues:

## Unverified Claims

- source_verification の PASS は、README との照合を作成者と River Review のローカルレビュー 1 回で行った結果。独立した照合は未実施
- 「承認を人の注意に頼ると改変に気づけない」は著者の解釈で、根拠は未確認
