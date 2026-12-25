---
title: 'アジャイルでAI駆動開発をどう回すか: PlanGateの考え方とテンプレート'
tags:
  - AI駆動開発
  - ClaudeCode
  - TDD
  - アジャイル
  - スクラム
private: false
updated_at: '2026-10-29T18:49:54+09:00'
id: 6041bbc2659412341d54
organization_url_name: null
slide: false
ignorePublish: false
posting_campaign_uuid: null
agreed_posting_campaign_term: false
---

AIコーディングエージェントを実務で使い始めると、かなり高い確率で同じ壁にぶつかります。

- 頼んでいない変更まで広げる
- テストを後回しにする
- 失敗しても別ルートでごまかして進める
- セッションが切れると、どこまでやったか分からなくなる

モデルが賢くなるほど、この問題は自然には消えません。
むしろ、もっともらしい理由で逸脱を合理化できるぶん、運用は難しくなります。

必要だったのは、AIに「ちゃんとやって」とお願いすることではなく、**安全に走らせるためのハーネスを先に設計すること**でした。
自分はこの発想を `ハーネスエンジニアリング` と捉えています。そして、その考えをフローにしたのが PlanGate です。

### 想定読者

- AIコーディングエージェントを実務・チーム開発で使っている方
- スクラム / アジャイル運用に AI 駆動開発を載せたい EM・スクラムマスター
- 「AIの逸脱をプロンプトで何とかしようとして限界を感じた」方

### 先に結論

実装前に、何を変え、何を変えず、どう確かめるかを決めます。
承認付きの標準フローでは、既存の PBI をもとに担当者と AI が計画と受入条件を確認し、必要な承認を得てから実装に進みます。Marketplace 版には承認を強制する Hook は同梱されません。

:::note info
本記事は、note に掲載した [AIコーディングの暴走を「仕組み」で止める — PlanGateという開発フロー](https://note.com/mine_unilabo/n/n3aae6b5467b9) と同じ PlanGate を題材に、Qiita 向けに「アジャイル運用にどう乗せるか」へ角度を変えて再構成したものです。
:::

## なぜPlanGateにたどり着いたのか

最初は、プロンプトを工夫すれば改善できると思っていました。
でも実際には、次のような問題が繰り返し起きました。

- スコープが少しずつ広がる
- テストが後付けになる
- 実装後に仕様のズレが見つかる
- 会話が切れると作業状態が消える

どれも個別の注意で防ぐには限界があります。
根本原因は、AIの能力不足というより、**ワークフローが未設計なこと**でした。

つまり、必要だったのはモデルの追加能力よりも、AIの行動範囲を制御する仕組みでした。
特に、スクラムで扱っている PBI の情報をそのまま AI 実行の制御点へつなぐことが重要だと分かってきました。

## PlanGateとは何か

**AI駆動開発の品質を、計画からつくる。**

たとえば「保存ボタンの文言だけを変える」という PBI なら、表示の変更と、保存時の送信内容が変わらないことを受入条件にします。計画の時点でここまで決めれば、実装後に何を確かめるかが分かります。

承認付きの標準フローでは、原則として承認権限を持つ担当者本人が着手を判断します。AI は ToDo で進捗を管理し、受入条件に対応するテスト結果を残します。タスクにチェックが付いても、テストが未実行なら結果は未確認です。

この意味で PlanGate は、AIコーディングに対するハーネスエンジニアリングの一例だと考えています。
自由に任せる前に、どこで止まり、どこで確認し、どこまで自動で進めてよいかを先に設計します。

この記事では、PlanGateの考え方を短く共有した上で、`PBI → 計画 → レビュー → 実行` の流れをどう設計するか、そのまま使えるテンプレートと運用手順をまとめます。

## この記事で扱うもの

- `PBI INPUT PACKAGE` の最小テンプレート
- `plan.md / todo.md / test-cases.md / review-self.md / review-external.md / status.md` のひな形
- 3コマンド運用の使い方
- レビュー時に見るチェックリスト

## 最小構成

まずはディレクトリをこう置くと扱いやすいです。

```text
docs/working/TASK-XXXX/
├── pbi-input.md
├── plan.md
├── todo.md
├── test-cases.md
├── review-self.md
├── review-external.md
└── status.md
```

この構成のポイントは、会話ログではなくファイルを正本にすることです。
セッションが切れても、ファイルが残っていれば再開できます。

## PBI INPUT PACKAGE

AIにいきなり実装させず、まず人間が入力を揃えます。
最初これを省いて AI に丸投げしたとき、スコープが静かに膨らんだので、入力を先に固定する形へ落ち着きました。まずはこの最小版で十分です。

```markdown
# PBI INPUT PACKAGE

## Context / Why

なぜこの変更が必要かを書く

## Scope

### In scope

- ここに含める

### Out of scope

- ここには含めない

## Acceptance Criteria

- 完了条件を箇条書きで書く

## Notes from Refinement

- リファインメントで決まったことを書く

## Estimation Evidence

- 見積もりの根拠を書く
```

このファイルで固定したいのは次の3点です。

- なぜやるか
- 何をやるか、何をやらないか
- どうなったら終わりか

ここは、まさにアジャイル開発やスクラムでバックログに載せている情報と重なります。
自分は、既存のバックログ運用を捨てるのではなく、その上に AI 駆動開発をフィットさせる仕組みとして PlanGate を考えています。

- `Context / Why` は、そのPBIに取り組む理由
- `In scope / Out of scope` は、今回のスプリントで触る範囲と触らない範囲
- `Acceptance Criteria` は、Done を判断する基準
- `Notes from Refinement` は、会話で決まった補足条件
- `Estimation Evidence` は、分割や見積もりの根拠

言い換えると、PlanGate はアジャイル開発に AI 駆動開発を低コストで導入するための橋渡しです。
新しい管理様式を別に作るのではなく、PBI の文脈を保ったまま AI に渡せる形へ整えることを重視しています。

## plan / todo / test-cases

`plan` フェーズでは、実装前にこの3点を揃えます。計画だけ書いてテストを後回しにした回ほど作業が滑ったので、3点をセットで先に置くようにしています。

```markdown
# plan.md

- 変更の目的
- 実施ステップ
- 依存関係
- リスク

# todo.md

- [ ] 1. 仕様確認
- [ ] 2. 実装
- [ ] 3. テスト
- [ ] 4. レビュー

# test-cases.md

- Case 1: 正常系
- Case 2: 異常系
- Case 3: 境界値
```

テストケースを `plan` の成果物として扱うことで、レビュー時に「受入基準がテストに落ちているか」を機械的に確認できます。

## レビュー用テンプレート

セルフレビューと外部レビューは、同じ観点を別々の視点で見るために置いています。
`plan` を作った直後に `review-self.md` を作り、`exec` に進む前に `review-external.md` を通すと、承認前の見落としを減らしやすくなります。

```markdown
# review-self.md

- スコープ外の変更はないか
- 受入基準を満たしているか
- テストは十分か
- 後戻りしやすい設計か

# review-external.md

- 観点が重複していないか
- 手順が曖昧でないか
- 追加で壊れそうな箇所はないか
```

人間が見るのは `review-self.md` ではなく、`plan.md` と `review-external.md` を通した後です。

## status.md

セッション切れ対策は、仕組みとして最小で十分です。

```markdown
# status.md

- phase: plan
- done:
  - PBI作成
- next:
  - 受入基準の確認
- blockers:
  - なし
```

ここで大事なのは、会話の記憶ではなくファイルに状態を残すことです。

## 3コマンド運用

実際の操作はこの3つに絞ると運用しやすいです。
`/working-context` と `/ai-dev-workflow` は、PlanGate の Claude Code Plugin に含まれるスラッシュコマンドです。Claude Code のセッション内で次の2行を実行すると使えるようになります（Codex での導入など、ほかの方法は [PlanGate の README](https://github.com/s977043/plangate#readme) を参照してください）。

```text
/plugin marketplace add s977043/PlanGate
/plugin install plangate
```

`plan` の中で `plan.md / todo.md / test-cases.md / review-self.md / status.md` まで作り、人間レビューの前に `review-external.md` を追加してから `exec` に進みます。

```text
# 1. 作業コンテキスト作成
/working-context TASK-XXXX

# 2. Plan + ToDo + Test Cases生成
/ai-dev-workflow TASK-XXXX plan

# 3. 承認後に実行
/ai-dev-workflow TASK-XXXX exec
```

「3コマンドしかない」のにレビュー工程が抜けないのは、レビューをコマンドではなく成果物として管理しているからです。
ここをファイルに落としておくと、承認の根拠もセッション再開時の状態も残せます。

## レビューのチェックリスト

公開リポジトリのテンプレートを引用する場合も、全文よりこのくらいの粒度が扱いやすいです。

- スコープ外の変更が混ざっていないか
- 受入基準がテストケースに落ちているか
- 例外処理が曖昧になっていないか
- 後から分割しやすいか
- セッションが切れても再開できるか

## この記事で持ち帰れること

- AI 駆動開発をアジャイルに載せるときは、自由度より先に制御点を設計する
- PBI の情報は、そのまま AI 実行の入力と承認基準に変換できる
- PlanGate は、既存のスクラム運用を壊さずに AI 駆動開発を入れるための実装例として使える

## 参考

- [PlanGate GitHub](https://github.com/s977043/plangate)
- [note: PlanGate の背景 / 問題意識](https://note.com/mine_unilabo/n/n3aae6b5467b9)

## 自社メディア

:::note info
[Growth Lab](https://the3396.com/) - AIエージェント開発、SEO最適化、仕様駆動開発の検証ログを、代表記事からすぐ読み進められる形で整理しています。
:::

## 関連記事

:::note info
- [AIの止まり方を「数字で見る」ようにした体験：PlanGate v8.6.0でMetrics v1とGovernanceを入れた話](https://qiita.com/s977043/items/5ebff79112ecf1af872c) - この記事の考え方をv8.6.0でどう計測・統制に落としたかの実践編です。
- [仕様を揃えて止めない：マルチエージェント開発の3原則（SDD・TDD・ノンブロッキング）](https://zenn.dev/minewo/articles/sdd-tdd-nonblocking-agent) - 仕様駆動開発の考え方をAI運用の制御点に落とし込む記事です。
- [Next.js App Router時代のAI-driven TDD：実践的な最小ループと具体的な実装パターン](https://zenn.dev/minewo/articles/ai-driven-tdd-nextjs) - 実装前にテストを固めるAI-driven TDDの具体例です。
- [GitHubにAI開発チームメイトを迎えよう — Gemini CLIでレビュー時間を1/3に短縮する方法](https://zenn.dev/minewo/articles/gemini-cli-github-actions-zenn-article) - レビューとIssue対応をAIに任せる運用例です。
:::
