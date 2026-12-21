---
description: note.com記事を3ペルソナでレビューし、reviews/note/<state>/<slug>.md を生成してPRを作成する
argument-hint: <state>/<slug> （例: published/n3aae6b5467b9、drafts/n17c899de2a4e、new/ai_agent_operations_opinion_note）
---

# /review-note-article

指定した note.com 記事を3ペルソナ視点でレビューし、`reviews/note/<state>/<slug>.md` を生成してPRを作成する。レビュー生成では記事本文を変更しない。

初稿は未追跡のまま、またはベースブランチにマージ済みの状態で実行する。記事本文のPRはこのレビューPRとは別に作る。

## 引数

- `$1` = `<state>/<slug>` 形式（`new` / `drafts` / `published`）

## 手順

### 1. 引数検証 & 重複PR確認

```bash
test -f articles_note/$1.md || { echo "記事が存在しません: articles_note/$1.md"; exit 1; }
STATE=$(dirname $1)
SLUG=$(basename $1)
case "$STATE" in new|drafts|published) ;; *) echo "state は new|drafts|published のいずれか: $STATE"; exit 1;; esac

gh pr list --state open --head "docs/review-note-$SLUG" --json number,title,headRefName
```

同じレビュー用ブランチをheadに持つopen PRがあれば作成せず報告して終了。

新規記事か対象外（ゲート導入前の原稿／改訂）かを `docs/article-lifecycle-contract.md` の「4. Article Planの記録・PR作成ゲート」の適用範囲で判定する。`drafts/`・`published/` は対象外とする。以降のPlan手順は新規記事だけに適用する。新規記事では、レビュー時点で該当 Plan が存在することを確認する。ブランチ作成はPlanの完成前でも行ってよい。

```bash
# new/ の新規記事の判定: 1行目が空（origin/main に無い）か、2行目の導入日以降なら新規記事。
# 3行目に R 行が出たら、その移動元パスで1行目を再実行し、移動元の追加日が導入日以降なら新規記事（媒体をまたぐ移動は新規記事）
# 未コミットのリネームは npm run check:article-plan で確認する
git log origin/main --follow --diff-filter=A --format=%cs -- articles_note/$1.md | tail -1
git log -S "Article Planの記録・PR作成ゲート" --format=%cs origin/main -- docs/article-lifecycle-contract.md | tail -1
git diff -M80% --name-status origin/main...HEAD | grep -F "articles_note/$1.md"
```

```bash
# 新規記事のときだけ実行
SEED_PATH=$(git grep --untracked -lE "^## (Draft|Approved) Article Plan: note/$SLUG$" -- article_seeds)
echo "$SEED_PATH"
```

0件なら停止し、`Plan未検出: note/$SLUG（検索コマンドと結果）` を報告する。2件以上なら候補のパスを報告して停止する。

### 2. main同期 & ブランチ作成

```bash
git checkout main && git pull origin main
git checkout -b docs/review-note-$SLUG
git branch --show-current
```

期待ブランチ `docs/review-note-$SLUG` と不一致なら **commitを作らず停止**する。

### 3. 出力先準備

```bash
mkdir -p reviews/note/$STATE
```

### 4. `note-article-reviewer` に委譲

委譲前に `node scripts/check-article-author-intent.js "articles_note/$1.md"` を実行し、`docs/content-channel-strategy.md`「ホスト共通の実行契約」に従う。確認待ち・判定不能では主題レビューの委譲を止め、著者の確認後に再判定する。

- `articles_note/$1.md` を読み、記事タイプを判定する
- `articles_note/guides/note-structure-best-practices.md` を必ず読む
- `articles_note/checklists/note-article-quality-checklist.md` を参照する
- 価値の先出し、見出し、具体性、実際に存在する気づき/限界、読後価値、スマホ可読性を記事タイプに応じて確認する
- H2が論点一覧になっていないか、同じ役割のテーマを上位の読者軸へ束ねられないか確認する
- 専門語は初出説明の有無だけでなく、2回目以降の括弧説明が重複していないか確認する
- 内容・事実レビューのあと、新しい論点を追加せず「重複 / 用語密度 / 見出し / Loop / 終盤」を削るPassを行う
- 3ペルソナ（noteディレクター / note編集者 / 想定読者）でレビューする
- `reviews/note/$1.md` を生成する
- 初稿レビューでは `Draft Article Plan` を基準に主張のずれと不足情報を確認する。「初稿後の著者回答」があれば、正本の比較基準の優先順に従う
- JTFスタイル違反は同種を統合する
- 固定テンプレートとして構成を強制しない
- 問題がなければ指摘0件を許容する

状態の意味もレビュー成果物へ反映する。

- `new`: 編集正本
- `drafts`: 読み取り専用ミラー。レビューのみで、後続の本文反映は禁止
- `published`: 公開済み。後続の本文修正はnote管理画面への手動反映が必要

### 5. PR作成ゲートの確認 & コミット

新規記事では、コミット前に同節の作成ゲートを確認する。不足があればコミットもPR作成もせず、不足項目と `SEED_PATH` を報告する。

Bash の呼び出し間でシェル変数は残らないため、`SLUG`・`SEED_PATH` はこのブロックで再計算する。対象Planがベースブランチにない場合は、このコミットへ該当Seedも含める。Planがベースブランチにあっても、初稿後の著者回答を追記したSeedは含める。ただし含めるのは回答の節への追記だけで、Plan本体の書き換えや別Planの変更があれば止めて報告する。`PRONI-` の記事は、伏せ字の確認（`proni-official-precheck`）を済ませてから著者が stage する。Planが未追跡・未コミットのままならPRゲートを通過したとみなさない。対象外のときは、`# 新規記事のみ` の行から次の空行までを実行しない。

```bash
SLUG=$(basename $1)
# 新規記事のみ
SEED_PATH=$(git grep --untracked -lE "^## (Draft|Approved) Article Plan: note/$SLUG$" -- article_seeds)
: "${SEED_PATH:?Plan未検出: note/$SLUG}"
[ "$(printf '%s\n' "$SEED_PATH" | wc -l)" -eq 1 ] || { echo "Plan候補が複数: $SEED_PATH"; exit 1; }
git grep -qE "^## (Draft|Approved) Article Plan: note/$SLUG$" origin/main -- "$SEED_PATH" || git add "$SEED_PATH"
# 初稿後の著者回答を追記した場合。回答の節への追記以外の差分や PRONI- の記事なら止める
git diff --quiet HEAD -- "$SEED_PATH" || { node scripts/check-article-author-intent.js --answer-diff "articles_note/$1.md" && git add "$SEED_PATH"; } || exit 1

git add reviews/note/$1.md
git commit -m "docs(reviews): add 3-persona note review for $1"
```

### 6. push & PR作成

PR本文のPlan行は同節の書式に従う。`PLAN_LINE` は、新規記事なら再計算した `SEED_PATH` から作り、対象外のときだけ対象外の行を明示的に代入する。

```bash
STATE=$(dirname $1)
SLUG=$(basename $1)

# 新規記事: Plan を再計算する（見つからなければ止まる）
SEED_PATH=$(git grep --untracked -lE "^## (Draft|Approved) Article Plan: note/$SLUG$" -- article_seeds)
[ "$(printf '%s\n' "$SEED_PATH" | wc -l)" -eq 1 ] || { echo "Plan候補が複数: $SEED_PATH"; exit 1; }
PLAN_LINE="Plan: ${SEED_PATH:?Plan未検出: note/$SLUG} (note/$SLUG)"
# 対象外（ゲート導入前の原稿／改訂、drafts/・published/）のときだけ、上の3行の代わりに次を使う
# PLAN_LINE="Plan: 対象外（ゲート導入前の原稿／改訂） (note/$SLUG)"

test "$(gh api user --jq .login)" = "s977043" || gh auth switch --hostname github.com --user s977043
test "$(gh api user --jq .login)" = "s977043" || { echo "GitHub active account を s977043 に切り替えられませんでした"; exit 1; }

git push -u origin docs/review-note-$SLUG

STATE_NOTICE=""
if [ "$STATE" = "published" ]; then
  STATE_NOTICE=$'\n\n> ⚠️ **公開済み記事のレビュー**\n> 本PRはレビュー成果物のみを追加します。将来本文へ反映する場合、note管理画面での手動反映が必要です。'
elif [ "$STATE" = "drafts" ]; then
  STATE_NOTICE=$'\n\n> ℹ️ **drafts は読み取り専用ミラー**\n> レビューは可能ですが、`articles_note/drafts/` の本文には反映しません。対応する `new/` 正本またはnote管理画面で修正します。'
fi

gh pr create \
  --title "docs(reviews): add note review for $1" \
  --body "$(printf 'note.com記事の3ペルソナレビューを生成しました。\n\nTarget: articles_note/%s.md\nOutput: reviews/note/%s.md\nState: %s\n%s\n\nnote構成ガイド・記事タイプ・JTFスタイル・note内発見性・スマホ可読性を重点観点としてレビューしています。%s' "$1" "$1" "$STATE" "$PLAN_LINE" "$STATE_NOTICE")"
```

### 7. 結果報告

- PR URL
- 記事タイプ判定
- 指摘件数
- state
- `drafts` は反映禁止、`published` は手動反映が必要という追加注意

## ガードレール

- 既存 `reviews/note/$1.md` を上書きする場合は差分を提示して確認
- 記事本文 (`articles_note/$1.md`) は変更しない
- `drafts/` をレビューした後に本文反映を自動続行しない
- 自動マージ禁止
- GitHub active accountは `gh api user` で確認する
- 構成ガイドを固定テンプレートとして強制しない
- H2の本数を固定値で評価しない。読者が追う思考軸と見出しの役割重複で判断する
- 用語集セクションを自動追加しない。初出の一言説明で解決できるかを先に見る

## 次の一手（反映）

レビューPRと反映PRは分ける。レビュー成果物と本文修正は独立した意思決定で、レビューの誤りを反映前に止められ、PR単位で変更責任を追えるため。状態管理の正本は `articles_note/README.md` と `.claude/skills/note-article-review/SKILL.md`。

- `drafts`: レビューPRの作成で終了する。`--auto-apply` が指定されていても無視し、本文反映へ進まない。案内:

  ```text
  articles_note/drafts/ はnoteエクスポートから再生成される読み取り専用ミラーです。
  レビューは完了しましたが、本文反映は行いません。
  対応する articles_note/new/ の編集正本があればそちらを対象にし、なければnote管理画面で修正してください。
  ```

- `new` / `published`: レビューPRのレビューとマージはユーザーが判断する（Human Gate）。既定では自動続行しない。案内: 「レビューPRをマージ後、`/apply-review-note <state>/<slug>` を実行してください」
- ユーザーが `--auto-apply` を明示した場合のみ、`new` / `published` でレビューPRのマージを確認してから `/apply-review-note $1` へ続行してよい（非推奨）
  - `published` は `--auto-apply` 指定時も、公開済み記事の修正であることを追加確認する
  - マージとnote側への反映は自動化しない
- レビュー成果物のマージ前に記事本文を触らない
