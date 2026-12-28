---
name: note-export-import
description: note新規記事のエディタ直接入稿（標準）、例外のWXR生成・掲載日時検証、公式エクスポート取り込み、公開後の同期を扱う。
---

# note-export-import

新規は §B、バックアップは §A、公開済み記事の更新は §C、公開後の同期は §D を参照。

## トリガー
- ユーザーが「note公式エクスポートを取り込みたい／反映したい」と依頼したとき
- ユーザーが「新規記事をnoteにインポートしたい／下書きにしたい」と依頼したとき
- `note-export-importer` エージェントから参照
- `articles_note/export/` 配下の新しいZIPを取り込む必要があるとき

## 前提ディレクトリ構成

```
articles_note/
├── README.md
├── assets/                          画像(実体)、Markdownから ../assets/... で参照
├── export/
│   └── YYYY-MM-DD/*.zip             公式エクスポートZIP原本(日時別バックアップ)
├── published/                       note公開中 (.md)
├── drafts/                          note下書き (.md)
├── new/                             未投稿の新規原稿 (.md)
└── build/                           インポート用WXR出力 (.gitignore推奨)
```

## note仕様上の重要な制約（必ず意識する）
- **インポートは常に新規下書きを作成する。既存記事を上書きする機能はない**
  - GUID/URL一致でも更新されない
  - 既存記事の更新は「note上で直接編集」が基本。差し替えコピペで実現
- インポート対応形式: **WXR (.xml)** または **MT (.txt)**
- 上限: **1回 20MB / 1,000記事**
- 取り込み可否:
  - ○ タイトル / 本文 / `<img src="https://...">` の画像（noteに再保存される）
  - × 目次 / ハッシュタグ / 価格 / 試し読みライン / 一部の埋め込み・装飾
- 成功/失敗は 3日以内にメール通知
- インポート後の記事はすべて「下書き」として追加される

## ワークフロー

### A. エクスポート取り込み（バックアップ更新）

1. ZIPパスを特定（例: `articles_note/export/2026-04-16/xxx.zip` または `~/Downloads/...zip`）
2. 展開先ディレクトリを一時作成 → ZIPを解凍
3. ZIPを `articles_note/export/YYYY-MM-DD/` に**リネームせずに**配置（まだの場合）
4. WXR (`note-*.xml`) + `assets/` を取得
5. `scripts/wxr_to_md.py` で `published/` `drafts/` を再生成
   - ⚠️ 取り込みは `published/` `drafts/` を server 状態で**上書き再生成**する。これらに未コミットのローカル編集があると巻き戻る（2026-04-26 で 2 記事巻き戻り事故）。スクリプトは取り込み前に `git status --short` で dirty を検出し、未コミット変更があれば **exit 1 で停止**する。先に commit/stash するか、編集が `new/` にあるべきか確認すること。意図して上書きする場合のみ `--force`
6. `assets/` は最新エクスポート内容で上書き（ルートの `articles_note/assets/`）
7. 差分をレビューしてコミット。`published/` の本文差分は変換劣化なので採らず、画像の差し替え（参照先と新しい画像）だけを採る（`AGENT_LEARNINGS.md` 2026-11-13）

### B. 新規記事の入稿

標準は **noteエディタへの直接入稿**。Claude Code・Codex 共通。承認境界は [公開運用方針](../../../docs/publish-operating-policy.md) に従う。公開予定日時（JST）、原稿の版、投稿先、依頼範囲を確認する。確認・テストのみの依頼ではエディタに入力しない（自動保存あり）。

#### 直接入稿

1. タイトル・記事IDで公開済み記事と既存下書きを探す。公開済みなら §C へ。候補が複数、出自不明、ローカルにない編集がある場合は差分を示して止まる。WXR由来の下書きは直接編集しても日時が変わると仮定せず、下の日時確認へ。直接作成の下書きは同じIDを使い、該当なしの場合のみ新規作成する。
2. 承認対象の原稿（通常は最新main）の先頭H1をタイトル欄へ入れ、管理用の「区分」行を除いた本文を見出し・段落・引用・リスト・リンクが保たれる形で貼る。免責文は残す。本文画像は原稿の位置に挿入し、カバーは別の見出し画像欄に設定する。画像の個数・順番・代替テキスト・読み込みを確認する。
3. 入力後は下の共通確認へ。下書き依頼を公開許可と扱わない。操作不能でも自動でWXRに切り替えない。

#### WXRを明示的に選んだ場合の日時確認

[通常記事の公開日](https://www.help-note.com/hc/ja/articles/4406419356953)は初回公開日時で、下書き保存日ではない。[インポート仕様](https://www.help-note.com/hc/ja/articles/16143759138329)では原則ファイル内の日時が使われ、過去日付では新規タイムラインに表示されない。未来日時は取り込み日時に補正される。再公開で日付はリセットできない。

1. 日時の維持を意図する移行等に限定。新着掲載が必要なら直接入稿を選ぶ。既存下書きの再取り込み、削除、再投稿はしない。予定日時が不明なら生成・入稿を保留する。
2. 最新原稿と本文・画像を照合。生成手順は [README](../../../articles_note/README.md) を参照。生成時刻が記事日時に入るため、ファイル名や生成時刻を予定日時の代わりにしない。
3. リポジトリ直下で実際に選ぶ単一XMLを検証する。以下は例。予定値はファイルから転記せず、著者が意図した掲載日時を指定する。

```bash
python3 .claude/skills/note-export-import/scripts/verify_wxr.py articles_note/build/import-example-20261225-0859.xml --expected-jst 2026-12-25T08:59
```

全記事の wp:post_date（JST）と wp:post_date_gmt（UTC）は秒まで一致し、予定値とは分まで一致すること。異なる予定の原稿は分ける。公式参照ZIP（または --reference の公式XML）がない場合の --structure-only は予備確認専用。終了値0でも入稿不可。通常検証でエラー、予定変更、XML差し替え時は停止し、予定値をファイルに合わせず、直接入稿への変更を相談する。日時の一致は新着表示を保証しない。

4. 検証済みXMLは build 外の非公開領域で公開確認まで保全し、SHA-256 を控える。著者はそのXMLだけをインポートする。取り込み後は下書きIDと元XMLを対応付け、公開直前にも保全したXMLのSHA-256が一致することを確認して同じ検証を再実行。元XMLが不明なら日時確認不能として保留する。

#### 共通確認

著者による保存後、タイトルとカバーを確認し、再表示した本文と原稿の段落・見出し・リンク先・画像を照合し、PCとスマホ幅で折り返しと見切れを確認。相違があれば公開に進まない。記録は入稿経路、版、記事ID、予定日時、検証結果と未確認点。共有キーは記録しない。著者が公開した場合だけ正規URLを確認し、操作日時と表示日時をJSTで別々に残す。差異があっても自動で再投稿せず §D に従う。

### C. 既存記事更新（上書き不可の回避）

- **推奨: A方式** — `published/<slug>.md` を参照しつつ note上で直接編集
- B方式 — B手順で新下書きを作り、note上で既存記事の本文に上書きコピペ
- C方式（**非推奨**） — 旧記事削除 + 新規インポート。URL/スキ/コメントが失われる

**A方式の手順**（公開記事を変える PR のマージ後）:

1. note エディタ `https://editor.note.com/notes/<guid>/edit/` をログイン済みブラウザで開き、文言修正・段落の差し込み・図の差し替えを 1 操作ずつ行う。毎回 URL が `/edit/` のままか確かめる
2. 一時保存（下書き保存）する
3. 同じブラウザで `fetch('https://note.com/api/v3/notes/<guid>?draft=true', { credentials: 'include' })` の `data.body` を取り、旧文言 0 件・新文言ありを照合する
4. 「公開に進む」→「更新する」は**著者が押す**。エージェントは公開設定画面で止め、自動で押さない
5. 更新後、`npm run check:note-live -- <guid> --absent "<旧文言>" --present "<新文言>"` で公開版を照合する（exit 0 で反映済み）

落とし穴:

- 文言修正は TreeWalker で旧文字列のテキストノードを特定し、Range で選んで `execCommand('insertText')`。本文の一括置換は目次などの note 固有ブロックを消す
- `focus()` はキャレットを文書先頭へ、`Meta+ArrowLeft` は折り返し行の先頭へ飛ばす。DOM Range でキャレットを置き、位置を確かめてから paste する
- 段落の差し込みは `ClipboardEvent('paste')` に `text/html` を渡す。段落の先頭・末尾で Enter すると `<br>` になり前後とつながる
- 図の差し替えメニューはない。新しい図を空段落に挿入してから古い図を消す。「削除」ボタンは 2 つあるので `#desktop-toolbar` 内に絞る
- figcaption の中で Enter を押すと `<br>` が入る
- 保存前に別 URL へ移ると beforeunload が出る。保存完了を待ってから移動する

### D. 公開後の片付け（new/ 原稿を published へ置き換える）

公開後はサーバ状態（`published/<guid>.md`）を正とし、`new/` 原稿は削除する（同題の二重インポートを防ぐ）。先例: #786・#852。

**A の取り込み直後に、新しく入った `published/` の見出し題名で `grep -rl "<題名>" articles_note/new` を実行し、同題の `new/` 原稿がないか確認する**。見つかれば A と同じ PR で D まで済ませる（取り込み PR を分けると、片付け漏れに後から気づくことになる）。

1. 公開 URL が HTTP 200 を返すことを確認し、`<guid>`（`n` + 12桁）を控える
2. 公式エクスポート ZIP を `articles_note/export/<YYYY-MM-DD>/` に置き、A の手順で `wxr_to_md.py` により取り込む
3. `git rm articles_note/new/<slug>.md`、`git mv reviews/note/new/<slug>.md reviews/note/published/<guid>.md` し、レビュー成果物の「対象」行を `articles_note/published/<guid>.md`（レビュー時の旧パスと公開日を括弧で併記）へ更新
4. Seed の `promoted_to` を published パスへ更新し、`npm run build:article-graph`
5. `grep -rln "<旧パス>" --include="*.md" .` で残存参照を確認（`AGENT_LEARNINGS.md` と計測ログの旧パスは当時の記録なので変えない）
6. **対象記事のファイルだけを明示して stage する**。取り込みは既存アセットのバイト差分や他記事の本文変更も出すので、入れるものを選ぶ。未公開の会社公式（PRONI-）記事の `drafts/` ミラーとその画像は公開リポジトリへ入れない
7. `npm run check`。PR 本文冒頭に ⚠️ published バナー（本 PR はサーバ状態を写すだけで note 側の操作は不要、と明記）。PR 作成前に `gh pr list --state open` で同じファイルを触る PR がないか確認

## 画像の扱い

- **ローカル画像** (`../assets/foo.png`) は note にインポートされない
- 自動取り込みは `<img src="https://...">` (JPEG/PNG/GIF) のみ。**SVG は非対応**
- WXR 内の画像タグは `<figure name="uuid"><img src="..."><figcaption></figcaption></figure>` 形式が必須。`<p><img /></p>` では note インポーターに無視される（`md_to_wxr.py` が自動変換）
- 対応:
  - a) 画像をGitHub Raw等でhttps配信 → `md_to_wxr.py --base-url <raw-url>` で絶対URLへ書き換え
  - b) インポート後 note エディタで手動貼り直し（実用的）

### SVG→PNG 変換（日本語テキストを含む場合）

**macOS では `cairosvg` は日本語フォントを正常レンダリングできない**（Hiragino/.ttc 未解決 → □□□）。
Chrome headless を使うこと。**さらに SVG の `font-family` が未指定/汎用名のままだと Chrome でも豆腐になり得る**ため、レンダリング前に SVG 内の全 `font-family` を明示的に Hiragino へ正規表現置換してから渡す:

```bash
python3 - <<'PY'
import re
s=open('in.svg',encoding='utf-8').read()
JP='Hiragino Sans, Hiragino Kaku Gothic ProN, sans-serif'
if 'font-family' not in s.split('>')[0]:
    s=s.replace('<svg ', f'<svg font-family="{JP}" ',1)
s=re.sub(r'font-family\s*=\s*"[^"]*"', f'font-family="{JP}"', s)
s=re.sub(r'font-family\s*:\s*[^;"]+', f'font-family:{JP}', s)
open('out.svg','w',encoding='utf-8').write(s)
PY
```

置換済み SVG を HTML でラップし（`<body>` 直下に貼る）、`--force-device-scale-factor=2` と `viewBox` 比率に合わせた `--window-size` で Chrome headless に渡す。生成後は必ず目視で tofu / 見切れ / 文言を確認する（Gemini 設計の図・カバーは AGENT_LEARNINGS.md 2026-05-15 参照）。

基本形は以下:

```bash
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
  --headless=new \
  --screenshot="articles_note/assets/output.png" \
  --window-size=1200,630 \
  --hide-scrollbars \
  "file:///$(pwd)/articles_note/new/images/input.svg" 2>/dev/null
```

複数ファイルを一括変換する例:
```bash
for svg in foo bar baz; do
  /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
    --headless=new --screenshot="articles_note/assets/${svg}.png" \
    --window-size=1200,630 --hide-scrollbars \
    "file:///$(pwd)/articles_note/new/images/${svg}.svg" 2>/dev/null
done
```

変換後は PNG が `articles_note/assets/` に配置されていること・ファイルサイズが妥当（>50KB）であることを確認してから WXR を生成する。

## スクリプト

- `scripts/wxr_to_md.py` — WXR + assets → `published/ drafts/ assets/` を再生成
- `scripts/md_to_wxr.py` — `new/<slug>.md` → 単一記事WXR を `build/import-<slug>-YYYYMMDD-HHMM.xml` に出力
- `scripts/verify_wxr.py` — `--structure-only` で参照ZIP不要の最低限構造 + note公式受入条件（UTF-8 / 20MB / 1000記事 / 必須名前空間）をチェック。通常実行ではさらに公式エクスポート形式と突き合わせ、note importerが必要な `<item>` 配下 `wp:*` の欠落や著者フィールドの対応違いを検出

`wxr_to_md.py` / `md_to_wxr.py` は `pip install --break-system-packages markdownify markdown` が必要。`pip` コマンドが無い環境では `python3 -m pip install --break-system-packages ...` を使う。これらは `python3 -I` で動かさない（`-I` は user site-packages を切るため `markdownify` が見つからず失敗する。ZIP は入力データで、実行するのは自前のスクリプトなので `-I` は不要）。`verify_wxr.py` は標準ライブラリのみ。

## 区分メタの扱い（任意）

各MDのヘッダーに区分タグを入れる運用も可能:
- `> 区分: 公式ブログ` / `> 区分: 個人`
- 自動判定ヒント:
  - **個人**: 「個人の活動による」「会社の公式見解では」等の免責あり
  - **公式寄り**: 上記免責なし かつ「ユニラボ」「PRONI」「アイミツ」等の社名言及あり

## エージェント連携

- `note-export-importer` — A/B/C ワークフローを対話的に実行

## 関連リンク
- [エクスポート機能について](https://www.help-note.com/hc/ja/articles/15597380918425)
- [インポート機能について](https://www.help-note.com/hc/ja/articles/15597154287641)
- [インポート機能の仕様](https://www.help-note.com/hc/ja/articles/16143759138329)
