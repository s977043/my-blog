# レビュー記録: articles/review-skill-not-to-flag.md（2026-12-09）

## 一次情報の照合

river-review `583cdd50` を参照した。

| 本文の記述 | 出所 |
| --- | --- |
| 調査用の項目がマスクを通っていなかった。指摘を受けて格納時点で直した | PR #1529 のレビューコメントと対応コメント、`src/lib/review-engine.mjs` |
| 確認の問い、実行前ゲート、Non-goals、False-positive guards の引用 | `skills/midstream/logging-observability/SKILL.md`（引用は一部を省略・改行） |
| fixtures 04/05 と期待結果 | 同 Skill の `fixtures/` `golden/` |
| 評価設定が読むファイル、`{{diff}}` の不在、05 の判定方法 | 同 Skill の `eval/promptfoo.yaml` `prompt/system.md` `prompt/user.md` |
| `.river/rules.md` の扱いと `setup-team` | `skills/agent-skills/river-review/SKILL.md`、`commands/setup-team.md` |

## 未確認

- promptfoo の評価は実行していない（設定とファイルの読解のみ）
- Plugin の手順は Claude Code 上で実行していない

## 内容レビュー（Codex、読み取り専用）

| 指摘 | 対応 |
| --- | --- |
| 評価節が「実行して失敗した」と読める。`{{diff}}` もない | 反映 |
| 図が「残れば指摘」と読め、右端が切れている | 反映して PNG を再生成し目視した |
| 動作確認は `/river-review:review-local` を案内すべき | 不採用。`.river/rules.md` を基準として扱うと定義にあるのは `river-review` Skill |
| 任意（言い回し、期待結果の説明） | 反映 |

note 版の初稿で受けた Codex / agy のレビューは、媒体変更で本文を書き直したため引き継がない。Zenn 版は agy の日本語レビューを実施していない。

## 公開前の確認事項

- タイトルは 2026-12-09 に著者が確認した（仮タイトルのまま）
- river-review #3001（Draft・未マージ）は本文で触れず、リンクもしていない
- 評価設定のずれは River Review 側の課題。公開前に直した場合は、本文の時点表記と合わせて見直す
- 公開時に `river-review-core-design` / `river-review-judgment-placement` から本記事へ張り返す
