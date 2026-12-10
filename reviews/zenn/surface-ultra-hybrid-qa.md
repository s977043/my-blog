# articles/surface-ultra-hybrid-qa.md の記事レビュー

> Zennカテゴリー: Tech
> 構成タイプ: 設計・アーキテクチャ（構想）
> 2026-12-11 / PR登録前の改訂稿v4
> Plan: article_seeds/ai-driven-development/2026-12-11-surface-ultra-hybrid-qa.md (zenn/surface-ultra-hybrid-qa)

## レビュー方針

会話内で作成したv3の構成・技術的な境界を継承し、構想部門の問いである「もしSurface Laptop Ultraを手に入れたら」を先に示す。著者の中心主張を変えず、未確認の本人の体験を作らない。今回の点検は同一担当が複数視点で行ったレビューであり、新規の独立エージェントレビューではない。

## チェック結果

| 観点 | 状況 | コメント |
| --- | --- | --- |
| Webディレクター | OK | タイトル・冒頭に入手後の構想と読者の課題を配置。6章構成に整理 |
| Web編集者 | OK（実表示未検証） | AATは共通ルールの提供元として短く説明。JSONを合成例と明示 |
| Webエンジニア | OK（設計案） | 既存Runnerの実行・LLM分析・独立QA・承認を分け、送信許可と採否条件を維持 |
| 技術的事実検証 | 一部未検証 | 公開資料と固定コミットを確認。Surfaceでの動作・品質・性能・費用は未実測 |

## 根拠一覧

| 記事の箇所 | 主張 | 一次情報 | 確認結果 |
| --- | --- | --- | --- |
| 冒頭 | 構想部門の対象 | https://zenn.dev/contests/zennfes-autumn-2026-microsoft / https://zenn.dev/events/zennfes-autumn-2026 | 公式の検索取得結果で確認。直接取得できないページあり |
| L63 | RTX Spark N1X・最大128GBの選択肢 | https://www.microsoft.com/ja-jp/surface/devices/surface-laptop-ultra/ / https://www.microsoft.com/ja-jp/store/configure/surface-laptop-ultra/8wg5vqp0x4b8 | 公式製品・構成情報を確認 |
| L53 | QA証拠の判定理由と独立性unknownの扱い | https://github.com/s977043/river-review/blob/9333fa20cc72282804850f8386191015898d11a4/src/lib/qa-evidence.mjs | 固定コミットのソース読み取りで確認。テスト・実行は未実施 |
| モデル候補 | 公開モデル・API ID | https://huggingface.co/Qwen/Qwen3.5-9B / https://openai.com/open-models/ / https://platform.claude.com/docs/en/models/sonnet-5-5/overview | 公開資料を確認。端末での動作は未検証 |
| 合成ケース | JSON構文・証拠IDの参照対応 | 本文中の2つのJSON | JSON.parse成功、存在するIDを受理、存在しないIDに変更した負例を拒否。LLM実行ではない |

## 指摘コメントと対応

### high: コンテストの問いを冒頭に出す
- 対応済み: 「もしSurface Laptop Ultraを手に入れたら」をタイトルと冒頭へ。入手後の最小ステップを比較章の入口へ移動。

### high: AATの位置付けと公開範囲
- 対応済み: 個人の開発資産ライブラリと説明し、非公開のスキル名・内部文書リンクを削除。公開OSS River Reviewのコードを補足根拠に追加。Surface上での統合済み主張はしない。

### medium: 公式資料の参照先
- 対応済み: 再取得できないSurface技術仕様URLを日本向け公式製品・構成選択ページに差し替え。Claude Sonnet 5.5の個別公式ページを利用。

### medium: 合成例の再現性と意味の境界
- 対応済み: 架空の実行コマンドを実際に実行できる手順とは扱わない。JSON構文・参照の正常例と負例を確認。モデル評価やE2E実行結果ではないことを明記。

## 検証

- Front Matter: published: false、タイトル51文字、本文6章。
- Article Plan: 対応Seed・Why・What・Evidence Boundary・out_of_scopeを点検。
- Article Graph: ベースの生成済みノードを入力に、現行生成ロジックの同等処理で再生成。変更前JSON/Markdownが既存ファイルと一致、33 → 34 Seed。全Seedをチェックアウトして公式スクリプトを実行したわけではない。
- GitHubへの直接cloneはネットワーク制限で失敗。リポジトリ全体の `npm run check`、公式Graph再生成・照合、PR競合チェック、ZennのPC/スマホ実表示は未実施。CIおよび後続の公開前確認に委ねる。
- 実機・モデル・APIは起動していない。本文の数値は構想・候補・公式仕様の範囲。

## 総合評価

Draft PRとしてレビューに回す条件は満たす見立て。公開承認ではない。実表示、著者自身の意図の確認、公開情報と非公開情報の境界、CIおよび応募条件の最終確認が残る。マージ・Zenn公開・応募は行わない。
