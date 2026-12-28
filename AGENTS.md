# AGENTS.md

このリポジトリの**規約**（全エージェント・全開発者共通の正）。Claude Code や OpenAI Codex など AIエージェントはまずこのファイルを読む。

人間の開発者にも同じ情報が有用なので、`README.md` と重複しない範囲で「判断の根拠となるルール」に絞って記述する。

- **規約（本ファイル）** — 何が正しいか
- **コンテンツ方針**: `docs/content-channel-strategy.md` — note / Zenn / Qiita / Growth Lab / izanami / GitHub を横断した記事運用方針
- **ツール使い方**: `CLAUDE.md` — Claude Code固有のSkill/Agent/Commandインデックスと操作
- **経験則**: `AGENT_LEARNINGS.md` — 過去の失敗・成功パターン（追記型ログ）
- **著者の思考・価値観**: `docs/author-thinking-compass.md` — 記事を通じて伝えたい考えや、AIとの開発で重視する判断軸（著者未確認の整理仮説を含む）

## リポジトリ概要

Zenn / Qiita / note / izanami の4プラットフォームで公開する記事を単一リポジトリで並行管理するモノレポ。

詳細は `README.md` と各ディレクトリの `README.md`:
- `articles/README.md` — Zenn
- `Qiita/README.md` — Qiita
- `articles_note/README.md` — note（WXRインポート/エクスポート運用を含む）
- `articles_izanami/README.md` — izanami（新規原稿と企画候補）

## コンテンツ方針

記事作成・更新・レビュー・導線設計では、媒体別の配置規約に加えて以下を共通方針とする。詳細は `docs/content-channel-strategy.md` を正とする。

- 共通ポジショニング: `AIコーディングをチーム開発に乗せる運用設計`
- note: 背景・思想・マネジメント視点
- Zenn: 技術深掘り・実装詳細
- Qiita: 検索入口・短い実務Tips
- Growth Lab: 正本・検証ログ・長期SEO
- GitHub: OSSのソースオブトゥルース

同じ本文を複数媒体へ転載せず、同じテーマを読者意図と媒体役割に合わせて書き分ける。

企画・執筆・レビューでは、[制作方針](docs/content-channel-strategy.md#実体験を読者の判断に変える制作方針) を既存Article Planへの記入と本文の照合に使う。記事ごとの読者課題・経験と根拠・読後の持ち帰りを具体化する方法は、そちらを正本とする。記事・登壇企画・公募プロポーザルで、同方針の「経験・独自性・結果・持ち帰りの4観点」を既存Planとレビューに適用し、不足・根拠・次の対応を記録する。

記事の企画・初稿・主題レビューでは、`docs/author-thinking-compass.md` を**著者意図を理解する補助資料**として参照する。主張を調査の都合で変えないための参照であり、記事ごとのArticle Plan、本人の明示的な判断、一次情報、既存の権限・公開制約を上書きしない。

初稿ができたら、レビューや改稿に進む前に著者へ3問（価値・伝えたいこと・ターゲット）を案を添えて確認する。手順と記録先は [初稿後の著者確認](docs/content-channel-strategy.md#初稿後の著者確認3問) を正とする。Claude Code / Codex とも同節のホスト共通の実行契約を使い、編集前に `node scripts/check-article-author-intent.js <article-path>` を実行する。本文を変えたら（校正のみでも）、同節の「直した後の通読確認」を編集担当とは別の確認担当で行い、できなければ「独立未検証」として完了にしない。Codex の入口は `.agents/skills/article-author-intent/SKILL.md`。

新規記事は初稿作成前に対応するSeedへ `Draft Article Plan`（仮のArticle Plan）を残す。ブランチ作成は先に行ってよい。記事・レビュー成果物のPR作成時にWhy・What・一次情報・書かない範囲を確認する。通過条件と「新規記事」の範囲は `docs/article-lifecycle-contract.md` の「4. Article Planの記録・PR作成ゲート」を参照する。

### 題材と媒体の対応（正本）

**ネタ探しは全リポジトリを対象にしてよい。分かれるのは掲載可否だけ。**

| 題材の出どころ | ネタ探し | Zenn / Qiita | note 個人 | note 会社公式 | izanami |
| --- | --- | --- | --- | --- | --- |
| 個人リポジトリ | ✅ | ✅ | ✅ | — | ✅ |
| 会社リポジトリ | ✅ | ❌ | ❌ | ✅ | 原則❌（明示承認した個別プロジェクトのみ例外） |
| my-blog（本リポジトリ） | ✅ | ❌ | ❌ | ❌ | ❌ |

**個人 / 会社の判定規則**: **リポジトリの所有者が `s977043` なら個人リポジトリ**（`growth-lab` / `PlanGate` / `river-review` / `ai-second-brain` など）。それ以外の所有者は会社リポジトリとして扱う（`unilabo` 所有の `site-management-system` と `imitsu-*` 系など）。GitHub 外で共有されるチーム資産（`Growth-Teams-Agent` など）も会社リポジトリ側に含める。

```bash
gh repo view <owner>/<repo> --json owner --jq .owner.login   # s977043 なら個人
```

**一覧の不在を根拠にしない**。`gh repo list s977043` は既定で 30 件までしか返さず、認証状態によって private が欠けることもある（一覧で確認するなら `--limit 200` のように上限を明示する）。判断に迷ったら会社リポジトリ側に倒す。

**izanami に限る個別例外**: ユーザーの明示指示により、`3396-cc/interactive-ocean`（クラゲ水槽）を izanami の記事題材として扱ってよい。根拠は公開リポジトリ・公開ドキュメント・公開アプリで確認できる情報に限定し、非公開の会社情報・内部指標・非公開実装詳細は使わない。この例外は当該プロジェクトと izanami に限り、他媒体や他の会社リポジトリへ拡張しない。

会社リポジトリの題材を**調べること**は制限しない。現象の裏取りや仮説確認には使ってよい。

ただし**掲載可否は匿名化では変わらない**。会社リポジトリで観測した事象は、数値・PR 番号・固有名を伏せても、事例として個人記事（Zenn / Qiita / note 個人 / izanami）に書かない。会社の内部事情を出所とする記述そのものが対象になる。できるのは「その現象が実在するという確信を持ったうえで、**個人リポジトリの一次情報だけで主張を立て直す**」ところまで。上記の izanami 個別例外はユーザーが明示したプロジェクトと公開情報に限る。

**名義と企画の入口**

| 媒体 | 名義 | 企画の入口 |
| --- | --- | --- |
| Zenn | **個人のみ** | エージェント側から提案してよい |
| Qiita | **個人のみ** | エージェント側から提案してよい |
| note | 個人 / 会社公式（PRONI） | 個人は提案可。**会社公式は企画の決定をユーザーが行う**。ネタ候補の収集と月次の時期リマインドはエージェント側からしてよい（PRONI テックブログは月1本が目標） |
| izanami | 個人（明示例外を除く） | エージェント側から個人OSS / アプリの記事案を提案してよい |

会社公式（PRONI）の記事は `PRONI-` 接頭辞のファイル名にし、社内のテックブログ投稿レギュレーションを通す（§記事の状態（note固有）参照）。

### 題材の出どころ（記事作成まわりは書かない）

**このリポジトリ（my-blog）発の題材は記事にしない。** my-blog はブログ運用基盤そのものなので、ここの `scripts/`・ワークフロー・運用ログを主題にすると「記事を作るための仕組みの記事」になる。記事の一次情報は**他リポジトリから取る**（どこから取れるかは §題材と媒体の対応 の表が正本）。会話でこのリポジトリの経験則を主張の根拠にするのも避ける。

**登壇資料（`talks/`）も記事と同じ扱いにする。** 題材の出どころは本節と §題材と媒体の対応 に従い、my-blog の運用・スクリプトを主題にせず、会社リポジトリの観測を個人名義の登壇で事例にしない。

書かない例:

- note の WXR インポート / エクスポート、`md_to_wxr.py`・`verify_wxr.py`
- Zenn の rate-limit・`release/zenn` 運用・`sync-release-zenn.sh`
- 記事向け lint（`check-article-language-density.js`・`check-article-humanizer.js`・`check-publish-readiness.js`）
- 記事レビュー / 最終化ワークフロー（`note-finalize`・`note-thesis-review-loop`）とその運用ログ
- 記事テーマの自動起票（`suggest-next-theme.js`）

**影響**: `npm run suggest:theme` は signal 源が my-blog の `scripts/` と `AGENT_LEARNINGS.md` なので、この方針下では違反候補しか出さない。**候補の自動起票は使わない**（テーマ発掘は他リポジトリを対象に `theme-discovery` スキルで行う）。

## プラットフォーム別の配置規約

| プラットフォーム | 記事本体 | 画像 | レビュー成果物 |
|--------------|---------|------|--------------|
| Zenn | `articles/<slug>.md` | `images/<slug>/*.png` | `reviews/zenn/<slug>.md` |
| Qiita | `Qiita/public/<slug>.md` | 記事内マークダウン | `reviews/qiita/<slug>.md` |
| note | `articles_note/<state>/<slug>.md` | `articles_note/assets/*.png` | `reviews/note/<state>/<slug>.md` |
| izanami | `articles_izanami/<slug>.md` | 記事内マークダウン | 固有のレビュー成果物は現時点で設けない |

`<state>` = `new` / `drafts` / `published`（note固有）

`reviews/` は note のみ state 階層を持つ（`published` への反映 PR は ⚠️ バナーが必須で、state がレビュー成果物の扱いを分けるため）。Zenn/Qiita はフラット配置。

## 記事の状態（note固有）

> ディレクトリ構成と `new/`↔`drafts/` の正本関係（`drafts/` は手編集しない＝再生成で上書きされる等）の**詳細正本は [`articles_note/README.md`](articles_note/README.md)**。ここでは agent 向けの編集ルールのみ示す。

| state | 意味 | 編集の自由度 |
|-------|------|-----------|
| `new/` | 未投稿の新規原稿。**編集の正（canonical）** | 自由に編集・反映可 |
| `drafts/` | note実体のミラー（読み取り専用扱い） | **手編集しない**（次回エクスポート取り込みで上書き再生成）。整合は note 側と確認 |
| `published/` | noteで公開済み | **反映PRに ⚠️ バナー必須**。noteはインポートで既存記事を上書き更新**できない**ため、マージ後はnote管理画面で手動反映 |

### 会社公式（PRONI）記事のファイル名

`articles_note/new/` には個人区分と会社公式区分の原稿が同居する。**会社公式（PRONI）の記事はファイル名を `PRONI-` で始める**（例: `PRONI-plangate-team-rollout.md`）。区分は本文冒頭の `> 区分:` 行にも書くが、それだけだとファイル一覧で判別できず、個人向けのつもりで編集する事故につながる。

- 小文字 `proni-` は一覧上で埋もれるため使わない
- `reviews/note/<state>/<slug>.md` は記事の slug に対応させる規約なので、記事をリネームしたら**レビュー成果物のファイル名と、その中身が参照している対象パスの両方**を更新する。ファイル名だけ直して中身を旧パスのまま残す漏れが実際に起きている（#641 → #642）。リネーム後に `grep -rln "<旧パス>" --include="*.md" .` で残存を確認する（`AGENT_LEARNINGS.md` と計測ログの旧パスは当時の事実の記録なので変更しない）
- 大文字を含む slug は note ツールチェーン（`md_to_wxr.py` / `clean-note-build.js`）で安全に扱える
- 会社公式記事は公開前に**社内のテックブログ投稿レギュレーション**（エンジニアレビュー2名 → note執筆ガイドライン適用 → 広報の事前確認依頼ワークフロー → デザイン室テンプレートのカバー画像）を通す。`/publish-zenn` `/publish-qiita` のような自動化パスは使えない
- 広報へ出す前に `proni-official-precheck` スキル（`.claude/skills/proni-official-precheck/`）で確認する

## クロスポスト時のリンク方針

複数媒体に展開した記事の Qiita 版に「:::note info」で原典リンクを置く場合は、**note への記事リンクをメインにする** ことを基本方針とする。

| 状況 | リンク先 |
|---|---|
| note 版が存在する記事 | note の URL を採用（`https://note.com/mine_unilabo/n/<id>`）|
| note 版がまだ無い記事 | Zenn の URL を採用（後日 note 版が出たら差し替え可）|
| 両方公開済み | note を優先 |

**なぜ note メインか**: SNS 拡散・他媒体読者の回遊で note への流入を作りやすく、`mine_unilabo` プロフィール経由で他記事も読まれる導線になるため。

既存 Qiita 公開済み記事の Zenn リンクは原則そのまま維持し、note 版が新規で出たタイミングで差し替える。一括書き換えは行わない（リンクの安定性を優先）。

## 表現規約

### 全プラットフォーム共通

- コミットメッセージ: Conventional Commits（例: `docs(articles): apply review feedback to <slug>`）
- Markdown のコードブロックには言語指定
- 相対リンクは記事内で完結させる

### 記事内の同一プラットフォーム参照（Zenn ↔ Zenn / Qiita ↔ Qiita）

同一プラットフォーム内の自記事へのリンクは、次節のクロスプラットフォーム参照とは扱いを分ける。**末尾のリンク集に留めず、本文中の文脈内にも置いてよい**。

- 文脈上その記事を読む必要がある箇所に置く。本数の上限は設けないが、関連性の薄いリンクは足さない
- アンカーテキストは記事タイトルなど、リンク先の主題が分かる文言にする（「こちら」は使わない）
- Zenn の表記は `https://zenn.dev/minewo/articles/<slug>` の正規 URL。著者名のない `/articles/<slug>` は公開先で 404 になるため禁止（`npm run check:internal-links` で形式と記事の実在を検証する）。Qiita は対象記事の公開 URL を使う
- リンク先の記事からも張り返し、公開時に双方向で対にする

**なぜ次節と扱いを分けるのか**: 次節の制約は「他媒体への誘導が読者体験を損なう」ことを理由に定めたもので、同一媒体内の回遊には当てはまらない。同一プラットフォーム内の自記事参照は、読者にとって同じ場所での続きの提示になる。

### 記事内クロスプラットフォーム参照（note ↔ Zenn ↔ Qiita ↔ izanami）

他プラットフォームの自分の投稿を参照する場合は、**本文中の主張の根拠/導入として持ち出さず、末尾の参考/関連リンク集に留める**。izanami 記事から Zenn / Qiita / note の記事へリンクする場合も同じ。

- ✅ OK: `## 参考` / `## 関連記事` / 末尾リンク集などの、記事末尾のリンクセクション配下
- ❌ NG: 本文中の「姉妹記事」「本編」「設計思想ベース」等の言及、`:::message` や導入段落内のリンク

Zenn 記事の場合、`note.com/mine_unilabo` へのリンクは `npm run check:note-ref` で lint 検知される（末尾リンク集以外に出現すると警告）。

この規約は読者体験を理由に定めた運用方針である（PR #92 の 2 段階修正）。「本文中の文脈内リンクのほうが評価される」という一般的な SEO 指針は**同一ドメイン内のリンクについてのもの**なので、本規約を緩める根拠として持ち出さない。

**例外**: `docs/content-channel-strategy.md` §Cross-posting rules が求める「再構成版の冒頭に置く正本明示リンク」は本規約の対象外。重複コンテンツ判定の回避が目的で、他媒体への誘導とは目的が異なる。

### note 固有（JTFスタイル準拠）

- ダッシュ（`—` `――` `──` `―`）は使用しない → 全角括弧 `（）` や句点で置換
- 三点リーダーは `……`（2つ並べる）
- カッコは全角 `（）「」『』`
- 敬体／常体の混在は章単位のみ許容（未公開記事は `npm run check:article-sentence-style` が章ごとの常体率で検出する。全体が敬体なのに強調したい文だけ言い切る、という混ざり方が最も指摘されやすい）
- 新規noteはエディタへの直接入稿が標準。[共通手順 §B](.claude/skills/note-export-import/SKILL.md#b-新規記事の入稿) を正とする。WXRは明示選択時のみ、通常検証で --expected-jst を必須とする。
- WXR インポート用の画像は **公開HTTPS URL必須**。相対パスのままでは取り込まれない。
- **SVG は note インポート非対応**。必ず PNG に変換してから `articles_note/assets/` に配置する（変換は Chrome headless を使用。macOS では cairosvg は日本語フォント非対応）
- note 用に新規画像を追加した場合、**先に GitHub `main` へ公開**してから WXR を生成する
- WXR生成時の `--base-url` は `https://raw.githubusercontent.com/s977043/my-blog/main/articles_note/assets` を使う
- PR branch の raw URL は一時確認用。**note 本番取り込みには使わない**
- note記事の作成・レビュー時は `articles_note/checklists/note-article-quality-checklist.md` を参照し、テーマ設計 / サムネ・タイトル設計 / 本文構成 / 読者体験を確認する
- 短時間レビューでは同チェックリストの「必須確認」を優先し、全項目を機械的に満たすことを目的にしない

### Zenn 固有

- Front Matter 必須（`published`, `title`, `topics`, `type`, `emoji`）
- `published: true` の記事編集は慎重に

### Qiita 固有

- Front Matter 必須（`title`, `tags`, `private`, `updated_at`, `id`, `organization_url_name`, `slide`, `ignorePublish`）
- 下書き中は `ignorePublish: true` を維持

## Package Manager

- Zenn / Qiita: **npm**（主要コマンドは `CLAUDE.md` を参照）
- note 運用スクリプト: **Python 3**
  - 依存: `pip install --break-system-packages markdownify markdown`
  - 配置: `.claude/skills/note-export-import/scripts/*.py`

## Git 運用

- 主ブランチ: `main`
- Git identity: `mine_take <s977043@users.noreply.github.com>`
- ブランチ命名:
  - `docs/review-<slug>` — レビュー生成
  - `chore/apply-review-<slug>` — レビュー反映
  - `feat/<topic>` — 新機能
  - `docs/<topic>` — ドキュメント変更
- PR作成: `gh pr create`（本文は HEREDOC。worktree 内では `--body-file`、`docs/worker-discipline-template.md` 参照）。マージは **squash only**（リポジトリ設定）
- `articles_note/export/` は `.gitignore` 除外（大容量WXR ZIP）
- **バンドル PR の粒度判断**: 複数ファイル / 記事を 1 PR にまとめる場合、理由を PR 本文 Summary 直下に明記する
  - 例: 公開切替の一括 PR、同一品質ゲート通過分の束ね、レビュアー負荷最適化
  - 個別改訂が必要になった場合は個別 PR で対応する前提も明記
  - 理由不在のバンドル PR は、将来の読者・エージェントが粒度判断を追跡できなくなる

## Zenn 公開フロー（release/zenn ブランチ経由）

Zenn は **`release/zenn` ブランチ** をデプロイ対象とする運用に変更（rate-limit 対策）。`main` への push は Zenn deploy をトリガーしない。

ブランチ図・公開フロー例・rate-limit hit 時の対処は [`docs/publish-operating-policy.md`](docs/publish-operating-policy.md) §「Zenn 公開フローの手順」を参照。

### 公開ルール

> **rate-limit / 公開ペースの数値は `docs/publish-operating-policy.md` §「Rate-limit 遵守」が正本**。ここでは運用フローのみ示す。閾値の判定は `npm run check:zenn-pace` の出力を見る（**数値をこのファイルへ書き写さない**。写した時点で正本と二重管理になり、正本の更新が silent に陳腐化する）。

- **`release/zenn` への merge は 24 時間あけて** 実施（連続バッチを避ける）。既存 update のみ（新規公開 0 件）の deploy は対象外（`docs/publish-operating-policy.md` §Rate-limit 遵守）。公開ペースは `BASE_REF=origin/release/zenn npm run check:zenn-pace` で事前確認
- **既存公開記事の update は単独 PR で `release/zenn` に流す**（新規 publish と分離。update が rate-limit に巻き込まれて公開済記事が古いままになる事故を防ぐ）
- main → release/zenn の merge は **squash 推奨**（記事単位での切り戻しを容易に）
- 緊急時の escape: `release/zenn` への直接 push（事後で main に必ず取り込む）
- rate-limit に当たったら、リポジトリ側に追加の commit を作らない（対処の手順は `docs/publish-operating-policy.md`）

### release/zenn は main 単方向（独自コンテンツ禁止）

**不変条件**: `release/zenn` のツリーは「**main のツリー ＋ `published:` トグルの差分のみ**」と一致していなければならない。

- `release/zenn` で記事本文・画像・スクリプト等を**独自編集してはいけない**。コンテンツ変更は必ず main で行い、main → release/zenn の sync で反映する
- `release/zenn` 側で許可される唯一の差分は frontmatter の `published: false → true`（公開トグル）のみ
- 緊急 escape で `release/zenn` に直接 push した場合も、**同一内容を遅滞なく main へ還流**し単方向状態へ戻す（還流忘れが乖離の原因）
- 乖離が起きた疑い（main → release/zenn merge で本文衝突が出る等）があれば、衝突は原則 **main 側（theirs）を採用** して release/zenn を main に追従させる。release/zenn 独自版を残さない

**なぜ**: release/zenn に独自コミットが溜まると main との双方向乖離が発生し、sync 時に無関係記事で衝突 → 機械的解決で他記事の公開状態をリグレッションさせる事故につながる（PR #278 で main 72 / release/zenn 独自 5 commits の乖離・4ファイル衝突を実際に観測）。release/zenn は「main の公開ビューを写すだけのミラー」に保つ。

## Commit Attribution

AIエージェントによるコミットは、利用中モデルの名前で `Co-Authored-By` を付与する。モデルが切り替わった場合は実際に使用したモデル名を反映すること（ハードコードを古いまま残さない）。

```
Co-Authored-By: <Model name and byline> <noreply@anthropic.com>
```

`<Model name and byline>` には **そのコミットを生成した実モデル名**を入れる（特定バージョンをここに固定しない）。

## 禁止事項

- **自動マージ禁止**。エージェントの判断でマージしない。ユーザーが当該 PR を指してセッション内で明示的にマージを指示した場合は、それが著者承認にあたる（過去の「進めて」を後続 PR の承認として持ち越さない）
- `git push --force` to `main` は禁止
- `published: true` / `articles_note/published/` 記事の勝手な変更禁止（⚠️ バナー付きPRで著者承認を得る）
- `articles_note/export/` を git 管理下に入れない
- `.claude/` 配下の既存規約をユーザー確認なしに変更しない
- 大容量バイナリ（画像以外）をコミットしない
- `ignorePublish: true` → `false` の自動切替禁止（Qiita）

## 参考ファイル

冒頭と各節で挙げたもの（README 群・`docs/content-channel-strategy.md`・`CLAUDE.md`・`AGENT_LEARNINGS.md`・note チェックリスト・note 運用スクリプト）以外:

- **開発フロー自己採点の基準**: `docs/loop-audit/rubric.md` — 開発フローを印象でなく観測可能な条件で採点するルーブリック（採点結果は同ディレクトリ）
- **Skill / Agent / Command定義**: `.claude/skills/*/SKILL.md`, `.claude/agents/*.md`, `.claude/commands/*.md`

### Zenn の最終レビュー記録（Claude Code・Codex 共通）

両ホストとも最終判定の保存時はリポジトリ直下で `node scripts/readiness-record.js <slug> < review.json` を使う。標準出力の1行を reviews/zenn/<slug>.md の先頭に置く。旧ヘッダのみ置換し、レビュー本文・履歴は保つ。生成に失敗したら記録を変更しない。最後に `npm run check:publish-readiness -- <slug>` で現稿と照合する。

入力は次の8項目のJSON。レビュー開始時に git hash-object articles/<slug>.md で articleHash を固定する。loops は改善回数、reviewedAt は最終確認のUTC時刻（秒単位のISO形式）。humanized は Humanize 点検完了、readthrough は独立通読通過、verifiedReview は最終レビュー成功の真偽値。must と high は最終レビューの各件数（重複なし）。未実施を成功や0件として補完しない。件数不明なら記録を生成しない。本文変更後は再レビューする。判定は公開許可を兼ねない。
