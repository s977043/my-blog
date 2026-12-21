---
title: AIのコードレビューを信用するのではなく、検証する：自作OSS River Reviewでレビュー基準をテストする
tags:
  - AI駆動開発
  - コードレビュー
  - ClaudeCode
  - OSS
  - CodeRabbit
private: false
updated_at: '2026-12-15T07:07:19+09:00'
id: 9e228e518be155b01bd9
organization_url_name: null
slide: false
ignorePublish: false
posting_campaign_uuid: null
agreed_posting_campaign_term: false
---

[AIが書いたコードのレビュー、どうしてる？ Advent Calendar 2026](https://qiita.com/advent-calendar/2026/coderabbit) の参加記事です。

**AI レビューの「指摘ゼロ」は、「確認して問題なし」と「そもそも確認していない」のどちらでしょうか。**

AI にコードレビューを頼んで指摘がゼロだったとき、件数だけを見ても、必要な観点をチェックしたうえで問題がなかったのか、その観点自体を見ていなかったのかは区別できません。

私が開発している OSS [River Review](https://github.com/s977043/river-review) では、レビュー基準をリポジトリに残す設計を採っています。レビューの指摘だけでなく、**どの基準で何を確認するのか、その基準はどのケースで機能すべきなのか**を扱います。

今回は例外処理のレビュー観点を一つだけ取り上げ、レビュー基準を単体テストのように検証する考え方を紹介します。

## レビュー基準を資産にする

**チームの判断基準を、コードに。** River Review ではこれを Review Judgment as Code と呼んでいます。基準をバージョン管理できる Skill（レビュー観点の定義）として切り出し、レビュー対象と実行する観点を対応づけます。

たとえば「例外を握りつぶしていないか」を確認する場合、単に「例外処理をレビューして」と依頼するだけではなく、次の項目を明文化します。

| 項目 | 決める内容 |
| --- | --- |
| 適用範囲 | アプリケーションコードの関連差分 |
| 検出対象 | 障害原因の追跡や適切なエラー処理を妨げる例外処理 |
| 非検出対象 | 適切に処理・伝播される例外 |
| 対象外 | 可観測性に関係しない変更 |
| 根拠 | 指摘箇所と理由、修正案 |

レビューに関係しない差分で毎回同じ観点を実行する必要はありません。**何を指摘しないかも、レビュー基準の一部です。**

## 例外の握りつぶしを確認する Skill

公開リポジトリに `logging-observability` という Skill があります。ログやエラーハンドリングなどを対象にするレビュー観点です。

検出対象とする入力のイメージを示します（説明用に短くしたコードで、Skill の fixture 全文ではありません）。

```typescript
try {
  await save();
} catch (error) {
  // ignore
}
```

例外が発生したとき、呼び出し側へ伝わらず、原因を調べる手掛かりも残りません。これは指摘候補になります。

一方、既存のログ方針に従い、必要な情報を安全に記録して上位へ例外を伝えるコードは対照ケースにできます。

```typescript
try {
  await save();
} catch (error) {
  logger.error("Save failed", { operation: "save" });
  throw error;
}
```

ログ出力や再送出を足すことが、すべての例外に対する正解ではありません。実際には例外の型、ログに含める情報（機密情報や個人情報は既存のマスク方針に従います）、上位レイヤーの責務も確認します。

River Review の公開 Skill では、テストで意図的に無視しているケースや、文脈を添えて再送出しているケースを誤検知しないよう、除外条件を定義しています。

## 検出するケースと検出しないケースを固定する

レビュー基準を検証するには、単体テストと同じく「入力」と「期待値」の組を用意します。River Review では、入力となる差分を **fixture**、期待する判断を記録したものを **golden** と呼びます。

![fixture の入力に対し、golden に記録した期待判断と実際の出力を比べる考え方。検出ケースと対照ケースの両方を用意する](https://raw.githubusercontent.com/s977043/my-blog/main/Qiita/public/river-review-advent-fixture-golden.png)

v1.139.5 の Skill ディレクトリには、次の入力と期待出力が用意されています。

| 入力（fixture） | 期待出力（golden） | 期待する判断 |
| --- | --- | --- |
| `01-silent-catch-happy.md` | `01-silent-catch-happy.md` | 例外の握りつぶしを指摘（検出ケース） |
| `02-proper-error-handling.diff` | `02-proper-error-handling.md` | `NO_ISSUES`（誤検知を防ぐ対照ケース） |

この表は公開されている期待判断の例をまとめたもので、今回あらためて LLM を実行した結果ではありません。また、golden を読み込んで自動採点する仕組みがあるわけではありません。同梱の Promptfoo 設定は別途 `.diff` を入力し、ファイル名やキーワードなどの条件を検査します。

[Skill と fixture / golden の実体](https://github.com/s977043/river-review/tree/v1.139.5/skills/midstream/logging-observability) を読めば、どの入力に対してどの判断を期待しているかが分かります。

## 指摘ゼロを二つに分ける

対照ケースの golden に出てくる `NO_ISSUES` と、Skill の適用条件にある `NO_REVIEW` は、どちらも指摘がない応答です。しかし意味は違います。

- `NO_ISSUES`：この観点では指摘なし、という応答です
- `NO_REVIEW`：関連差分がないなど、Skill の適用条件を満たさない場合の応答です

![AIレビューの指摘ゼロが NO_ISSUES（確認して問題なし）と NO_REVIEW（確認していない）に分かれる分岐図](https://raw.githubusercontent.com/s977043/my-blog/main/Qiita/public/river-review-advent-zero-findings.png)

冒頭の問いに対する答えは、この区別を出力として持つことです。ただし実際のレビューでは、呼び出しの失敗やスキップでも指摘ゼロになり得ます。実行結果を判定するときは、応答とあわせて対象の差分や観点の実行記録を確認し、記録が得られなければ「実行未確認」として扱います。

## 機械的な検査の評価は別のケースで行う

次に、決定論的な検査の回帰を確認するための評価コマンド（`npm run eval:fixtures`）を紹介します。リポジトリの標準ケース定義には、ログなしの `return` / `return null` を含む例外処理と、ログを出力する非検出ケースが収録されています。

```bash
git clone --branch v1.139.5 --depth 1 https://github.com/s977043/river-review.git
cd river-review
npm ci
npm run eval:fixtures
```

- Node.js 22 系が前提です。
- 評価スクリプトは、ケースに指定された観点（`planSkills`）で `dryRun: true`・`includeFallback: false` のレビュー処理を呼び出し、指摘数と、出力に `Evidence:` などの指定文字列が含まれるかを確認します。
- 確認対象は決定論的な検査の回帰に限られます（LLM のレビュー品質全体を測る実験とは別です）。

また、このコマンドは先ほどの Skill 配下の golden を一括採点する仕組みでもありません。固定版の [ケース定義](https://github.com/s977043/river-review/blob/v1.139.5/tests/fixtures/review-eval/cases.json) には、次の評価ケースが含まれています。

| 標準評価の例 | 期待する結果 |
| --- | --- |
| `catch` 内でログなしの `return;` | 指摘あり、根拠・重大度などの必須要素を確認 |
| `catch` 内でログなしの `return null;` | 指摘あり |
| ログのある `catch`（対照ケース） | 指摘0件 |

先ほど例示したコメントのみの `catch` とは別の入力なので、そのケースまで機械的に検出できるかは、この情報だけでは判断できません。評価結果が期待と異なった場合は、指摘の内容だけでなく、ケースの入力と指定された `planSkills` を確認します。

:::note info
CLI の `--phase` はケースを絞り込むフィルタではなく、評価に渡すフェーズを上書きするオプションです。この例では指定しません。
:::

## まず既存のレビューを試す

Claude Code では公開 README に従って、検証用プロジェクトで次の手順を試せます。この手順では Claude Code 自身のモデルを使うため、River Review 専用の LLM API キーは不要です（Claude Code 自体の利用条件は別です）。

```text
/plugin marketplace add s977043/river-review
/plugin install river-review@river-review-marketplace
/reload-plugins
/river-review:review-local
```

検証用リポジトリの追跡済みファイルに `catch` の例を未コミット差分として作り、出力冒頭の `対象:` でレビュー対象を確認します。ここで試せるのはローカル差分のレビューです。

:::note warn
- Marketplace から取得されるバージョンは実行時の配布状況によって変わります。ここで参照した固定版（v1.139.5）とは異なる可能性があるため、導入されたバージョンを確認してください。
- `review-local` を実行しても、必ず `logging-observability` が動くとは限りません。Skill 単位で検証するには、対応する実行経路の記録が必要です。
:::

最初から独自 Skill を作る必要はありません。既存のレビュー観点では補えない判断が繰り返し必要になったら、まずプロジェクトのルールとして残します。そのうえで、入力・期待出力・誤検知条件まで評価したくなったものを Skill に昇格させます。

## 実行状態を指摘件数と分けて記録する

River Review の Review Coverage は、必須の実行単位をどこまで完了したかを、指摘件数とは別に `complete`、`partial`、`not_executed` で記録する実験的な仕組みです。v1.139.5 の説明では観測用と位置づけられており、既定のゲート判定が自動で変わることはありません。個々の Skill や観点を確認したことまでは示さないため、記録が得られない部分は実行未確認として扱います。

| 観測・判断 | 確認する対象 |
| --- | --- |
| 指摘がない | findings の件数 |
| 必要なレビューが実行された | 対象・観点と実行状態（対応する実行経路の記録） |
| 変更を承認できる | 人または呼び出し側が判断する根拠 |

この三つは別です。一つのケースが期待出力と一致したとしても、製品全体の見落としや誤検知がゼロになったことにはなりません。

## まとめ

次のレビューから、River Review を使わなくても始められる手順です。

1. 繰り返し指摘している観点を一つ選ぶ
2. その観点で「指摘してほしい差分」（検出ケース）と「指摘してほしくない差分」（対照ケース）を、期待する判断と一緒にリポジトリに残す
3. 両方を同じ設定でレビューし、検出ケースでは該当箇所を指摘したか、対照ケースではこの観点の誤指摘がなかったかを確かめる。観点が実行されたか確かめられない場合は、未確認と記録する

レビューの判断基準を後から検証し、改善できる形にするのが River Review の狙いです。試してみて足りない観点があれば、[Issue](https://github.com/s977043/river-review/issues) での改善提案を歓迎します。

- [River Review の GitHub](https://github.com/s977043/river-review)
- [Starter Cookbook](https://river-review.the3396.com/guides/starter-cookbook/)
- [代表スキルのショーケース（固定版）](https://github.com/s977043/river-review/blob/v1.139.5/pages/guides/representative-skills.md)

## 関連記事

- [AIレビューを3回重ねても、見落としは残った。確認の質は何で決まるのか（note）](https://note.com/mine_unilabo/n/nf4a30bdbb91d)。3本のレビューが同じ方法で差分を作り、同じ箇所を見落とした経緯をまとめました。
- [River Reviewのコア設計：チームのレビュー基準を再現できる形で残すには（Zenn）](https://zenn.dev/minewo/articles/river-review-core-design)
