# Publish Operating Policy

公開作業の自律実行範囲・著者ゲート・停止条件を定義する。Codex 助言（2026-05-20 セッション）を起点に、`docs/content-channel-strategy.md`（媒体役割の正本）の運用補助として位置づける。

## Status: canonical（操作ポリシーの正本）

- 自律エージェント（Claude Code / Codex）が公開関連作業を進める際は、本ドキュメントの境界を遵守する
- 著者の明示的な承認なしに「著者ゲート」を越えない
- 規約・媒体役割の定義そのものは [`content-channel-strategy.md`](./content-channel-strategy.md) を参照（二重定義しない）

## 自律実行範囲（agent が承認なしで実行可能）

| 範囲 | 例 |
| --- | --- |
| 記事下書き作成 | `articles/*.md` / `Qiita/public/*.md`（`published:false` / `ignorePublish:true` 維持） |
| 品質レビュー生成 | `reviews/zenn/*.md` / `reviews/qiita/*.md` |
| 既存ドラフトへのレビュー指摘反映（採用/保留/却下の選別を含む） | 本文編集 + 反映状況サマリ |
| publish-queue / 戦略ドキュメントの更新 | `docs/publish-queue.md` / `docs/content-channel-strategy.md` 等 |
| WXR 生成（著者が明示選択した場合のみ） | `articles_note/build/*.xml`（gitignored） |
| メトリクス取得・分析 | GA4 / 各媒体 API |
| PR 作成（**マージはしない**。ユーザーがセッション内で当該 PR を指して指示したときだけマージする。AGENTS.md §禁止事項） | `docs/` 系・`reviews/` 系・`ignorePublish:true` 維持の Qiita 系・`published:false` 維持の Zenn 系 |

## 著者ゲート（agent 単独では実行しない・停止条件）

以下のいずれかに該当する操作は、**著者の明示的な承認**を得るまで実行しない。

| 境界 | 該当操作 |
| --- | --- |
| **publish フラグ変更** | `published: false → true`（Zenn） / `private: true → false`（Qiita） / `ignorePublish: true → false`（Qiita） |
| **外部公開** | `npm run publish:qiita -- <slug>` の実行 |
| **release/zenn 反映** | main → release/zenn の sync PR マージ（Zenn 本番 deploy 発火） |
| **note 手動作業** | note.com 側での目次・タグ設定／公開判断／WXR インポート実行 |
| **izanami の保存・公開** | 公開／非公開（下書き）の切り替え、保存ボタン、記事の削除 |
| **ブラウザでの公開操作** | 下記「ブラウザ経由の投稿・更新」で、公開・更新・保存ボタンを押す操作 |
| **既存公開記事の本文書き換え** | Zenn / Qiita / note で `published:true` 相当の記事の本文修正（誤字訂正レベル除く） |
| **大規模削除** | 複数記事の同時削除・ディレクトリ削除 |

**判定原則**: 不可逆な外向き操作・公開影響が出る操作は全て著者ゲート。リバーシブルな内部整備（下書き作成・レビュー・ドキュメント更新）は自律可。

## Rate-limit 遵守（rate-limit/公開ペースの正本）

公開フローでは、自律実行範囲内であっても以下の制約に従う。**rate-limit 数値の正本は本セクション**。AGENTS.md / CLAUDE.md / `scripts/check-zenn-publish-pace.js` はここを参照する（数値を各所に二重定義しない）。

| 項目 | 制約 |
| --- | --- |
| Zenn release/zenn rate-limit（実効） | 文書上の公式仕様は 24h / 5本 だが、**実観測では 24h 以内 2 本目で deploy がブロック**された（実効 ~24h / 1本）。安全マージンを実測に倒す |
| 公開ペースの判定 | `npm run check:zenn-pace` で過去 24h の publish 切替を集計。**1 件で WARN / 2 件で FAIL**（`STRICT=1` 時は exit 1）|
| Zenn PR 間隔 | 前回の release/zenn 公開から **24 時間以上**あけてマージ |
| 既存 update と新規 publish | 別 PR に分割（update が rate-limit に巻き込まれて公開済記事が古いままになる事故を防ぐ） |
| 既存 update のみの deploy | 公開状態でのファイル追加（別 slug への変更を含む）と `published: false → true` の合計が 0 件の deploy は「Zenn PR 間隔」の制約を受けない（rate-limit は新規 publish にだけ掛かる。根拠: 2026-08-28 の PR #551 の deploy で、前回公開から約 18h でも既存 update 2 件は反映され、新規 1 件だけが弾かれた） |
| rate-limit hit 時 | 下記「Zenn 公開フローの手順」§rate-limit hit 時の対処 |

根拠: `AGENT_LEARNINGS.md` 2026-05-22「Zenn rate-limit は実効 24h/2本でも hit する」。release/zenn 運用フローの規約（ブランチ単方向・merge 間隔）は [`AGENTS.md`](../AGENTS.md) §「Zenn 公開フロー」を参照。

## Zenn 公開フローの手順

規約（release/zenn は main 単方向、update は単独 PR 等）は [`AGENTS.md`](../AGENTS.md) §「Zenn 公開フロー（release/zenn ブランチ経由）」が正本。本節は手順のみ示す。

```text
main                      ← 通常運用（記事執筆、レビュー反映、修正、note/Qiita 編集すべて）
  └─ release/zenn         ← Zenn deploy 対象。このブランチへの push のみ deploy 発火
       ← cherry-pick / merge       ← 公開準備が整った記事だけ意図的に流す
```

### 公開フロー例

```text
[新規記事公開]
1. PR1: docs/foo → main（記事執筆・レビュー反映、Zenn deploy 発火しない）
2. PR2: release/zenn-publish-YYYY-MM-DD → release/zenn（公開対象記事だけを cherry-pick or filtered merge）

[既存公開記事の update]
1. PR1: docs/fix-typo → main（修正反映、Zenn deploy 発火しない）
2. PR2: release/zenn-update-<slug> → release/zenn（単独 PR で update を流す。新規 publish と同 PR にしない）
```

### rate-limit hit 時の対処

- リポジトリ側に追加 commit を **作らない**（被害拡大を防ぐ）
- [Zenn お問い合わせフォーム](https://zenn.dev/inquiry) で緩和申請（公式が「移行・特殊用途では緩和可」と明言している正規ルート）
- 詳細仕様と緩和申請文案テンプレは Claude Code の auto-memory `reference_zenn_rate_limit_spec.md`（リポジトリ外）

## 媒体をまたいだ公開間隔

媒体をまたいだ公開順と間隔の目安。**公開間隔の正本は本セクション**。`/editorial-meeting` はここを参照し、数値を書き写さない。Zenn の公開制約（rate-limit）は前節が正本で、本節はそれを変えない。

| 項目 | 目安 |
| --- | --- |
| note（個人） | **2〜3 週に 1 本** |
| note の間 | **Zenn または Qiita を 1 本**入れる |
| 同テーマの近接 | 直近公開記事とテーマが近い記事は、媒体が違っても間隔を空ける |

**暫定値**（2026-10-22 設定）。公開実績と反応を見て調整する。会社公式（PRONI）の記事は本表の対象外の別枠で、本数の目標と企画の決め方は [`AGENTS.md`](../AGENTS.md) §名義と企画の入口 を正とする。

## ブラウザ経由の投稿・更新（Playwright）

izanami の新規投稿と note の公開済み記事の更新は、Playwright MCP のブラウザで行える（2026-09-24 に izanami 1本、note 2本で実施）。**agent は入力までを行い、公開・更新・保存のボタンは著者が押す**。

- **ログイン**: Playwright MCP は永続プロファイルを使うため、一度ログインすればブラウザを閉じて開き直しても残る（2026-09-24 にブラウザを再起動した後も izanami・note がログイン済みであることを確認）。Claude Code の再起動後も残る見込みだが未確認。プロファイルは起動ディレクトリごとに分かれるため、my-blog 以外から起動するとログインし直しになる。未ログインのときだけ著者に手動ログインを頼む。Google ログインも手動で行う
- **タブを分ける**: 媒体ごとに別タブで開く。入力中のタブで別ページへ移動すると、未保存の入力が消える（2026-09-24 に izanami の入力を一度失った）
- **本文は原稿ファイルから入れる**: `articles_izanami/<slug>.md` など、リポジトリの正本から Front Matter を除いた本文を入れ、入力後の文字数が原稿と一致することを確認する

### izanami の注意点

- 新規作成画面の公開スイッチは、**初期状態が「公開」**。保存前に「非公開」へ切り替えないと、そのまま一般公開される（2026-09-24 に公開状態で保存された）
- タグ入力は既存タグの自動補完が Enter で選ばれる。「OSS」と打つと「CrossValidation」が入った。登録後にタグ一覧を目視で確認する
- エディタは CodeMirror。本文は Markdown のまま入る

### note（新規入稿）

[共通手順 §B](../.claude/skills/note-export-import/SKILL.md#b-新規記事の入稿) に従いエディタへの直接入稿を標準とする。WXRは例外。エージェントは入力まで、保存・公開・インポート実行は著者が行う。

### note（公開済み記事の更新）の注意点

- 編集画面は `https://editor.note.com/notes/<note_id>/edit/`。保存（更新）するまで読者には反映されない
- 見出しは、段落の先頭で `## ` と入力すると大見出しになる。HTML の貼り付けでは見出しが段落に変わる
- Enter は段落内の改行になる。段落を分けるには Enter をもう一度押す
- HTML の貼り付けではインラインコードの書式が消え、普通の文字になる
- 更新後は `https://note.com/api/v3/notes/<note_id>` の本文で反映を確認し、リポジトリの `articles_note/published/<note_id>.md` と構成が一致するか見る

## 自律実行時のチェックリスト

agent が公開関連作業を進める際は、以下を満たすことを明示的に確認する。

1. **作業前**: `gh auth status` で active account が `s977043` であること
2. **作業前**: `gh pr list --state open` で並列セッションの重複 PR がないこと
3. **作業前**: branch-impacting 操作の直前に `git branch --show-current` で意図ブランチであること
4. **編集中**: `published:` / `private:` / `ignorePublish:` フラグの変更が含まれていないこと（含まれていたら停止）
5. **PR 作成前**: `npm run check` が PASS すること
6. **PR 作成前**: 変更ファイルが `docs/` `reviews/` `Qiita/public/*.md`（draft）`articles/*.md`（draft）に限定されていること
7. **マージ前**: `gh pr view <n> --json mergeStateStatus` で `CLEAN` であること
8. **マージ前**: CI（Content checks + Dependency review）が全て pass であること
9. **release/zenn マージ後（必須）**: Web 反映確認。以下のいずれかで記事一覧に出現することを確認:
   - Zenn 公開 API: `curl -s 'https://zenn.dev/api/articles?username=minewo&count=100' | jq '.articles[] | select(.slug=="<slug>")'`
   - 公開プロフィール: https://zenn.dev/minewo （公開記事の一覧表示）
   - Zenn 管理画面の deploy log（rate-limit hit メッセージの有無）
   - 出現しない場合は **rate-limit hit を疑う**（参照: `AGENT_LEARNINGS.md` 2026-05-22 エントリ）
10. **Qiita publish 後（必須）**: Web 反映確認。`https://qiita.com/mine_take/items/<id>` で 200 応答することを確認

## 公開後にやること（全媒体共通）

記事を公開し、公開 URL が 200 を返すことを確かめたら、次を行う。Zenn / Qiita / note / izanami で共通。

共有する目的・SNSの入口・試行と評価の考え方は [content-channel-strategy.md の SNS distribution strategy](content-channel-strategy.md#sns-distribution-strategy) を参照する。下記の引き渡し項目・投稿承認・凍結中の定期計測の扱いは変えない。

1. **リポジトリへの反映**: 公開で変わった値（Qiita の `id`・`updated_at`、note の公開状態など）を main へ PR で反映する
2. **告知の材料をまとめる**: 次の 9 項目を書く
   - URL
   - 中心の主張
   - 対比（2〜4 個）
   - 想定読者
   - 関連記事
   - 公開日時
   - commit SHA
   - 根拠の節
   - 書けないもの（本文が断定していないこと・未検証のこと）
3. **ai-marketing-os へ依頼する**: 依頼の冒頭に、その記事が「シェアしたい記事」か「残しておく記事（アーカイブ用で SNS では広めない）」かを書く。分からなければ著者に確認する。「残しておく記事」なら SNS シェアは依頼しない。そのうえで 9 項目を添えて、次の 3 つを依頼する
   - SNS シェア
   - 数値の把握（取得時刻を決めてもらい、`docs/due-items.json` に登録する）
   - 拡散の施策の検討（結果と学びを返してもらう）
   - ai-marketing-os のセッションが動いていなければ、9 項目をまとめたものを著者へ渡す
   - 投稿の承認は ai-marketing-os 側の運用に従う
4. **公開キューを更新する**: `docs/publish-queue.md` の該当行を Done にする（載っている場合）

## メトリクス再計測サイクル

> **現在凍結中**: 定期（月次）の再計測は行わない。凍結の範囲と解除条件は [`content-channel-strategy.md`](./content-channel-strategy.md) の Rolling 運用の注記と [`archive/README.md`](./archive/README.md) を正とする。以下は凍結解除後、または単発で計測するときの手順。

- **頻度**: 凍結解除後は月次または publish-queue の主要締切消化後
- **記録先**: `docs/channel-metrics/YYYY-MM-DD.md` を新規作成（既存ファイルは上書きしない＝履歴保持）
- **更新箇所**: `docs/content-channel-strategy.md` の「Data-driven channel weighting」セクションから最新スナップショットへ参照リンク差し替え
- **判断観点**:
  - DESIGN.md キラーコンテンツの PV シェア推移
  - Qiita ストック数推移（LGTM は無視）
  - note の long-tail スキ蓄積
  - Zenn 集客 2タイプ（SEO 主導 / 内バズ）の比率変化

## 関連ドキュメント

- [`content-channel-strategy.md`](./content-channel-strategy.md) — 媒体役割の正本
- [`publish-queue.md`](./publish-queue.md) — 締切付き公開キュー
- [`ultracode-quality-check-flow.md`](./ultracode-quality-check-flow.md) — 公開前の最終ゲートに使う網羅マルチエージェント品質チェックの標準フロー（実体は `.claude/workflows/ultracode-quality-check.js`）
- [`channel-metrics/2026-09-14.md`](./channel-metrics/2026-09-14.md) — 直近の実測スナップショット（前回分は [`channel-metrics/2026-05-21.md`](./channel-metrics/2026-05-21.md)）
- [`../AGENTS.md`](../AGENTS.md) — Zenn 公開フロー（release/zenn 経由）と Git 運用規約
- [`../CLAUDE.md`](../CLAUDE.md) — Claude Code 固有のツールガイド
