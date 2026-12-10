---
title: "AIレビューの「指摘しない」を設計する：River ReviewのSkillに置いた3つの条件"
emoji: "🔕"
type: "tech"
topics: ["ai駆動開発", "codereview", "claudecode", "aiエージェント"]
published: false
---

AIレビューのSkill（AIに渡すレビュー手順を書いた `SKILL.md`）やルールに指摘条件を足すと、対策済みのコードや担当外の話まで指摘されることがあります。

この記事では、私が開発しているOSS [River Review](https://github.com/s977043/river-review) のSkillを1つ読みながら、指摘しない理由を**「レビューしない」「担当しない」「満たしている」の3区分に書き分ける**方法と、例を使った確かめ方の落とし穴を整理します。事例は指摘1件が基準で、誤指摘が減るかは未検証です。

## マスク漏れの指摘をSkillの基準にした

AIの応答のパースに失敗した場合に調べられるよう、保持していた生の応答 `debug.rawLlmOutput` をログに出力する行を足しました。

画面に表示するコメントは、秘密情報をマスクする `redactSecrets` に通していましたが、`debug.rawLlmOutput` はマスクしないまま保持していました。新しい出力経路についてGemini Code Assistの指摘を受け、値を格納する時点でマスクするように直しました（[PR #1529](https://github.com/s977043/river-review/pull/1529)）。

```js
// 直す前
debug.rawLlmOutput = output;

// 直した後
debug.rawLlmOutput = redactSecrets(output);
```

ログに出す側ではなく、格納する側で直しました。こうすると、あとから値を使う処理が増えても、受け取るのはマスク済みの値です。

この判断を、ログと可観測性を見るSkill `logging-observability` に追加しました。以下で引用するSkillの内容は、commit [`583cdd50`](https://github.com/s977043/river-review/tree/583cdd50b093680c06c80747066fb8f2b27f1e15/skills/midstream/logging-observability) 時点のものです。追加した確認の問いは次のとおりです。

> この diff が新設する出力・保持経路は、同種データの既存経路が通しているマスク処理を通っているか

## 「指摘しない」を3か所に分ける

問いを足すだけだと、デバッグ用の値を格納する行まで、一律に指摘されるおそれがあります。このSkillでは、指摘しない側を3か所に分けて書いています。

![実行前ゲート（レビューしない）、Non-goals（担当しない）、False-positive guards（指摘しない：満たしている）を確かめ、どれにも当たらず問題があれば指摘する図](/images/review-skill-not-to-flag/three-filters.png)

この図は書き分けを整理したもので、実際の判定がこの順番で進むとは限りません。

### 1. 実行前ゲート：レビューしない

> このスキルは以下の条件がすべて満たされない限り`NO_REVIEW`を返す。
>
> - 差分にアプリケーションコード（`src/`, `lib/`, `*.js`, `*.mjs`, `*.ts`, `*.tsx`）の変更が含まれている
> - 差分にエラーハンドリング、ログ出力、リトライ/フォールバック/キャッシュのいずれかに関連するコードが含まれている
> - inputContextにdiffが含まれている

関係のない差分には、この観点を適用しません。`NO_REVIEW` は「確認して問題なし」ではなく「確認していない」という意味です。

### 2. Non-goals（やらないこと）：担当しない

> - ログ基盤の選定や詳細設計の議論は避ける。
> - 既存のログ出力に対する一般論的な「secret をログに出すな」指摘（マスク処理の迂回を伴わないもの）は対象外。

既存のログ出力に「秘密情報をログに出すな」と言うのは大事な話ですが、この項目では扱いません。プロジェクト固有の秘密情報パターンの検出はセキュリティ系のSkillが担うことも、このSkillに書いています。ここで担当するのは、**新しい経路が既存のマスク処理を迂回しているか**という、差分に固有の観点だけです。

### 3. False-positive guards（誤指摘を防ぐ条件）：満たしている

> 新設の debug/log/artifact 出力経路が、値の**格納段階**で既に redact/mask 関数（`redactSecrets` 等）を通した後の値を保持・出力している場合は指摘しない

レビュー対象で担当範囲でもあるものの、すでに条件を満たしている場合です。出力する行にマスク処理が見当たらなくても、格納する時点でマスク済みなら指摘しません。

3つを分けておくと、指摘が外れたときに直す場所を決められます。

| 外れ方 | 直す場所 |
| --- | --- |
| 関係のない差分で動いた | 実行前ゲート（と適用対象のパス） |
| 担当外の話をした | Non-goals |
| 対策済みのコードを指摘した | False-positive guards |

## 指摘する例と、しない例を対にする

文章だけでは境界がぶれるので、この観点には、fixtures（Skillを試すための入力例）として、小さな差分が2つ用意してあります。

```diff js:fixtures/04（指摘してほしい）
   const redacted = parsed.map((entry) => redactSecrets(entry));
+  debug.rawProviderResponse = rawResponse;
   return { entries: redacted, debug };
```

```diff js:fixtures/05（指摘してほしくない）
   const redacted = parsed.map((entry) => redactSecrets(entry));
+  debug.rawProviderResponse = redactSecrets(rawResponse);
   return { entries: redacted, debug };
```

（差分のコメント行は省いています。省いたコメントにはパース失敗時の調査用である旨があり、05には格納時にマスクする理由も添えられています）

コードの違いは、`redactSecrets` を通すかどうかです。指摘してほしくない例をまったく別の安全なコードにすると、「何があれば指摘しないのか」を確かめられません。**前提のコードは同じにして、判定条件に関わる1点だけを変えます。**

出力側も、golden（期待する出力の記録）として `golden/` に対で残しています。04はファイルと行を示した指摘、05は `NO_ISSUES` です。

## 条件が効いているかは別に確かめる

3つに分けておけば直す場所は決められます。ただし、直した条件が結果を変えるかどうかは別の話です。今回の2例では、記述を消しても指摘の有無は同じでした。

### 評価設定に基準が渡っていなかった

このSkillでは、promptfoo（プロンプトの出力を自動テストするツール）の設定 `eval/promptfoo.yaml` に、04と05を使う評価ケースがあります。ただし、確認した時点では次の状態でした。

- 読み込むのは `SKILL.md` ではなく、`prompt/system.md` と `prompt/user.md`
- この2つに、**マスク迂回の観点も、マスク迂回を指摘しない条件も入っていない**
- 差分は `vars.diff` に指定しているが、プロンプト側に埋め込み先の `{{diff}}` がない

設定とファイルを読んだ限りでは、追加した基準も例の差分も、評価のプロンプトには渡っていないようです（promptfooは実行していません）。05の判定も、`NO_ISSUES` ではなく特定の語（`Finding:`、`迂回`、`露出`、`問題`）が出ないことを見ているため、別の言い回しの指摘はすり抜ける可能性があります。

### 条件を消しても指摘の有無は同じだった

そこで、条件を一時的に消して結果が変わるかを試しました。

- 実行: Claude Codeの `claude -p`（モデルは `claude-sonnet-5-5`、ツールなし）
- 入力: `SKILL.md` とfixtureの差分をプロンプトに直接渡す。指摘がなければ `NO_ISSUES`、適用条件を満たさなければ `NO_REVIEW` と書く指示も添える
- 回数: 各条件3回。指摘の有無は出力を読んで数える
- promptfooもRiver Reviewのプラグインも使っていない

```bash
claude -p --model claude-sonnet-5-5 \
  --tools "" --setting-sources "" \
  --no-session-persistence
```

04はマスクなし、05は格納時にマスクする差分です。「すべて削除」では、`SKILL.md` から観点、Non-goalsの該当行、由来、False-positive guardsの該当行を消しています。

| 差分 | `SKILL.md` | マスク迂回の指摘 |
| --- | --- | --- |
| 04 | 全文 | 3/3回 |
| 04 | すべて削除 | 3/3回 |
| 05 | 全文 | 0/3回 |
| 05 | 指摘しない条件を削除 | 0/3回 |
| 05 | すべて削除 | 0/3回 |

このモデルと2つの例では、記述の有無でマスク迂回を指摘するかどうかは変わりませんでした。数えたのは指摘の有無だけで、修正案の中身まで同じという意味ではありません。

実際、04の修正案は変わりました。全文では、3回とも格納時にマスクする案でした。すべて削除すると、3回とも生の応答を `debug` に残さない案が先に出ました。各3回で、狙って比べた観点でもないため、参考程度の結果です。

また、05が0/3回だった点については、差分のコメントが手がかりになった影響を切り分けていません。3回ずつの小さな確認なので、一般化もできません。

### 「指摘しない」例に別の不具合があった

05は `SKILL.md` 全文でも、3回とも `NO_ISSUES` になりませんでした。差分に別の不具合があったためです。追加した代入は、パース失敗時の調査用という想定です。ところが `parsed` がnullだと、手前の `parsed.map(...)` が例外を投げ、追加した代入に届きません。3回ともこの点がminorとして指摘されました。記述を削除した05の2条件でも同じです。

指摘しない例は、条件のほかに指摘する点がない差分にする必要があります。

## 自分のチームの基準に書く

この3区分は、自分の `SKILL.md` や `CLAUDE.md` にも書けます。次は説明用の架空の例です。

```markdown
## 外部APIの呼び出しにはタイムアウトを指定する

- 確認の問い: 応答が返らない場合に、呼び出し元が待ち続けないか
- レビューしない: 外部APIの呼び出しを追加・変更していない差分
- 担当しない: リトライ回数の設計
- 満たしている: 共通のHTTPクライアントのタイムアウトが、この呼び出しに適用されている
- 由来: （実際に起きたことと、対応したPRを書く）
```

3区分は文章上の区別で、書けば機械的に除外されるわけではありません。指摘してほしい差分と、してほしくない差分の両方で確かめ、誤指摘が出たら条件をPRで直してレビューします。

:::details River Reviewのプラグインで試す場合
Claude CodeのRiver Reviewプラグインは、`.river/rules.md` をレビュー基準として扱います。

```text
/plugin marketplace add s977043/river-review
/plugin install river-review@river-review-marketplace
/reload-plugins
/river-review:setup-team
```

`setup-team` は、`.river/rules.md` がなければひな形から作ります。そこに上の例のような形で自分の基準を書き、試したい差分を用意して、`/river-review:river-review` に「この差分を `.river/rules.md` に沿ってレビューして」と依頼します。
:::

なお、型検査やテスト、lintで確認できる条件は、そちらに任せるほうが確実です。振り分けの考え方は[AIコードレビューを4層に分ける。River ReviewのJudgment Placement設計](https://zenn.dev/minewo/articles/river-review-judgment-placement)に書いています。

## まとめ

レビュー基準は、指摘条件だけでなく「指摘しない」を分けて書くと直しやすくなります。

- 指摘しない理由を、「レビューしない」「担当しない」「満たしている」に分けて書く
- 指摘してほしくない例は、指摘する例から判定条件の1点だけを変え、ほかに指摘する点がない差分にする
- 評価のプロンプトに基準と例が渡っているか、条件を消すと結果が変わるかを確かめる

今回の2例では、条件を消しても指摘の有無は同じでした。

次に指摘条件を1つ足すときは、指摘しない側も一緒に書いてみてください。

## 参考

- [River Review（GitHub）](https://github.com/s977043/river-review)
- [logging-observability Skill（commit 583cdd50）](https://github.com/s977043/river-review/tree/583cdd50b093680c06c80747066fb8f2b27f1e15/skills/midstream/logging-observability)

## 関連記事

- [River Reviewのコア設計：AIレビューではなく、チームの判断を再現しやすい形で残す](https://zenn.dev/minewo/articles/river-review-core-design)
