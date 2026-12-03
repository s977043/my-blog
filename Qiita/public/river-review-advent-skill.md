---
title: "AIのコードレビューを信用するのではなく、検証する：自作OSS River Reviewでレビュー基準をテストする"
tags:
  - AI駆動開発
  - コードレビュー
  - ClaudeCode
  - OSS
  - テスト
private: true
updated_at: null
id: null
organization_url_name: null
slide: false
ignorePublish: true
posting_campaign_uuid: null
agreed_posting_campaign_term: false
---

[AIが書いたコードのレビュー、どうしてる？ Advent Calendar 2026](https://qiita.com/advent-calendar/2026/coderabbit) の参加記事です。

**AI レビューの「指摘ゼロ」は、「確認して問題なし」と「そもそも確認していない」のどちらでしょうか。**

AI にコードレビューを頼んだ結果、指摘がゼロだったとします。必要な観点を確認して問題がなかったのか、それとも、そもそもその観点を確認しなかったのか。指摘の件数だけでは、この二つを区別できません。

私が開発している OSS [River Review](https://github.com/s977043/river-review) では、レビュー基準をリポジトリに残す設計を採っています。レビューの指摘だけでなく、**どの基準で何を確認するのか、その基準はどのケースで機能すべきなのか**を扱います。

今回は例外処理のレビュー観点を一つだけ取り上げ、レビュー基準を単体テストのように検証する考え方を紹介します。

## レビュー基準を資産にする

River Review の中心は Review Judgment as Code です。チームの判断基準をバージョン管理できる Skill（レビュー観点の定義）にして、レビュー対象や実行する観点と結びつけます。

たとえば「例外を握りつぶしていないか」を確認する場合、単に「例外処理をレビューして」と依頼するだけではなく、次を決めます。

| 項目 | 確認する内容 |
| --- | --- |
| 適用範囲 | アプリケーションコードの関連差分 |
| 検出対象 | 障害原因の追跡や適切な処理を失う例外処理 |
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

例外が発生したとき、呼び出し側へ伝わらず、原因を調べる手掛かりも残りません。これは指摘する候補です。

一方、既存のログ方針に従い、必要な情報を安全に記録して上位へ例外を伝えるコードは対照ケースにできます。

```typescript
try {
  await save();
} catch (error) {
  logger.error("Save failed", { operation: "save" });
  throw error;
}
```

ログ出力や再送出を足すことが、すべての例外に対する正解ではありません。実際には例外の型、ログに含める情報（機密情報や個人情報は既存のマスク方針に従う）、上位レイヤーの責務も確認します。

River Review の公開 Skill では、テストで意図的に無視する場合や文脈を伴って再送出する場合などを誤検知しないための条件を定義しています。

## 検出するケースと検出しないケースを固定する

レビュー基準を検証するには、単体テストと同じく「入力」と「期待値」の組を用意します。River Review では、入力となる差分を **fixture**、期待する判断を記録したものを **golden** と呼びます。

![fixture を Skill に通した実際の出力を golden と照合する流れ。検出ケースと対照ケースの両方を用意する](https://raw.githubusercontent.com/s977043/my-blog/main/Qiita/public/river-review-advent-fixture-golden.png)

v1.139.5 の Skill ディレクトリには、次の入力と期待出力が存在します。

| 入力（fixture） | 期待出力（golden） | 期待する判断 |
| --- | --- | --- |
| `01-silent-catch-happy.md` | `01-silent-catch-happy.md` | 例外の握りつぶしを指摘（検出ケース） |
| `02-proper-error-handling.diff` | `02-proper-error-handling.md` | `NO_ISSUES`（誤検知を防ぐ対照ケース） |

この表は公開されている期待出力であり、今回あらためて LLM を実行した結果ではありません。

ここで、指摘ゼロに二つの意味があることが出てきます。

- `NO_ISSUES`：観点を適用し、確認したうえで問題がなかった
- `NO_REVIEW`：関連する差分や入力がなく、観点を実行していない

![AIレビューの指摘ゼロが NO_ISSUES（確認して問題なし）と NO_REVIEW（確認していない）に分かれる分岐図](https://raw.githubusercontent.com/s977043/my-blog/main/Qiita/public/river-review-advent-zero-findings.png)

冒頭の問いに対する答えは、この区別を出力として持つことです。[Skill と fixture / golden の実体](https://github.com/s977043/river-review/tree/v1.139.5/skills/midstream/logging-observability) を読めば、どの入力に対してどの判断を期待しているか確認できます。実際の出力が期待と合うかは、対象の実行経路で確認します。

## 機械的な検査の評価は別のケースで行う

次に、決定論的な検査の回帰を確認する入口があります。リポジトリには `npm run eval:fixtures` という評価コマンドがあり、標準ケース定義には、ログなしの `return` / `return null` を含む例外処理と、ログを出す非検出ケースが収録されています。

```bash
git clone --branch v1.139.5 --depth 1 https://github.com/s977043/river-review.git
cd river-review
npm ci
npm run eval:fixtures
```

- Node.js 22 系が前提です。
- 評価スクリプトは各ケースの `planSkills` を指定し、`dryRun: true`、`includeFallback: false` でレビューを呼び、指摘数や必須の出力要素を照合します。
- LLM のレビュー品質全体を測る実験ではありません。

このコマンドは、先ほどの Skill 配下の golden をそのまま一括採点するわけではありません。固定版の [ケース定義](https://github.com/s977043/river-review/blob/v1.139.5/tests/fixtures/review-eval/cases.json) には次の観測点があります。

| 標準評価の例 | 期待する結果 |
| --- | --- |
| `catch` 内でログなしの `return;` | 指摘あり、根拠・重大度などの必須要素を確認 |
| `catch` 内でログなしの `return null;` | 指摘あり |
| ログのある `catch`（対照ケース） | 指摘0件 |

例示したコメントだけの `catch` とは別の入力なので、コメントだけのケースまで機械的に検出できるとは、この情報からは言えません。評価結果が期待と異なった場合は、指摘の内容だけでなくケースの入力と選択された観点を確認します。

:::note info
CLI の `--phase` はケースを絞り込むフィルタではなく、評価に渡すフェーズの上書きです。この例では指定しません。
:::

## まず既存のレビューを試す

Claude Code では公開 README に従って、検証用プロジェクトで次を試せます。

```text
/plugin marketplace add s977043/river-review
/plugin install river-review@river-review-marketplace
/reload-plugins
/river-review:review-local
```

:::note warn
- Marketplace から取得される版は実行時の配布状態によります。ここで参照した固定版（v1.139.5）とは別に、導入版を確認してください。
- この経路では Claude Code 自身のモデルを利用するため、River Review 専用の LLM API キーは不要です（Claude Code 自体の利用条件は別です）。GitHub Actions などでヘッドレス LLM を利用する経路とは前提が異なります。
- `review-local` を呼ぶだけで `logging-observability` の実行が保証されるわけではありません。特定の Skill が実行されたかは、差分や選択された観点、対応する実行記録で確認してください。
:::

最初から独自 Skill を作る必要はありません。既存のレビュー観点で不足する判断が繰り返し出たときに、まずプロジェクトのルールとして残し、入力・期待出力・誤検知条件を評価したくなったものを Skill に昇格させます。

## 指摘ゼロは完了の証拠ではない

River Review の Review Coverage は、レビューが対象と観点をどこまで実行したかを、指摘件数とは別に `complete`、`partial`、`not_executed` で記録する実験的な仕組みです。v1.139.5 の説明では観測用であり、既定のゲート判定を自動的に変更するものではありません。

| 観測・判断 | 確認する対象 |
| --- | --- |
| 指摘がない | findings の件数 |
| 必要なレビューが実行された | 対象・観点と実行状態（対応する実行経路の記録） |
| 変更を承認できる | 人または呼び出し側が判断する根拠 |

この3つは別です。期待出力に合った一つのケースがあっても、製品全体の見落としや誤検知がゼロになったとは言えません。逆に、指摘がなかったという事実だけでは、レビューが確認したのか未実行だったのかを判定できません。

## まとめ

次のレビューから、River Review を使わなくても始められる手順です。

1. 繰り返し指摘している観点を一つ選ぶ
2. その観点で「指摘してほしい差分」と「指摘してほしくない差分」を一つずつリポジトリに残す
3. 今使っている AI レビューに両方を通し、前者で指摘あり、後者で指摘なしになるかを確かめる

レビューの判断基準を後から確かめ、改善できる形にすることが、River Review で実現したいことです。試して不足した観点があれば、[Issue](https://github.com/s977043/river-review/issues) で改善提案を歓迎します。

- [River Review の GitHub](https://github.com/s977043/river-review)
- [Starter Cookbook](https://river-review.the3396.com/guides/starter-cookbook/)
- [代表スキルのショーケース（固定版）](https://github.com/s977043/river-review/blob/v1.139.5/pages/guides/representative-skills.md)
