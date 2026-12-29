---
name: note-article-review
description: note.com記事（articles_note/<state>/<slug>.md、<state>は new/drafts/published）の通常レビュー成果物を生成し、編集可能な状態では指摘を反映するワークフロー。実装・検証・効果がある原稿は先に oss-article-claim-boundary を通す。主題保護型の反復3/5ループは note-thesis-review-loop を使う。drafts は読み取り専用ミラーのためレビューのみ行う。
---

# note-article-review

note.com記事のレビュー → 指摘反映 のライフサイクルを扱うスキル。Zenn向けの `article-review-apply` スキルに対応する note版。

## トリガー

- `/review-note-article <state>/<slug>` コマンド経由（レビュー生成）
- `note-article-reviewer` エージェントから参照
- 本スキルを直接利用する場合

## 正本と前提条件

- 対象記事: `articles_note/<state>/<slug>.md`（`<state>` は `new` / `drafts` / `published`）
- 出力先: `reviews/note/<state>/<slug>.md`
- **構成判断の正本**: `articles_note/guides/note-structure-best-practices.md`
- 品質チェック: `articles_note/checklists/note-article-quality-checklist.md`
- 主張境界の分岐: `references/claim-routing.md`
- 主張境界の Check: `.claude/skills/oss-article-claim-boundary/SKILL.md`
- レビュー生成: `.claude/agents/note-article-reviewer.md`
- レビュー反映: `.claude/agents/note-review-applier.md`
- note状態管理の正本: `articles_note/README.md`
- 媒体役割: `docs/content-channel-strategy.md`
- `origin/main` が最新 (`git fetch origin main`)
- git identity がリポジトリ規約どおり (`mine_take <s977043@users.noreply.github.com>`)

構成ガイドを固定テンプレートとして機械適用しない。記事タイプ・読者・目的を優先する。

## ディレクトリ構成

```text
articles_note/
├── guides/     # 構成判断の正本
├── checklists/ # 品質確認
├── new/        # 未投稿。編集の正
├── drafts/     # note上の下書きミラー
└── published/  # note公開済み記事。修正はnote側へ手動反映

reviews/note/
├── new/
├── drafts/
└── published/
```

## note と Zenn の前提差分

| 項目 | Zenn | note |
|---|---|---|
| Front Matter | 必須 (`published`, `title`, `topics`, `type`, `emoji`) | なし（本文冒頭） |
| 配置 | `articles/<slug>.md` | `articles_note/<state>/<slug>.md` |
| コード | 中心になり得る | 補助的要素 |
| 構成の主眼 | 再現性・技術判断 | 一次体験・背景・読者体験 |
| 表現 | Markdown / Zenn記法 | JTFスタイル・スマホ可読性 |
| 公開判定 | `published: true` | ディレクトリ (`published/`) |
| 公開済み修正 | release/zennへ反映 | note管理画面で手動反映 |

## 状態別の扱い

状態ごとの可否はこの節を正とする（規約の正本は `AGENTS.md` §記事の状態（note固有））。他の節はこの節を前提に手順だけを書く。

- **`new/`**: 未投稿。本文反映・編集が自由
- **`drafts/`**: noteエクスポートから再生成される**読み取り専用ミラー**。レビュー生成は可（成果物は `reviews/note/drafts/<slug>.md` のみ）、**指摘反映は不可**
- **`published/`**: note公開済み。ローカルで修正提案を作る場合は ⚠️ 公開済み記事 バナー必須。マージ後はnote管理画面へ手動反映する

**`drafts/` を反映対象に渡されたら停止する。** レビュー生成でも反映でも `articles_note/drafts/**` をEditしない。`note-review-applier` に記事編集をさせず、commit / push / 反映PRを作らず、本文反映成果物も作らない。停止したうえで次を案内する。

- 対応する `new/` の編集正本が存在する: 反映対象をその `new/` へ切り替えて明示的にレビューし直す
- 対応する `new/` がない: note管理画面で修正し、次回バックアップで同期する

## レビュー生成フェーズ

[伝わり方の確認](../../../docs/review/communication-checklist.md) — 手順4の依頼に参照先を含め、記事タイプに合う問いだけ使う。

### 1. ブランチ作成

```bash
git fetch origin main
git switch -c docs/review-note-<slug> origin/main
```

### 2. 出力先準備

```bash
mkdir -p reviews/note/<state>
```

### 3. 記事タイプ判定

`articles_note/<state>/<slug>.md` を読み、主タイプを判定する。

- オピニオン / 考察
- 体験 / 振り返り
- 解説 / ハウツー
- 混合


### 3b. 主張境界の要否

`references/claim-routing.md` で `claim_boundary` を判定する。Planのフラグと本文を照合し、**どちらかが `required` の条件を満たせば実施する**。Planが `not_required` でも本文に該当主張があれば実施し、ずれを記録する。未記入の旧Planは本文から判定する。

- `required`: 3ペルソナの前に `oss-article-claim-boundary` を Read し、Check を適用する。結果をレビュー成果物の先頭に残す。記事本文は変更しない
- `not_required`: 境界スキルは読まない。エッセイ、表紙、構成だけの確認はこちら

### 4. 3ペルソナレビュー

`note-article-reviewer` に委譲する。エージェント自身が次を読むため、同じ構成ルールをここで重複定義しない。

- `articles_note/guides/note-structure-best-practices.md`
- `articles_note/checklists/note-article-quality-checklist.md`

レビュー観点:

- noteディレクター
- note編集者
- 記事タイプに応じた想定読者
- 事実・リンク・数値の確認
- H2が論点カタログになっていないか、上位の読者軸へ束ねられるか
- 専門語の初出説明と、2回目以降の説明重複
- 同じLoop / 図 / 主張の再掲
- 終盤が複数の結論や次テーマに分散していないか

レビューは2段階で行う。

1. **内容・構造Pass**: 中心主張、事実、根拠、読者導線を確認
2. **密度・削減Pass**: 新しい論点を追加せず、重複説明、用語密度、不要なH2、固有名詞の早すぎる初出、終盤の競合を削れるか確認

問題が少ない記事に件数合わせの指摘を作らない。内容が足りている記事では、追加より圧縮を優先する。指摘0件でも総合評価と未検証事項を残す。

### 5. コミット & PR

```bash
git add reviews/note/<state>/<slug>.md
git commit -m "docs(reviews): add 3-persona note review for <state>/<slug>"
git push -u origin docs/review-note-<slug>
gh pr create --title "docs(reviews): add note review for <state>/<slug>" --body "(レビュー要約)"
```

## 反映フェーズ

### 6. state gate

反映前に `<state>` を確認する。

- `new` → 続行
- `published` → 続行。ただし公開済みバナー + note管理画面への手動反映が必須
- **`drafts` → ここで停止する**（「状態別の扱い」のとおり、以降の手順 7〜10 を実行しない）

### 7. 採否分類

`new/` / `published/` のみ、**`note-review-applier`** を使用する。Zenn版 `review-applier` は使わない。

- 採用: 誤字脱字、明白な表記揺れ、JTFスタイル、壊れたリンクなど客観修正
- 保留: タイトル/リード、構成変更、追記、トーンなど著者判断が必要なもの
- 却下: 事実誤認、コンテキスト違い、Zenn固有観点の誤混入
- 境界指摘の採用は `references/claim-routing.md` の最小差分だけ。母数がない件数から率を足す、未実装宣言を消す、原典の部品表を根拠に足す、は却下

### 8. 採用分の反映

- 対象: `articles_note/new/<slug>.md` または `articles_note/published/<slug>.md`
- 最小差分でEdit
- `reviews/note/**` は記録として変更しない

### 9. 検証

- Markdown見出し階層
- 段落・改行のリズム
- JTFスタイル
- 記事タイプに応じた中心主張の一貫性
- `published/` の場合、note管理画面での手動反映が必要とPRに明記したか

### 10. コミット & PR

```bash
git add articles_note/<state>/<slug>.md
git commit -m "docs(articles_note): apply review feedback to <state>/<slug>"
gh pr create --title "docs(articles_note): apply note review feedback to <state>/<slug>" --body "$(採否一覧テンプレート)"
```

`published/` 記事の場合、PR本文冒頭に必ず次を含める。

```markdown
> ⚠️ **公開済み記事** (`articles_note/published/`)
> 本PRは既にnote.com上で公開されている記事への修正提案を含みます。
> note はインポートで既存記事を上書き更新できないため、マージ後はnote管理画面で手動反映が必要です。
```

## ガードレール

- [ ] `claim_boundary: required` の原稿で、境界 Check を飛ばして3ペルソナに入らない
- [ ] レビュー生成では `articles_note/**/*.md` を変更しない
- [ ] **`articles_note/drafts/**` はレビューのみ。反映しない**（「状態別の扱い」）
- [ ] 反映時は `note-review-applier` を使い、Zenn固有記法を混入させない
- [ ] `published/` の反映PRには ⚠️ バナー必須
- [ ] 自動マージ禁止
- [ ] URL検証失敗をリンク切れと断定しない
- [ ] 構成ガイドを固定テンプレートとして強制しない
- [ ] H2本数を固定値で評価せず、読者が追う軸と見出しの役割重複を見る
- [ ] 用語集を自動追加せず、初出で一度だけ説明する形を優先する
- [ ] 内容レビュー後に「削減だけ」を目的としたPassを行う

## エラー回復

- `drafts/` を反映対象に渡された: 「状態別の扱い」に従って停止し、案内する
- Edit conflict: 該当指摘を保留にして理由を記録
- URL検証失敗: 未検証として扱う
- JTF修正が文意を変えそう: 自動反映せず保留
- ブランチ不一致: commitせず停止

## 成果物

- レビュー: `reviews/note/<state>/<slug>.md`
- 反映: `new/` / `published/` のみ記事差分 + 採否一覧を含むPR

## 参考

- `references/claim-routing.md`
- `.claude/skills/oss-article-claim-boundary/SKILL.md`
- `articles_note/README.md`
- `articles_note/guides/note-structure-best-practices.md`
- `articles_note/checklists/note-article-quality-checklist.md`
- `.claude/agents/note-article-reviewer.md`
- `.claude/agents/note-review-applier.md`
- `.claude/agents/article-reviewer.md`（Zenn版との比較用）
