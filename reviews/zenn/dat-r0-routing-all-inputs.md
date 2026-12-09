# レビュー記録: dat-r0-routing-all-inputs

- 対象: `articles/dat-r0-routing-all-inputs.md`
- Plan: `article_seeds/dat-routing/2026-12-09-r0-routing-all-inputs.md` (zenn/dat-r0-routing-all-inputs)
- 実施日: 2026-12-09

## 一次情報の照合（DAT `d93189f`）

| 本文の記述 | 出所 |
| --- | --- |
| R0 の3条件 | `policies/routing/R0_dynamic.yaml` |
| 上から最初の一致、一致なしは選択保留 | `skills/dat-select/SKILL.md`、`docs/ARCHITECTURE.md` |
| Project Binding の `defaultTopology` | `docs/ARCHITECTURE.md` |
| 上限 T2・3体 | `policies/escalation/E0_default.yaml` |
| 順序の意図は不明、#277 で既出 | `docs/ARCHITECTURE.md`、`docs/rfc/R0_FINITE_STATE_VERIFICATION_POC.md` |

## 実行した確認

`git archive` で `d93189f` の対象ファイルを作業用ディレクトリへ展開し、Python 3.14.7 と `requirements-ci.txt` で実行した。

- `audit_routing_states.py`: 24状態、T0=6 / T1=3 / T2=6 / 一致なし=9、反例2件
- `test_audit_routing_states.py`: 8件成功
- 本文の並べ替えコード: 差分2行

記事の手順の `git clone` から通した実行はしていない。

## 内容レビュー（Codex）

必須5件（範囲の言い過ぎ、`dat-select` の責務と順序の書き方、`existingEvidence` の基準、Project Binding の除外、#277 が既出であること）と任意の指摘を反映した。

## 重複

`riskmap-first-match-shadow` とは first-match の順序問題が共通する。対象（DAT の構成選択）と方法（入力前の全列挙と保留の件数）が違うことを本文末で示し、相互の使い分けをリンクした。公開時はリンク先からの張り返しが必要。

## 未実施

- タイトルの著者確認
- 日本語の追加レビュー（note 版の指摘の傾向は反映）
- Zenn のプレビュー表示、スマホ実機の表示
