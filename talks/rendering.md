# 登壇資料のレンダリング運用

Issue [#1090](https://github.com/s977043/my-blog/issues/1090) の第1段階。既存の [Talk Workflow](README.md)、[Visual Design System](DESIGN.md)、Source CheckとRender QAの責務を変更しない。

## 準備

- Node.js（リポジトリの実行環境に合わせる）
- Marp CLI **4.5.1**（[公式リリース](https://github.com/marp-team/marp-cli/releases/tag/v4.5.1)）
- 対応ブラウザ（例: macOS上のGoogle Chrome）と必要な日本語フォント

Marpは公式配布からバージョンを確認して別途導入する。導入方法は [Marp公式ガイド](https://marp.app/)、[CLI README](https://github.com/marp-team/marp-cli) を参照。システムやルートの依存関係を勝手に変更しない。

```bash
marp --version
npm run test:talk-render
npm run render:talk -- _render-smoke
```

実行ファイルがPATH上にない場合:

```bash
MARP_BIN=/absolute/path/to/marp npm run render:talk -- _render-smoke
```

ラッパーは自動インストールをせず、バージョン不一致、CLI不在、実行失敗、PDF不在・非PDFヘッダー、生成中のdeck変更をエラーにする。HTML・PPTX・カスタムテーマの設定ファイル対応は対象外。CLIのみ固定しており、ブラウザ・フォント・依存関係・PDFメタデータまでの完全な再現性やバイト一致は保証しない。

## 実際の登壇資料

```bash
npm run check:talk -- <slug>
npm run render:talk -- <slug>
```

作成途中でも生成コマンドを使えるが、Source Checkを省略したまま最終判定をREADYにしない。合成スモークは完成した登壇資料ではなく、通常の全件Source Checkから除外されるアンダースコア始まりのディレクトリに置く。

生成結果は毎回別の `talks/<slug>/build/render-*/` に保存する。既存成果物を上書きしない。成功時は `deck.pdf` と `manifest.json` が生成される。失敗した試行に残ったPDFやディレクトリを成功成果物として使用しない。

manifestにはCLI出力、Node/OS/architecture、生成日時、実行コマンド、deckとPDFのSHA-256、標準出力・標準エラーを記録する。PDFヘッダーの確認は完全なPDF構造検査ではない。生成完了の記録だけであり、Source / Render / Rehearsal VerificationはUNVERIFIEDのままにする。図やテーマなどの入力資産全体のハッシュ、ブラウザ・フォントのバージョンは必要に応じて別途記録する。

## 安全境界

- このリポジトリはpublic。Draft PRや非mainブランチも公開される。未公開応募、非公開の会社情報、認証情報、未許諾の資料をpushしない。
- buildはGit管理対象外。manifestには絶対パスや実行ログが入るため、そのまま公開しない。証跡をPRに載せる場合は公開可能な内容だけを抽出する。
- ローカルファイルアクセスは既定で無効。画像などが必要で、内容と参照先を確認済みの信頼できるdeckだけ、明示的に許可する。

```bash
npm run render:talk -- <slug> --trusted-local-assets
```

- このフラグはサンドボックスではない。信頼できない入力はホスト環境でレンダリングせず、秘密情報やネットワークへのアクセスを制限した隔離環境を使用する。既定設定でも外部URLへの通信を遮断する機能はない。
- リポジトリ設定ファイルは自動読み込みしない。カスタムテーマの採用はPoC後に別途検討する。

## 検証

### オフライン自己テスト

`npm run test:talk-render` は模擬CLIで実行する。依存関係の追加取得は不要。正常生成、manifestのハッシュ、実行単位の分離、警告の記録、ローカルファイル許可の既定値と明示指定、パストラバーサル、CLI不在、バージョン違い、実行失敗、PDF欠落、不正ヘッダー、生成中のdeck変更を確認する。実際のPDFは生成・検査しない。

### 実環境スモーク（未実施）

1. 上記の `_render-smoke` をmacOSで生成する。
2. PDFを開き、3ページすべての日本語、コード、余白、折り返し、見切れを確認する。
3. ブラウザのバージョン、フォント、確認日時、manifest、警告、目視確認の範囲を記録する。
4. 意図的な長文・画像欠落をローカルの別スモークで試し、既存の [talk-render-qa](../.claude/skills/talk-render-qa/SKILL.md) で発見できるかを確かめる。
5. 実測の証跡がなければRender VerificationはUNVERIFIED。発表者本人の実リハーサルなしにRehearsal VerificationをPASSにしない。

## 次のPoC

PlanGateの既存10分LT原本は今回の調査ではリポジトリ内の実体・公開可否を確定できなかったため、架空の登壇実績で置き換えない。著者が提供する公開可能な原本を基準とし、既存Talk Contractを維持してMarpに再構成する。

比較項目: 修正・再生成の作業時間、視認性、技術内容の一致、生成失敗・欠落の検出、リハーサルの実測時間。数値を測定するまでは改善効果を断定しない。共通テーマ、図解の再利用、CFPと振り返りの拡張は実際のPoC結果に基づき選ぶ。

## 今回の検証記録

- ベース: `271c99e2053882ebec42170222616443ee8e6c66`
- Node.js v22.16.0（Linux）、`node --check` と `node scripts/render-talk.js --self-test`: PASS。検証したスクリプトのGit blob SHA: `27d93550221fbdc0d202790ae35e8b4bd93a0be0`。
- 実Marp CLIは未導入、実行環境からGitHub/npmへの直接接続不可。実レンダリング、既存全件CI、実リハーサルは未実施。
- 計画の保守性・QA・安全性は同一セッション内の複数観点で点検した。独立エージェントレビューとしては扱わない。
