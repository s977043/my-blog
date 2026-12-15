# 公開前校正・表示確認: fabric-broken-aggregate-checks

- 対象: `articles/fabric-broken-aggregate-checks.md`
- 校正日: 2026-12-15
- shasum (SHA-1): `bc47f27a4ab176e90adee84124c4452b3f039a61`
- Git blob: `0bc52c6adae60912d0e8a9f9bc096bcd79d8af36`
- 対象 commit: `2fac3c8a8cd30ea29be7ffa726043045c7474830`
- 実施方法: GPT-6.2 による全文精読・原典の固定 commit 照合・Zenn CLI 0.5.20 + Playwright でのプレビュー。Claude Code の ultracode ワークフローや review-improve-loop の実行結果ではない。

## 校正・事実照合

- EXP-001 の 18 Run/9ペア、16 Run/8ペア、失敗試行3件、平均ペア比 2.21/2.22、集計 SHA-256 を DAT #351 の証跡と照合。実測 1 回を一般化しない。
- 合成7ケースは正常系を含む。ローカルテスト、クラウド実測、エクスポート再現を区別。今回 Fabric 自体は再実行していない。
- clone を固定 commit にし、Snapshot ID のシェル引用、第二セルの生成、実行後の Notebook export、専用 Lakehouse の注意点を補正。
- DAT のコード・記録を参照。公式コンテスト開催期間・応募条件、Microsoft Learn 試用容量条件を確認。応募操作は未実施。
- 記事の独自性は移行先で故障を検出する過程と検査自体の失敗。一般論や新規分析結果に水増ししない。

## 表示確認

- Zenn CLI 0.5.20 でデスクトップ 1280px と本文のモバイル相当 390px（CLI エディターのサイドバーを除去）のレンダリングを確認。
- Mermaid の外部埋め込みが環境から読めなかったため同じ構成を縦型 PNG に置換。3画像すべてロード成功、390px で本文横幅の溢れなし。9表・7コードブロックを確認。ログ画像の細字はモバイルでは拡大閲覧が必要だが主要数値は本文にもある。
- 公開後の本番 URL、実際の Zenn スマートフォン表示、最新 CI は別途確認する。

## 判定

指摘の反映は済み。記事公開の著者指示は受領済み。CI、公開ペース、公開段 PR の著者ゲートを別途確認する。実際の公開はまだ行っていない。
