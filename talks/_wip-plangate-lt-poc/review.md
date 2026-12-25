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
- notes: 機械検査と、3・4 ページの目視。「承認ゲートを強調色にした図」は 4 ページで満たした。「1 段ずつ出す」は未実装

## Render Verification

- status: UNVERIFIED
- artifact: talks/_wip-plangate-lt-poc/build/render-I5b3sz/deck.pdf（Git 管理外）
- checked_at: 2026-12-16
- method: Marp CLI 4.5.1 で生成した PDF（`--trusted-local-assets`）を、`pdfinfo` で測り、`pdftoppm`（80dpi）で画像化して目視した
- tool_results:
  - `render:talk`: 生成成功。7 ページ、960 x 540 pt（16:9）、169,978 bytes（図の追加前は 3・4 ページが文字のみ）
  - `check:talk`: PASS。WARN は「minFigureFontPt=16 は描画物での検証が必要」の 1 件
  - 図の SVG（`figures/*.svg`）の構造チェックと幾何チェック（`self_check.py` / `verify_geometry.py`）: 指摘 0 件
- figures:
  - `figures/gate-flow.svg`（4 ページ）: 5 段の流れ。承認の箱とゲートだけを強調色にした
  - `figures/approved-set.svg`（3 ページ）: 人が承認した 3 点 → ゲート → 本番コード
  - 図中の文字は、スライド（1280 x 720）上で 24px。PDF（960 x 540 pt）では 18pt で、minFigureFontPt=16 を満たす計算。PDF 上での実測は未実施
  - PNG は Chrome headless で書き出した（図のスキルの `export_png.py` は Python の Playwright がなく使えなかった）。背景は透過
- visual_review_scope: 3・4 ページを 80dpi で目視し、表示の崩れはない（3 ページは見出しの変更後に再確認）。1・2・5・6・7 ページは前回までの目視（50〜80dpi）。実機のブラウザ・フォント・投影環境と、原寸での確認は未実施
- issues:
  - Progressive Disclosure（5 段を 1 段ずつ出す）は未実装。4 ページは完成図を最初から出している
  - 既定テーマのままで、図以外に強調色がない。talks 共通のテーマは未整備（#1090 の計画 5 で検討）
  - 3 ページの枠のラベルと箱の間隔が狭い
  - 図中の文字は skill の presentation ramp（名前 16px）より大きい 24px にした。talks の可読性の契約（16pt 以上）を優先した
  - 2・7 ページは 1 行の文字だけで、画面の大半が空白のまま

## Rehearsal Verification

- status: UNVERIFIED
- run_count: 0
- measured_minutes:
- issues:

## Unverified Claims

- source_verification の PASS は、README との照合を作成者と River Review のローカルレビュー 1 回で行った結果。独立した照合は未実施
- 「承認を人の注意に頼ると改変に気づけない」は著者の解釈で、根拠は未確認
