# レビュー記録: articles_note/new/review-comment-to-team-criteria.md（2026-12-09）

## 一次情報の照合

| 本文の記述 | 出所 |
| --- | --- |
| 調査用の項目がマスク処理を通っていなかった。Gemini Code Assist が指摘し、格納する時点で直した | river-review PR #1529 のレビューコメントと対応コメント |
| 5項目の内容（対象、確認の問い、指摘しない条件、扱わない範囲、由来） | `skills/midstream/logging-observability/SKILL.md`（PR #1536 で追加）。5項目への並べ方は記事側の整理 |
| 検出する例と検出しない例がある | 同 Skill の `fixtures/04` `05` |
| 導入コマンドと `.river/rules.md` の作成、読めない場合の停止 | `commands/setup-team.md` |
| `.river/rules.md` はレビュー基準として扱う | `skills/agent-skills/river-review/SKILL.md` |
| `/river-review:<skill-name>` で Skill を呼べる | `pages/guides/plugin/commands-and-skills.md` |

照合した `origin/main`: `583cdd50`。

## 未確認

- 本文の手順を Claude Code 上で実行していない（配布定義とガイドの照合のみ）
- `.river/rules.md` に書いた内容がレビュー結果へ反映される度合い
- 基準を残すことによる指摘数・レビュー時間の変化

## 内容レビュー（Codex、読み取り専用）

必須3件、任意3件。すべて反映した。

- 指摘しない条件を「保存時点で伏せ字」から「既存の経路と同じ処理を通した値を保持して出力」へ
- セットアップの停止条件と、レビューする差分の用意を追記
- 「指摘しない条件」が役立つ理由を同じ実例で説明し、根拠のない一般化を削除
- 任意: 導入の語調、架空例の条件、末尾の行動を修正

## 日本語・図の確認

- agy（本文のみ）: 図を流れの説明の後へ移動、直訳調の言い回しと用語の揺れを修正。定型表現の指摘の一部（締めの問いかけなど）は残した
- 図: PNG（1920×1120）を目視。欠け・重なりなし。用語は本文の5項目と一致。`verify_geometry.py` は指摘0件

## 公開前の差し替え事項

- [river-review PR #3001](https://github.com/s977043/river-review/pull/3001)（head `47bf775`）は 2026-12-09 時点で Draft・未マージ。本文では触れず、リンクもしていない。マージ・公開された場合は「参考」に解説ページ `explanation/architecture-guide` を追加するか判断する
- 参考の Zenn 記事は公開中の既存記事
- 見出し画像は未作成
