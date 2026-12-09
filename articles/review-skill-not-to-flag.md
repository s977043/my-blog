---
title: "AIレビューの「指摘しない」を設計する：River ReviewのSkillに置いた3つの条件"
emoji: "🔕"
type: "tech"
topics: ["ai駆動開発", "codereview", "claudecode", "aiエージェント"]
published: false
---

AIレビューのSkillやルールに指摘条件を足すと、直し済みのコードや担当外の話まで指摘されることがあります。

この記事では、私が開発しているOSS [River Review](https://github.com/s977043/river-review) のSkillを1つ読みながら、**「指摘しない」をどこに書き分けるか**を整理します。持ち帰れるのは次の3点です。

- 指摘しない理由を3種類に分ける書き方
- 検出する例と、検出しない例の対の作り方
- 例を置いても、基準が評価につながらないことがある、という落とし穴

引用するコードは、commit [`583cdd50`](https://github.com/s977043/river-review/tree/583cdd50b093680c06c80747066fb8f2b27f1e15/skills/midstream/logging-observability) 時点のものです。

## きっかけは1件の指摘

AIの応答をうまく読み取れない場合に調べられるよう、生の応答を保持する調査用の項目を追加しました。

画面に表示するコメントには、秘密情報をマスクする `redactSecrets` をかけていました。ところが、新しく足した項目はそこを通っていませんでした。Gemini Code Assistの指摘を受けて、値を入れる時点でマスクするように直しています（[PR #1529](https://github.com/s977043/river-review/pull/1529)）。

```js
// 直す前
debug.rawLlmOutput = output;

// 直した後
debug.rawLlmOutput = redactSecrets(output);
```

出力する側（`console.log` など）ではなく、格納する側で直しています。こうすると、あとから値を使う処理が増えても、受け取るのはマスク済みの値です。

この判断を、ログと可観測性を見るSkill `logging-observability` に追加しました。追加した確認の問いは次のとおりです。

> この diff が新設する出力・保持経路は、同種データの既存経路が通しているマスク処理を通っているか

## 「指摘しない」は3か所に分かれる

問いを足すだけだと、デバッグ用の値を格納する行まで、一律に指摘するおそれがあります。このSkillでは、指摘しない側を3か所に分けて書いています。

![実行前ゲート、Non-goals、False-positive guardsの3つで指摘しない理由を確かめ、指摘条件に当てはまるものだけを指摘する図](/images/review-skill-not-to-flag/three-filters.png)

図は書き分けを読むための整理で、この順番に判定することを保証する実装ではありません。

### 1. 実行前ゲート：この観点ではレビューしない

```markdown
このスキルは以下の条件がすべて満たされない限り`NO_REVIEW`を返す。

- [ ] 差分にアプリケーションコード（`src/`, `lib/`, `*.js`, ...）の変更が含まれている
- [ ] 差分にエラーハンドリング、ログ出力、リトライ/フォールバック/キャッシュの
      いずれかに関連するコードが含まれている
- [ ] inputContextにdiffが含まれている
```

関係のない差分には、この観点を適用しません。`NO_REVIEW` は「確認して問題なし」ではなく「確認していない」という意味です。

### 2. Non-goals：担当しない

```markdown
- ログ基盤の選定や詳細設計の議論は避ける。
- 既存のログ出力に対する一般論的な「secret をログに出すな」指摘
  （マスク処理の迂回を伴わないもの）は対象外。
```

「秘密情報をログに出さない」は大事な話ですが、この項目では扱いません。Skillには、秘密情報のパターン検出はセキュリティ系のSkillが担う、とも書いています。ここで扱うのは、**新しい経路が既存のマスク処理を迂回しているか**という、差分に固有の観点だけです。

### 3. False-positive guards：満たしているので言わない

```markdown
- 新設の debug/log/artifact 出力経路が、値の**格納段階**で既に redact/mask 関数
  （`redactSecrets` 等）を通した後の値を保持・出力している場合は指摘しない
```

対象であり担当でもあるけれど、条件を満たしている場合です。出力する行にマスク処理が見当たらなくても、格納する時点でマスク済みなら指摘しません。

3つを分けておくと、指摘が外れたときに直す場所を決められます。

| 外れ方 | 直す場所 |
| --- | --- |
| 関係のない差分で動いた | 実行前ゲート（と適用対象のパス） |
| 別の観点の話をした | Non-goals |
| 対策済みのコードを指摘した | False-positive guards |

## 検出する例と、しない例を対にする

文章だけでは境界がぶれるので、小さな差分を2つ置いています。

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

（説明用のコメント行は省いています）

コードの違いは、`redactSecrets` を通すかどうかだけです。指摘してほしくない例を、まったく別の安全なコードにすると、「何があれば黙るのか」を確かめられません。**直前まで同じで、条件の1点だけが違う差分**にします。

期待する結果も対にして `golden/` に記録しています。04はファイルと行を示した指摘、05は `NO_ISSUES` です。

## 例はあっても、基準が評価につながっていなかった

この記事を書くためにファイルを突き合わせて、ずれに気づきました。

このSkillの `eval/promptfoo.yaml` には、fixtures 04と05を使う評価ケースがあります。ただし、確認した時点では次の状態でした。

- プロンプトとして読み込むのは `SKILL.md` ではなく、`prompt/system.md` と `prompt/user.md`
- この2つのファイルに、**マスク迂回の観点も抑制条件も入っていない**
- 差分は `vars.diff` に指定しているが、2つのファイルに埋め込み先の `{{diff}}` がない

追加した基準も例の差分も、プロンプトにつながっていないように読めます。私はこの評価を実行して確かめたわけではなく、設定とファイルを読んで分かったことです。

もう1つ、05の判定は `NO_ISSUES` を求めるのではなく、出力に特定の語（`迂回`、`露出` など）が含まれないことを見ています。別の言い回しで指摘されると、すり抜ける可能性があります。

基準に例を足したら、次の2点を確かめるのがよさそうです。

- 評価で組み立てられるプロンプトに、足した条件と例の差分が入っているか
- 条件を一時的に消したとき、評価の結果が変わるか

## 自分のチームの基準に落とすなら

Skillにする前でも、同じ分け方はルールの文章に使えます。Claude CodeのRiver Reviewプラグインは、`.river/rules.md` をレビュー基準として扱います。

```text
/plugin marketplace add s977043/river-review
/plugin install river-review@river-review-marketplace
/reload-plugins
/river-review:setup-team
```

`setup-team` は、`.river/rules.md` がなければひな形から作ります。次は説明用の架空の例です。

```markdown
## 外部APIの呼び出しにはタイムアウトを指定する

- 確認の問い: 応答が返らない場合に、呼び出し元が待ち続けないか
- レビューしない: 外部APIの呼び出しを追加・変更していない差分
- 扱わない: リトライ回数の設計
- 指摘しない: 共通のHTTPクライアントのタイムアウトが、この呼び出しに適用されている
- 由来: （実際に起きたことと、対応したPRを書く）
```

試したい差分を用意して、`/river-review:river-review` に「この差分を `.river/rules.md` に沿ってレビューして」と依頼します。書けば必ずそのとおりになるわけではないので、指摘してほしい差分と、してほしくない差分の両方で確かめてください。

なお、型検査やテスト、lintで確認できる条件は、そちらに置くほうが確実です。置き場所の考え方は[AIコードレビューを4層に分ける。River ReviewのJudgment Placement設計](https://zenn.dev/minewo/articles/river-review-judgment-placement)に書いています。

## まとめ

- 指摘しない理由を、「レビューしない」「担当しない」「満たしている」に分けて書く
- 指摘してほしくない例は、条件の1点だけが違う差分にする
- 例を置いたら、評価がその基準と例を本当に読んでいるかを確かめる

次に指摘条件を1つ足すときは、指摘しない側も一緒に書いてみてください。

## 参考

- [River Review（GitHub）](https://github.com/s977043/river-review)
- [logging-observability Skill（commit 583cdd50）](https://github.com/s977043/river-review/tree/583cdd50b093680c06c80747066fb8f2b27f1e15/skills/midstream/logging-observability)

## 関連記事

- [River Reviewのコア設計：AIレビューではなく、チームの判断を再現しやすい形で残す](https://zenn.dev/minewo/articles/river-review-core-design)
