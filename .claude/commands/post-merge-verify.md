---
description: PR マージ後の事後検証を一括実行する（live URL 反映 / drift / 後片付け）
argument-hint: <merged-pr-number> または <article-slug>（platform 自動判定）
---

# /post-merge-verify

PR マージ直後に実施する事後検証ルーチン。AGENT_LEARNINGS で繰り返し発生する事故クラス（公開反映の見落とし / 後片付け忘れ / .remote 巻き戻り）の検知用。

## 手順

1. **引数の解釈**
   - 数字なら PR 番号として `gh pr view <n>` で title / merged 状態を取得
   - 文字列なら article slug として扱い、`articles/<slug>.md` `Qiita/public/<slug>.md` `articles_note/*/<slug>.md` のいずれかから platform を推定

2. **origin/main の取得 + 後片付け**
   ```bash
   git fetch origin main                   # マージ後の内容は origin/main を見る（worktree では main へ切り替えられない）
   git status --short
   git stash list                          # セッション残置の確認
   ```

   手順 4 の `check:zenn-pace` は HEAD の履歴を読む。HEAD がマージ後の main を含まないとき（worktree の作業ブランチなど）は、作業ツリーが clean なことを確かめて `git switch --detach origin/main` してから手順 4 を実行する。

   ブランチの削除は検証から分離し、明示的に依頼された場合だけ行う。

3. **live URL 反映確認（platform ごと）**
   - **Zenn**: 公開済み記事の場合
     ```bash
     curl -s -o /dev/null -w "%{http_code}\n" "https://zenn.dev/minewo/articles/<slug>"
     curl -s "https://zenn.dev/minewo/articles/<slug>" | grep -oE 'property="og:title" content="[^"]*"' | head -1
     ```
     200 + og:title が記事タイトルと一致すれば OK
   - **Qiita**: id が frontmatter にあれば
     ```bash
     curl -s -o /dev/null -w "%{http_code}\n" "https://qiita.com/mine_take/items/<id>"
     ```
   - **note**: 公開後の URL を引数 / ユーザー入力から取得
     ```bash
     curl -s -o /dev/null -w "%{http_code}\n" "https://note.com/mine_unilabo/n/<guid>"
     ```

4. **drift / 後続事故クラス検知**
   ```bash
   npm run check:qiita-drift           # Qiita 系を触った場合
   npm run check:zenn-pace             # Zenn 公開系を触った場合
   ```

5. **release/zenn ↔ main 同期度**（Zenn 系のとき）
   ```bash
   git fetch origin main release/zenn
   git diff origin/release/zenn..origin/main --stat -- articles/ books/
   ```
   差分が想定外なら申し送り

6. **publish-queue 反映の要否**
   - 新規公開なら `docs/publish-queue.md` の Done セクションへ追加候補（実体験 URL 必須）
   - Queue 行を Done へ移すなら別 PR で（マージ済 PR と束ねない）

7. **公開後の振り返り**
   - 更新記事では HTTP 200 だけで反映済みとしない。変更した見出しやリンクを公開ページと照合し、URL・確認日時（JST）・一致箇所を記録する。取得できない場合は未確認、旧版なら未反映とする。
   - Zenn は release/zenn、note は管理画面での手動反映状況も区別する。確認のために公開操作を実行しない。
   - 読者の反応などの観測事実と仮説を分け、次回検証することを1件まで添える。観測データがなければ「未計測」とし、効果を推定しない。

## 出力フォーマット

ユーザーには上記項目を**1メッセージ**で要約報告。✅ 通った項目 / 🚩 要対応項目を明示。

## 関連
- `docs/pr-operations.md` §セッション終了時のチェックリスト
- `AGENT_LEARNINGS.md` §A Zenn / §B Qiita / §C note
