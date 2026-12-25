# my-blog

Zenn・Qiita・noteの記事と登壇資料をこの1つのリポジトリで並行管理するモノレポ。
レビュー生成と反映は`.claude/`のSkill / Agent / Slash Commandでワークフロー化してある。

## 記事制作ツールの棚卸し

Claude Code と Codex のどちらからもリポジトリ直下で実行できる。ホスト固有の起動手順と、共通の検査を分けて扱う。

- `npm run --silent inventory:editorial` で `.agents/skills` と `.claude/skills` の名前・説明・評価対象、コマンド、エージェント、Workflow、直下のスクリプトとCI定義をJSONで一覧にする。各定義を正本とし、一覧を別途保守しない。評価対象外の専門スキルも表示する。
- `.agents/skills` は `.claude/skills` と一部コマンドの手元ミラー（git 管理外。`article-author-intent` だけ管理対象）。`npm run sync:agents-skills` で写し直し、`npm run check:agents-skills` でずれを確認する。
- `npm run test:article-author-intent` で著者意図の共通契約と各Workflowの停止条件を検査する。ホストでの実行確認は [実機検証手順](docs/verification/article-author-intent-host-smoke.md) を参照。
- [スキル選択の評価手順](.claude/commands/eval-article-skill-routing.md) では進行役が入力を生成し、評価者には正解を除いたJSONだけを渡す。スキルの選択と編集許可は別に確認する。
- `npm run test:note-thesis-snapshot` で改善開始前の原稿状態と変更検知を検査する。公開後は [反映確認と振り返り](.claude/commands/post-merge-verify.md) を参照。

## リポジトリ構成

```text
my-blog/
├── articles/               Zenn記事本体 (.md)           → articles/README.md
├── Qiita/                  Qiita記事本体 (public/*.md)  → Qiita/README.md
├── articles_note/          note記事のローカル管理        → articles_note/README.md
├── articles_izanami/       izanami記事のローカル管理     → articles_izanami/README.md
├── talks/                  登壇資料・Speaker Notes       → talks/README.md
├── books/                  Zennの本（chaptersを含む）
├── templates/              再利用テンプレート（Zenn Book等）
├── images/                 Zenn記事用画像（<slug>/ごと）
├── reviews/
│   ├── zenn/               Zenn記事のレビュー成果物
│   ├── qiita/              Qiita記事のレビュー成果物
│   └── note/               note記事のレビュー成果物（published/drafts/newに分割）
├── .claude/                Claude CodeのSkill / Agent / Slash Command / 設定
├── package.json            Zenn CLI / Qiita CLIのスクリプト集約
├── qiita.config.json       Qiita CLI設定（--root Qiita前提）
└── README.md               このファイル
```

各プラットフォームの詳細な運用は、それぞれの配下READMEを参照する。

- [`docs/gpt6-model-migration-plan.md`](./docs/gpt6-model-migration-plan.md) — 記事作成・レビュー業務におけるGPT-6モデルの段階的評価計画
- [`articles/README.md`](./articles/README.md) — Zenn記事の構成・slug規約・Front Matter
- [`Qiita/README.md`](./Qiita/README.md) — Qiita記事の構成・`public/.remote/`の役割
- [`articles_note/README.md`](./articles_note/README.md) — noteエクスポートとインポートの運用フロー
- [`articles_izanami/README.md`](./articles_izanami/README.md) — izanami向け新規原稿と企画候補
- [`talks/README.md`](./talks/README.md) — 登壇資料のTalk Contract / Visual Contract / Review・Render運用

## 共通ポジショニング

このリポジトリでは、Zenn / Qiita / note / Growth Lab / GitHub を1つの技術コンテンツ群として扱う。
外部プロフィールや固定導線を更新するときは、[`docs/content-channel-strategy.md`](./docs/content-channel-strategy.md) を正本にする。

共有テーマ:

> AIコーディングをチーム開発に乗せる運用設計

現在の入口に使う記事の目安については、正本である [`docs/content-channel-strategy.md`](./docs/content-channel-strategy.md#current-entry-point-candidates) を参照する。

## Zenn

- 記事: `articles/*.md`
- 本: `books/<slug>/`
- 画像: `images/<slug>/*.png`
- プレビュー: `npm run preview`
- 記事一覧: `npm run list:articles`
- 本一覧: `npm run list:books`
- Book構造チェック: `npm run check:zenn-books`
- 新規Book: `npm run new:zenn-book -- <slug> --title "..." --summary "..." --topics "AI,開発"`
- Bookテンプレート: `templates/zenn-book/`
- Book作成Skill: `.claude/skills/zenn-book-writing/SKILL.md`
- Book企画・レビュー記録: [PlanGate Agent Governance](docs/books/plangate-agent-governance/BOOK_PLAN.md) / [River Review Guide](docs/books/river-review-guide/BOOK_PLAN.md)

Zennのdeploy対象は `release/zenn` ブランチ。通常の執筆・レビューは `main` で行い、公開判断後に `release/zenn` へ反映する。詳細は `AGENTS.md` のZenn公開フローを正本とする。

参考: [Zenn CLI guide](https://zenn.dev/zenn/articles/zenn-cli-guide)

## Qiita

### 初期セットアップ

- `npm install`でCLIを導入
- `npx qiita login`でアクセストークンを発行・認証（認証情報は`~/.config/qiita-cli/`に保存、リポジトリには含めない）

### よく使うコマンド

- 記事: `Qiita/public/*.md`
- プレビュー: `npm run preview:qiita`
- 新規作成: `npm run new:qiita -- article-base-name`
- Qiitaから取得: `npm run pull:qiita`
- 1記事を投稿・更新: `npm run publish:qiita -- article-base-name`
- 全記事を投稿・更新: `npm run publish:qiita:all`

Qiita CLIは`<root>/public/`を強制するため、本リポジトリでは全スクリプトで`--root Qiita`を指定している。

### 下書き・公開の状態

Front Matterで次の2軸を使い分ける。

- ローカルのみの下書き（Qiitaに送らない）: `ignorePublish: true`
- Qiita上の限定共有（URLを知る人だけ閲覧可）: `private: true` + `ignorePublish: false`
- 一般公開: `private: false` + `ignorePublish: false`

### Qiitaイベントメモ

次の3本は、Qiita公式イベント「2025年、生成AIを使ってみてどうだった？」向けに着手したもので、現在は限定共有記事として投稿済み。

- `Qiita/public/ai-dev-team-2025-retrospective.md`
- `Qiita/public/ai-dev-team-reviewable-ai-changes.md`
- `Qiita/public/ai-dev-team-test-first-agent-workflow.md`

募集期間`2026-01-19`〜`2026-02-27`は終了済みでキャンペーン選考対象外のため、一般公開へ切り替える場合はキャンペーンタグ（`FindyTeamPlus_AI_2025`等）を付けない方針で内容とタグを確認し、`private: false`にしてから再投稿する。

## note

- 記事: `articles_note/published/` `articles_note/drafts/` `articles_note/new/`
- 画像: `articles_note/assets/`
- エクスポート原本: `articles_note/export/YYYY-MM-DD/*.zip`

noteのインポートは**常に新規下書き作成**で、既存記事の上書きはできない。運用の詳細とスクリプト（`.claude/skills/note-export-import/scripts/`）は[`articles_note/README.md`](./articles_note/README.md)を参照。

## 一括チェックの範囲

`npm run check`（CI でも実行）は、外部 API に依存せず引数なしで回せる検査を集約している。検査の一覧は `package.json` の `check` を正とする。次の検査は意図的に外しているので、該当する作業のときに個別に実行する。

| 検査 | 外している理由 | 実行するタイミング |
| --- | --- | --- |
| `check:qiita-drift` | Qiita API のレート制限（無認証 60req/h） | Qiita 作業の前・複数記事を触った後 |
| `check:qiita-remote-cache` | `npm run publish:qiita` が publish 直前に自動実行する | 手動で publish 前に確かめたいとき |
| `check:pr-conflict` | GitHub API を使うため、オフラインで落ちず API も消費しないよう分離 | PR 作成前 |
| `check:pr-staleness` | 対象の PR 番号かブランチ名を引数に取る | `gh pr merge` の直前 |
| `check:publish-readiness` | 対象の slug か `BASE_REF` を指定して判定する | Zenn 公開準備のとき |
| `check:article-language-density`（と、これを含む `check:article-humanizer`） | 出力が多く、集約ランナーの他の FAIL が読めなくなる | 対象記事を指定して記事レビュー時 |
| `check:due` | 期限切れは時間の経過で起き、無関係な PR の CI まで止まる | 作業開始時 |
| `check:river-review-book-browser` / `check:zenn-book-browser` | ブラウザと CJK フォントが要る | CI の Book smoke ステップで自動実行 |

外す検査を増やしたときは、この表とスクリプト冒頭のコメントに理由を書く。

## 登壇資料

登壇資料は記事の派生物に限定せず、テーマ・メモ・調査結果・Issue・既存記事のいずれからでも作成できる。

- 成果物: `talks/<slug>/`
- 内容の正本: `talks/<slug>/brief.md`（Talk Contract）
- 共通デザイン原則: `talks/DESIGN.md`
- 登壇固有の視覚契約: `talks/<slug>/design.md`（Visual Contract）
- コマンド: `/talk-workflow <slug> [source-path]`
- 詳細: [`talks/README.md`](./talks/README.md)

中心原則は **1 slide = 1 attention target**。既存記事をsourceにする場合も逐語変換せず、中心主張・根拠・具体例を抽出して Spoken Story とVisual Contractへ再構成する。

Source VerificationとRender Verificationを分離し、必要なRender / Rehearsalが未実施なら最終状態を `UNVERIFIED` として扱う。

## 記事レビューのワークフロー

各媒体の記事に対して、3ペルソナレビューを走らせて`reviews/<platform>/<slug>.md`に蓄積し、採否を判断したうえで本文に反映する。

Slash Command:

- `/review-article <slug>` — Zenn記事をレビュー → `reviews/zenn/<slug>.md`
- `/review-note-article <slug>` — note記事をレビュー → `reviews/note/<slug>.md`
- `/apply-review <slug>` — `reviews/zenn/<slug>.md`の指摘を`articles/<slug>.md`に選別反映
- 旧 `/article-pipeline`・`/article-pipeline-note` は廃止。レビュー（`/review-article` / `/review-note-article`）→ レビュー PR のマージ → 反映（`/apply-review` / `/apply-review-note`）の順に実行する

関連Agent: `.claude/agents/article-reviewer.md` `.claude/agents/note-article-reviewer.md` `.claude/agents/review-applier.md`

## Zenn / Qiita / noteの書き分け

- **Zenn** — 実装手順、テンプレート、コマンド、設定例を中心にした技術ガイド
- **Qiita** — 体験談、チームでの気づき、失敗と運用改善の前後を中心にした振り返り
- **note** — より個人寄りの視点・所感・長めのエッセイ
- 共通 — 短い段落、実務で困ったことから入る構成、落ち着いた説明口調、AIを万能視しない温度感

## 参考

- [Zenn CLI guide](https://zenn.dev/zenn/articles/zenn-cli-guide)
- [Qiita CLI](https://github.com/increments/qiita-cli)
- [AI x Dev x Team](https://qiita.com/official-campaigns/ai-dev-team)
- [2025年、生成AIを使ってみてどうだった？](https://qiita.com/official-events/df853677df3984f82556)
