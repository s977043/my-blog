---
name: article-author-intent
description: 記事の初稿レビュー、改稿、校正、note最終確認、価値向上、レビュー指摘の反映で、著者の3問・Planとの整合・改稿後の読者価値を確認する。記事以外のレビューには使わない。
---

# Article author intent（Codex入口）

共通の実行契約はリポジトリルートの `docs/content-channel-strategy.md`「初稿後の著者確認（3問）」と `docs/article-lifecycle-contract.md`。先に読む。ここで編集ルールを再定義しない。

- 対象記事のパスを確定して、ルートから `node scripts/check-article-author-intent.js <article-path>` を実行。JSONは証拠であり、人間の承認ではない。出力と正本に沿って停止・確認・続行を判断する。
- 正本の「ホスト共通の実行契約」に従い、内容・媒体に応じた既存のレビュー契約を読む。Claude専用の Workflow / Task / slash command は実行しない。Codexで利用できる機能で同じ工程と記録を実施し、代替不能な独立レビューや照合は未検証とする。
- 編集前後の比較、初見読者の独立確認、著者への報告は正本に従う。公開・マージ・会社公式情報の制約は AGENTS.md を優先する。
