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

## 公開前の仕上げ（改善3ループ）

仮想ペルソナは、A: チーム導入を考える開発者、B: 懐疑的なテックリード、C: スマホで流し読みする読者。

| ループ | 実施 | 主な反映 |
| --- | --- | --- |
| 1 | ペルソナ3名、編集部エージェント、Antigravity、図の確認 | 重複と言い過ぎの削除、長いコードの折りたたみ、見出し変更、図②の用語を本文に揃える |
| 2 | 編集部エージェント、Antigravity、図の確認 | `strong` の説明を DAT 文書の読み取り例と明示、指示語と係り受けの修正、図①に「根拠」を追加 |
| 3 | 仕上げ校閲、Antigravity | E0 の記述が禁止と読める点、CI で比べる対象（件数から組ごとの結果へ）、冒頭の表現 |

ループ3の校閲では、診断の再実行で24通り、内訳、反例2件が一致した（テスト8件は再実行していない）。

## ペルソナに聞いた価値

| ペルソナ | 回答の要旨 | 物足りない点 |
| --- | --- | --- |
| A | 価値あり。ルール案を出す前に、一致なしの件数と軽い構成に落ちる反例を出す検査の型が持ち帰れる。DAT を使う理由にはまだならない | 自分のルールに当てる汎用コードがない |
| B | 価値あり（小粒だが堅実）。数で示せることと、直す前に意図を確認する手順が持ち帰れる。未検証の範囲の明記が信用できる | Skill が同じ判定をするかは未確認 |
| C | 価値あり。単純なルールでも高リスクの単独構成と保留が出ると数で分かる。5手順は DAT なしで使える | 高リスクの扱いについて筆者の暫定の考えがほしい |

物足りない点は3件とも本文に反映していない。汎用コードは長くなる。Skill の判定は実行していないので本文で未確認と明記している。筆者の考えは著者の判断が要る。

## 未実施

- Zenn のプレビュー表示、スマホ実機の表示
