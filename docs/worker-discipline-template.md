# 委託規律テンプレート（my-blog）

このリポジトリでサブエージェント / 外部ワーカーに作業を委託するときの定型。`/orchestrate` などの委託時に **「`docs/worker-discipline-template.md` を読んでから着手すること」の1行を渡せば済む**ようにするためのファイル。

## このファイルの守備範囲（重複回避の方針）

規約の正本は `AGENTS.md`（何が正しいか）、ツール索引と手順は `CLAUDE.md`、経験則は `AGENT_LEARNINGS.md`。**それらを丸写ししない。**

- **実体を置く**: 委託という文脈でしか発生せず、他に単独の置き場が無いもの（worktree セットアップ、完了報告の形式、報告の作法、セッション上限時の指示）
- **1行の索引 + 参照で済ませる**: 既に他ファイルが正本を持つもの（禁止事項、Git 運用、hook の挙動）。ワーカーは 200 行超の `CLAUDE.md` を通読しないので、**「どこに何があるか」と「破ったときに黙って壊れるもの」だけをここに置く**
- 本ファイルと正本が食い違ったら**正本を優先**し、本ファイルを直す

## 委託の種類ごとに読む範囲

編集しない委託に worktree・Git・formatter の節は要らないので、種類ごとに読む節を分ける。

| 委託の種類 | ワーカーが読む節 |
| --- | --- |
| 読み取りだけ（調査・レビュー・監査。ファイルを変更せず、commit も PR も作らない） | §6。完了報告は §5 の 4・5 |
| ファイルを編集する（commit・PR を伴う） | §1〜§7 |
| check スクリプトを新設する | 上に加えて §8 |

- §9 はワーカー向けではない。委託側（オーガナイザー）がセッション終了時に行う
- 読み取りだけの委託が途中で編集を伴うことになったら、編集を始める前に §1〜§7 を読む

---

## 1. worktree セットアップ

main の checkout では作業しない。ワーカーごとに worktree を切る。

```bash
cd <repo-root>
git worktree add <worktree-path> -b <branch> origin/main
cd <worktree-path>
npm ci   # 必須
```

**`npm ci` を省略しない**。`node_modules` が無いと `npm run check` の集約ランナーのうち `list:articles` / `list:books` / `check:qiita` の 3 件が exit 127（コマンド未検出）で落ちる。この 3 件だけが `node_modules` 配下のバイナリ（`zenn-cli` / `@qiita/qiita-cli`）を呼び、残りの check は Node 標準モジュールのみで動く。

ブランチ名は `AGENTS.md` §Git 運用の命名（`docs/<topic>` / `chore/...` / `feat/...`）に従う。

**Workflow を起動している間はメインセッションの作業ディレクトリを動かさない**（動かすと相対パス解決がズレて成果物が 2 箇所に分裂する。`AGENT_LEARNINGS.md` 2026-09-05）。

**委託側へ**: セッションの cwd が my-blog 以外だと、`isolation: "worktree"` の worktree はそのリポジトリ側に作られ、my-blog の worktree へ `cd` しても引き継がれない。その場合は my-blog 側に worktree を作って渡し、その worktree に限って `git -C <絶対パス>` と `npm --prefix` を許可する（`AGENT_LEARNINGS.md` 2026-11-13）。

---

## 2. 触ってはいけない / 注意が要るファイル

正本は `AGENTS.md` §禁止事項 と §記事の状態（note固有）。以下は索引。

| 対象 | 制約 |
|---|---|
| `articles_note/drafts/` | note 実体のミラー。**手編集しない**（次回エクスポート取り込みで上書き再生成される） |
| `articles_note/published/` | 公開済み。反映 PR に ⚠️ バナー必須。マージ後は note 管理画面で手動反映が要る |
| `articles/*.md` の `published: true` | 勝手に変更しない。公開切替は `release/zenn` 経由の別フロー |
| `Qiita/public/.remote/` | qiita-cli 専用キャッシュ。**commit 禁止**（pre-commit hook がブロック） |
| `AGENTS.md` | `<claude-mem-context>` ブロックの混入を pre-commit hook がブロック。`git diff` で確認して `git checkout --` で破棄する |
| `AGENT_LEARNINGS.md` | **追記型**。既存エントリを書き換えず末尾に足す（`AGENT_LEARNINGS.md` §このファイルの位置づけ）。§📇 テーマ別インデックスへの追記は `npm run check:learnings-index` が検証する |
| `docs/article-graph.{json,md}` | 生成物（`article_seeds/` だけを投影する）。`article_seeds/` 配下を追加・変更したら `npm run build:article-graph` で再生成して同じ PR に含める。検証の `check:article-graph` は `npm run check` に含まれる（2026-09-24 #693 では CI でだけ走っていたため、ローカルの check が通っても CI で落ちた） |
| `articles_note/export/` | git 管理下に入れない |
| `.claude/` 配下の既存規約 | ユーザー確認なしに変更しない |

**並列ワーカーがいる場合、委託側は「触ってよいファイル」を明示的に列挙して渡す。** 列挙が無いと共有ファイル（`CLAUDE.md` / `package.json` / `scripts/`）で衝突する。

記事本文を改善させる委託では、**`AGENTS.md` §表現規約の媒体固有セクションを情報源として明示的に渡す**。渡さないとワーカーは主題・論理しか見ず、note の禁止表記（ダッシュ）等が混入する（`AGENT_LEARNINGS.md` 2026-09-03）。

---

## 3. Git 運用の制約

- **main への直 commit は pre-commit hook がブロック**する。必ず作業ブランチで作業する（`scripts/hooks/pre-commit`）
- **`git push --force` を `main` に対して使わない**（`AGENTS.md` §禁止事項）
- **自動マージ禁止**。`gh pr merge` は人間ゲート。ワーカーは PR 作成までで止める
- `git add -A` を使わず**対象ファイルを明示**して stage する（`AGENTS.md` の claude-mem ブロックを巻き込まないため）
- commit の直前に `git branch --show-current` と `git status --short` を確認する（並列セッションのブランチ干渉対策。手順の詳細は `docs/pr-operations.md` §並列セッション耐性）
- push は `gh` の active account が `s977043` でないと pre-push hook がブロックする（`scripts/hooks/pre-push`）。事前に `npm run gh:ensure`
- マージは squash only（`--merge` は GraphQL エラーになる）
- `uncommitted-restore-guard` hook が `git restore` / `git checkout --` を止めたら、`UNCOMMITTED_RESTORE_GUARD_SKIP=1` で迂回しない。自分の生成物だけなら `git stash push -m <理由> -- <paths>` で退避して完了報告に書き、破棄はオーガナイザー経由でユーザーに確認する（2026-10-16、#854 のワーカーが確認なしで迂回）
- worktree 内では、隔離ガードが **`&&` / `;` で連結した git コマンド**と、**本文に `git` という語を含む `gh pr create --body "$(cat <<EOF ...)"`** を拒否することがある。git コマンドは1つずつ分けて実行し、PR 本文は scratchpad のファイルに書いて `gh pr create --body-file <path>` で渡す（2026-09-23 のワーカーで観測）
  - パスに `GitHub` を含むだけで（例: `~/Documents/GitHub/...` 配下の scratchpad）、`for` ループや `>` リダイレクトと組み合わせると同じく拒否されることがある。ループやリダイレクトを使う処理は Python スクリプトへ寄せるか、コマンドを分ける。`gh pr create --body-file <path>` 単体は通る（同日、別ワーカーで観測）
- worktree 内では `gh pr close --delete-branch` が PR を閉じたところで止まり、リモートブランチが残る（本体の checkout が `main` を使用中で、ローカルの main へ切り替えられないため）。ブランチの削除は `git push origin --delete <branch>` を別コマンドで打ち、`git ls-remote --heads origin <branch>` が空であることを確かめる（2026-10-08 の CI probe PR #790 で観測）

---

## 4. PostToolUse の formatter churn

Edit ツールでの編集が **ファイル全体の再整形**（テーブル整形・クォート統一・改行スタイル）を巻き込むことがある既知事象。+13 行の変更が 395 行の diff に埋もれた実例がある（`AGENT_LEARNINGS.md` 2026-07-03）。

**commit 後に必ず次を見る。**

```bash
git diff origin/main...HEAD --stat
```

意図した行数・ファイル数を超えていたら、**commit をやり直す**。`git checkout -- <file>` で revert し、Bash の heredoc か Python スクリプト経由で対象行だけを書き換える（この経路では formatter hook が発火しない）。

「意図した変更だけがある diff」をレビュー可能性の必須条件として扱う。

---

## 5. 完了報告に含める項目

以下を**すべて**入れる。無いものは「未実施」と書く。

1. **head SHA**（`git rev-parse HEAD`）と PR 番号
2. **変更ファイル一覧**
3. **`git diff origin/main...HEAD --stat` の出力**（3 点比較。PR 作成前にも見る）
4. **実行した検証コマンドと exit code**（例: `npm run check` → exit 0）
5. **スコープ外で気づいた問題**（手を出さず 1 行で添える）

報告の分量上限を委託側が指定する（目安 1,000〜1,500 tokens）。コードの再掲は不要で、**load-bearing な差分だけ**引用する。

---

## 6. 報告の作法

- **全称命題（「すべて」「一度も」「全件」）を書くなら、全数を確認してから書く。** サンプリングで全体を断定しない
- **一次情報で裏が取れない主張は断定しない。** 「〜と考えられる」「記録上は特定できていない」など確度に合った表現にする。確認できなかったものは「未確認」と明記する。消去法の**否定側は断定してよい**（根拠が実物にある）が、候補が複数残ったまま 1 つに確定させない（`AGENT_LEARNINGS.md` 2026-09-02）
- **著者の実体験・Plan の Observed・著者の判断は推測で埋めない。** 記録が無ければ空欄のまま残し、完了報告で「著者の確認が必要」と書く（2026-10-01 の #731 引き継ぎで、ワーカーが Observed を推測で書き、著者確認が 1 往復増えた）
- **別々のインシデント・別々の記録を接続して根拠にしない**
- **委託プロンプトの説明文は一次ソースではない。** オーガナイザーの記述は要約なので、必ずファイルを開いて確認してから書く。確認できなかった項目は書かない
- **「現状はこうなっている」という前提説明が誤っていたら、その旨を報告に明記する。** 黙って正しい方に直して進めない。オーガナイザーは誤った前提のまま次の判断（他タスクの委託・ユーザーへの報告）を組み立てているので、訂正が伝わらないと誤りが横へ広がる。2026-09-09 のウェーブでは2件同時に起きた: ①「`articles_note/` は除外リストに入っている」→ 実装は `DOCS_DIR = "docs"` で**走査対象ですらなかった** ②「記録側と比較側の両方を正規化せよ」→ 記録側は `.claude/` 配下にあり、同じ委託文の「`.claude/` に触るな」と衝突していた
- **PR をレビューするときは、ローカルの作業ツリーやローカル `main` ではなく `origin/<branch>` を読む。** ファイルは `git show origin/<branch>:<path>`、差分は `git diff origin/main...origin/<branch>` で見る。ローカルは別ブランチや古い main のことがあり、ブランチ側では直っている点を「未修正」と判定する（2026-09-29: #719 のレビューで外部レビュアーがローカル main を読み、修正済みの3点を NEEDS_CHANGES にした）
- **委託文の指示どうしが衝突していたら、境界（触ってよい範囲）を優先し、衝突と採った方針を報告に書く。** 目的を満たすために境界を越えない。越える必要があると判断したら、実行せず報告して指示を仰ぐ
- **lint / チェッカーの WARN を「全部消すべき指摘」として扱わない。** 検出結果を「直す / 意図的で残す / チェッカーの誤検出」に**先に分類**し、分類結果を報告に書く。全件を機械的に潰すと、強調・リズム・定義句のような意図的な表現まで壊れる（2026-09-10: 記事の語尾を28件すべて敬体化して単調になり、外部レビューで指摘されて戻す作業が発生した。次の記事では先に分類し、副作用を 1/5 に抑えられた）。残す判断をしたものは**なぜ残すか**を報告に書く
- **副作用が測れる変更は、前後を測って報告に載せる。** 「直した」だけでは、直しすぎたかどうかを受け手が判断できない
- **指示ファイルの移設・重複削除は、削った行ごとに移設先との対応表（旧 → 新、または「意図的に追加・削除」）を報告に載せる。** 縮めるときに「直前すべて」「必ず」「禁止」のような条件語が落ちやすい。毎回効かせる安全策を、必要なときにしか読まれない文書へ移すと効く時点も遅くなる（2026-10-26、#905 で gh アカウント確認が「hook が補正しない経路に限る」へ弱まり、敵対的レビューで戻した）
- **scratchpad に一時ファイルを書くときは、名前にタスクや PR 番号を入れる**（例: `pr903-body.md`）。同じウェーブのワーカーは scratchpad を共有しているので、`body.md` のような名前だと互いに上書きする（2026-10-26、#903 と #905 のワーカーで観測）
- 「特定せよ」と読める指示でも、特定できなければ**「特定できる範囲を明示する」**に読み替えて返す
- **委託プロンプトに書かれた数値は未検証の伝聞として扱う。** 記事・PR 本文・コミットメッセージに載せる前に、必ず自分でコマンドを実行して数え直し、**そのコマンドと出力を報告に含める**。訂正するときも同じで、「事前調査の訂正です」と書いた値が実測と合っていないことがある（オーガナイザーが `17 ケース`、ワーカーが `16 ケース` へ訂正、実測は 19 ケースラベル / 59 アサーション、という 3 段階の誤伝播が公開記事の直前まで残った実例がある）。数え方が複数ありうる対象（ケース数とアサーション数など）は、**どちらをどう数えたかをコマンドで示す**

  ```bash
  bash scripts/test-cleanup-pr-worktree.sh | grep -oE "case[0-9]+[a-z]*" | sort -u | wc -l   # ケースラベル数
  bash scripts/test-cleanup-pr-worktree.sh | grep -c "^PASS:"                                # アサーション数
  ```

  数値そのものが合っていても「何を数えた数値か」は言い換えの過程でずれる（`AGENT_LEARNINGS.md` 2026-09-03「レビューループは数値の『単位』を保存しない」）。単位と分母もコマンド出力で裏を取る

---

## 7. セッション上限に当たったとき

- **成果を commit だけして、状態を報告する。** worktree の部分成果は残るので、破棄して作り直さない
- 報告には head SHA、どこまで終わったか、次に何をすればよいかを書く
- 中途半端な状態でも push / PR 作成まで進めるかは委託側の指示に従う（指示が無ければ commit で止める）

---

## 8. 新設スクリプトには self-test を同梱し、CI にも繋ぐ

新設・大幅変更する check スクリプトには、**想定 PASS / 想定 FAIL の fixture を用いた self-test を同一 PR に同梱**する（`AGENT_LEARNINGS.md` 2026-07-03。ガード自体の初版バグが #391/#393、#417 で実際に発生した）。

このリポジトリの規約:

- 実装は `scripts/<name>.js` に `--self-test` フラグを生やす（既存の全 self-test がこの形。fixture は `scripts/fixtures/<name>/` に置く）
- `package.json` に `check:<name>` と `test:<name>`（= `node scripts/<name>.js --self-test`）の 2 本を足す
- `check:<name>` を `npm run check` の集約ランナーの `checks` リストに足す
  - 例外: 自己改善 PR（`/self-improve`）では `npm run check` への組み込みは `docs/agent-growth-harness.md` §4 の承認事項。承認後に別 PR で足す

**ただし集約ランナーに足すのは「読むだけの検査」に限る。** ファイルを削除・変更する運用スクリプト
（`cleanup:pr` / `publish:qiita` など）は `npm run check` に入れない。CI が副作用付きの操作を実行して
しまう。この種のスクリプトは bash でもよく（`scripts/cleanup-pr-worktree.sh` / `scripts/check-pr-staleness.sh`
が実例）、self-test を別ファイルへ切り出して `test:<name>` から `exec` する形も既存にある。
その場合も **self-test を `.github/workflows/ci.yml` へ繋ぐことは必須**。
- **`test:<name>` を `.github/workflows/ci.yml` の self-test ステップに足す**

**最後の 1 手を忘れない。** script を書いても CI に wire されていなければガードは効かない（`AGENT_LEARNINGS.md` 2026-06-07）。2026-09-06 に未接続の self-test 9 件が一括発覚している（PR #606）。

---

## 9. セッション終了時に detached worktree を掃除する

`npm run cleanup:pr` は、**gitignore 対象ファイル（`node_modules` など）が残っている worktree の
ディレクトリを削除しない**。ブランチだけ外して detached HEAD の worktree として残す。安全側として
正しい挙動だが、ワーカーを回すほど worktree が溜まる（実測: 1 セッションで 3 件残り、手で掃除した）。

セッションを終える前に一括で掃除する。**未コミット変更がある worktree は消さない**のが必須条件。

```bash
# 1. 一覧を見る（detached と表示されるものが掃除候補）
git worktree list

# 2. 候補ごとに未コミット変更の有無を確認する（0 行なら消してよい）
git -C <worktree-path> status --porcelain

# 3. 0 行だったものだけ削除する
git worktree remove --force <worktree-path>

# 4. 参照が消えた分を整理する
git worktree prune
git worktree list
```

`status --porcelain` が 1 行でも出たら**消さない**。中身を確認し、必要ならブランチを切って commit
するか、`git stash push -u -m "<sentinel>"` で退避してから判断する（`docs/pr-operations.md` §並列セッション耐性）。
`--force` が要るのは gitignore 対象ファイルが残っているためで、**未コミット変更を握り潰す許可ではない**。
判定を飛ばして `--force` を打たない。

掃除は `git worktree list` が期待どおりになるまで確認する（`docs/pr-operations.md` §セッション終了時のチェックリスト
の stash / ブランチ / open PR の確認と合わせて実施する）。

---

## 委託プロンプトに貼る定型ブロック

```markdown
## 規律

`docs/worker-discipline-template.md` を読んでから着手すること。特に §4（formatter churn）と §6（報告の作法）は必ず守る。

- worktree: `<path>` / ブランチ: `<branch>` / `npm ci` 済みで作業する
- 触ってよいファイル: `<列挙>`。それ以外は変更しない
- 一次ソース: `<ファイルパスの列挙>`（この委託文は要約なので、必ず原典で確認する）
- 検証: `npm run check` が exit 0 のままであること
- `git push` / `gh pr create` は<許可 or 禁止>。`gh pr merge` と force-push は禁止
- 完了報告は §5 の 5 項目を <N> tokens 以内で
```

読み取りだけの委託（調査・レビュー・監査）にはこちらを貼る。

```markdown
## 規律

`docs/worker-discipline-template.md` の §6（報告の作法）を読んでから着手すること。他の節は編集する委託向けなので読まなくてよい。

- ファイルの作成・編集と、git の状態を変える操作はしない
- 一次ソース: `<ファイルパスの列挙>`（この委託文は要約なので、必ず原典で確認する）
- 完了報告は、実行した確認コマンド・スコープ外で気づいた問題・確認できなかったことを <N> tokens 以内で
```
