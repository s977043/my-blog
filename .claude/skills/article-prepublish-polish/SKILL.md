---
name: article-prepublish-polish
description: 公開前の記事を、複数の仮想ペルソナレビュー→編集部エージェントの改善→デザインUXとAntigravity日本語レビューの3ループ→校正チームの校正→ペルソナへの価値ヒアリングで仕上げる。校正だけの実行もできる。「公開前の仕上げ」「記事を校正して」「ペルソナレビューして改善」「AIっぽい言い回しを直して3ループ」「この記事の価値を聞いて」で使う。会社公式（PRONI-）記事は対象外。
---

# article-prepublish-polish

公開前の仕上げ手順。順序制御は Workflow が持つので、手で順番を再現しない。

`/review-improve-loop`（事実精度・構成の反復改善と publish-readiness の記録）や `note-finalize`（公開可否の判定）の代わりではない。読者の反応と日本語・UX を仕上げる段階で使う。note 記事での `note-finalize` / `note-thesis-review-loop` との順序は `CLAUDE.md` §note 記事の最終化まわり を正とする（ここには書かない）。

## 起動

```
Workflow({ name: "article-prepublish-polish", args: { article: "articles/<slug>.md" } })
```

| 引数 | 既定 | 内容 |
|---|---|---|
| `article` | 必須 | `articles/<slug>.md` / `articles_note/new/<slug>.md` / `Qiita/public/<slug>.md` |
| `mode` | `full` | `proofread` にすると、校正・意味の確認・改稿後の通読確認を行う。公開直前や、仕上げの後に本文を直したときに使う |
| `loops` | `3` | デザインUX・日本語レビューの周回数（1〜5） |
| `personas` | 媒体別の2人 | `docs/reader-review/personas.md` の ID、または人物像の文の配列（2人以上） |

`args` が渡らず失敗する場合は、Workflow が永続化したスクリプトコピーの `const ARTICLE` にパスを直書きし、`Workflow({ scriptPath: "<永続化パス>" })` で再実行する。

## 流れ

[伝わり方の確認](../../../docs/review/communication-checklist.md) — 通常モードの読者UX確認で参照する。校正のみの場合は対象外。

| 段階 | 担当 | 本文の編集 |
|---|---|---|
| 1. 主張と強調点の抽出 | workflow | しない |
| 2. ペルソナレビュー（並列） | `article-persona-reader` | しない |
| 3. 編集部の改善 | `article-editor` | する |
| 4. ×N: デザインUX確認と Antigravity 日本語確認（並列）→ 改善 | review agent + `article-editor` | 改善のみ |
| 5. 校正: 表記・文法・整合の3人（`article-proofreader`）、表現と言い回しは Antigravity に相談（並列）→ 改善 → 開始時の本文と比べて意味の変化を確認（変化があれば直して再確認）。外部 URL の到達は確認しない | review agent + `article-editor` | 改善のみ |
| 6. 価値ヒアリング | `article-persona-reader` | しない |
| 7. 価値を高めるアクション（最大3件、担当 ai / author） | workflow | しない |
| 8. 記録 | workflow | レビュー成果物のみ |

周回は指摘が少なくても `loops` 回まわす。

## 不変条件

- 中心主張・強調点・書かない範囲（Article Plan）を変えない。変える必要がある指摘は採用せず、著者に確認する
- `published` / `ignorePublish` を変えない。公開済み記事は対象外
- 体験・数値・固有名詞を創作しない
- git 操作、公開、マージ、投稿はしない
- 日本語確認のため、記事本文は Antigravity（外部サービス）に送られる。外部に送れない内容の記事には使わない
- Antigravity が使えないときは別の手段で代替せず、`UNVERIFIED` と記録する

## 完了後

1. 著者確認と通読確認は `docs/content-channel-strategy.md` の共通実行契約を使う。確認待ち・希釈・未検証では自動改善・commitを止め、原因と確認事項を報告する。
2. `status` が `COMPLETE` でなければ、理由（`unverified` / `claimBroken` / `aborted`）をそのまま報告する。`CLAIM_BROKEN` のとき、または `unverified` に `edit-*` か `meaning*` か `readthrough*` があるときは、主張を確認できていない本文が残るので、差分を示し、戻すかを著者に確認するまで commit しない
3. 価値ヒアリングの回答、価値を高めるアクション、著者判断が必要な保留項目を報告する。アクションは自動で反映せず、実施するものを著者に確認する
4. 差分を確認し、`npm run check` を実行する
5. 成果物 `reviews/<media>/<slug>.prepublish.md` は、記事の公開・改善 PR に同梱しない
