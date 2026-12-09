# レビュー記録: plangate-review-verify-approve

- 対象: `articles/plangate-review-verify-approve.md`
- Plan: `article_seeds/ai-driven-development/2026-12-09-review-verify-approve.md`
- 実施日: 2026-12-09
- 媒体: note で初稿を作り、同日 Zenn へ変更

## 根拠一覧

| 本文の記述 | 出所 |
| --- | --- |
| 図のはみ出し（320px・288px・490px）と再修正、CI 12件成功、実機・スクリーンリーダー未検証 | PlanGate PR #1692 本文（最終 head `3be0002`） |
| 未マージ | `gh pr view 1692`（state OPEN） |
| C-1〜C-4、C-3 の三値、`approvals/c3.json`、Iron Law（証拠・未実行・逸脱） | PlanGate main `b76c6430` の `core-contract.md` / `ai-driven-development.md` |
| C-2 は高リスク以上、小さな作業は一部を省く | 同 `plugin/plangate/rules/mode-classification.md` |
| 受入基準ごとの PASS / FAIL / WARN、証拠なき PASS の禁止 | 同 `skills/acceptance-review/SKILL.md` |
| 導入コマンド、Hook 強制は導入だけでは有効にならない | 同 `plugin/plangate/README.md` |

## Codex 内容レビュー（Zenn 版、必須5件を反映）

- ゲートの適用条件、V-1 の判定の粒度、送信と到達の混同、範囲外と逸脱の区別: 反映
- 導入コマンド: ブロックは削らず `plangate@plangate` に修正（Plugin を主軸にする方針）

## 日本語・図の確認

- note 版で Antigravity の日本語レビューを実施し反映。Zenn 版の追加分は Antigravity 未実施
- 図は本文の3分類と一致。PNG を目視し欠け・重なりなし。Zenn プレビューでの表示は未確認
- `diagram-design` の export_png は playwright 未導入のため Chrome headless で書き出した

## 公開前の仕上げレビュー（2026-12-09）

仮想ペルソナは A（Claude Code で実装する3年目）、B（5人チームのテックリード）、C（QA/SRE 出身）。

| ループ | 内容 | 主な反映 |
| --- | --- | --- |
| 1 | ペルソナ3人、Antigravity、UX 観点の確認、編集部役サブエージェントが改稿 | 冒頭に3行の例、工程表を日本語主体に、図の適用場面を明記、対象外と未測定を明記 |
| 2 | Antigravity、Zenn CLI プレビュー | 重複と対句の整理、判定基準の文の分割 |
| 3 | Antigravity、図を幅340pxに縮小して目視（文字は読める） | 並列の崩れ、表記ゆれ（受入）、「省かないもの」を「省けないものだ」に変更 |

- Zenn CLI プレビューは画面幅に追従しないため、スマートフォン幅の表の見え方は未確認
- `blockReadsOutsideWorkingDirectories` の設定があると、価値を聞いたサブエージェントが報告した。それ以前の PlanGate のローカル参照（`git -C`）は、この設定の趣旨に反した可能性がある。最後の照合は GitHub API で行った

### この記事に価値はあるか（改稿後の回答）

| ペルソナ | 判定 | 価値 | 弱点 |
| --- | --- | --- | --- |
| A | ある | 「確認しました」への聞き返しと3行がすぐ使える | 中盤の記号と判定条件が多い |
| B | 限定的 | ツールなしで PR テンプレートに入れられる | 手間・効果・チーム運用の実例がない |
| C | 限定的 | 対応と修正完了を実測値で分け、限界も書いている | 基本に近く新しさは小さい。PR リンクがなく数値を追えない |

回答後に、回帰確認を受入基準から分け（例が自分の紹介する規定で WARN になっていた）、PASS の例に修正前の値を足し、C-4 の記録欄を三値の判断に直した。この3点はペルソナの再確認をしていない。

PlanGate 側の確認候補: `rules/working-context.md` の「PASS 判定: evidence は省略可」と、受入確認スキルの「evidence なき PASS の禁止」は読み手に矛盾して見え得る。

## 4観点

- 経験と著者の判断: PR の記録は確認済み。本人の考えの語りは著者確認が必要
- 独自の知見: レビュー・検証・承認と成果物の対応。既存記事のフロー紹介とは分けた
- 結果と限界: 分けて計画する効果は未測定。本文で効果を主張していない
- 読者の持ち帰り: 依頼に3行足す。ツール導入は不要

## 公開前にやること

- [x] タイトルを著者が確認する（2026-12-09、現行案を選択）
- [ ] 本人語り（「省けないものだと考えています」「できたものに合わせた条件になりやすいと考えています」）を著者が確認する
- [ ] PR #1692 の状態を確認し、マージ済みなら該当箇所を直す
- [ ] 本文からリンクした公開記事（`ai-merge-ready-state-machine` ほか）からの張り返し
- [ ] Zenn の表示確認と `published` の切り替え（人間ゲート）
