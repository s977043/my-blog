---
title: AIレビューに全部投げない：レビュー観点を4つに仕分ける（TODOコメントの検査例つき）
tags:
  - AI駆動開発
  - コードレビュー
  - ClaudeCode
  - OSS
  - CodeRabbit
private: false
updated_at: '2026-12-17T07:10:20+09:00'
id: 50ae1cdc4b0dd03ed56a
organization_url_name: null
slide: false
ignorePublish: false
posting_campaign_uuid: null
agreed_posting_campaign_term: false
---

:::note info
Zenn の [AIコードレビューを4層に分ける。River ReviewのJudgment Placement設計](https://zenn.dev/minewo/articles/river-review-judgment-placement) を、手元で試す手順に絞って書き直した記事です。設計の背景と実装の詳細は Zenn 版にあります。
:::

[AIが書いたコードのレビュー、どうしてる？ Advent Calendar 2026](https://qiita.com/advent-calendar/2026/coderabbit) の参加記事です。

AI にコードを書かせると、レビューする差分が増えます。そこで AI レビューを足すと、今度は指摘を読む時間が増えます。

指摘を読む負担を減らすため、レビュー観点ごとに「この判断を LLM に任せる必要があるか」を先に考えます。

## 観点を4つに仕分ける

私が開発している OSS [River Review](https://github.com/s977043/river-review) では、この仕分けを Judgment Placement と呼んでいます。表の上から順に当てはめます。

| 順 | 問い | 置き場所 | 例 |
| --- | --- | --- | --- |
| 1 | 機械的に証明できるか | 型検査・テスト・lint | 型エラー、依存方向の違反 |
| 2 | 明示ルールで兆候を拾えるか | 小さな検出スクリプト | 撤去条件のない暫定コメント |
| 3 | 意味や文脈の理解が必要か | AI レビュー | 計画と差分の意図が合っているか |
| 4 | 責任や取り返しのつかなさを伴うか | 人間 | 認証境界、個人情報、課金の変更 |

機械的に確認できる観点は、1番目と2番目に寄せるのがポイントです。型エラーを AI にも指摘させると、型検査と AI の両方の出力を人が読むことになります。

ルールにすると意味や例外を取りこぼす観点は、AI や人の判断に残します。また、型やテストが通っても、認証や課金の変更を受け入れるかという最終判断は人に残します。

## 例：暫定コメントの撤去条件を検査する

「`TODO` を残すな」は厳しすぎます。困るのは、**いつ消せるのか分からない** `TODO` です。

これは「暫定を示す語がある」かつ「Issue 番号・URL・期日・条件のどれもない」と書けるので、2番目に置けます。

次のスクリプトは、ステージした差分の追加行から、暫定を示す語があり、同じ行に Issue 番号・URL・期日・条件らしい書き方が見つからないものを確認候補として拾います。

```javascript:find-temporary.mjs
import { execFileSync } from 'node:child_process';

const MARKER = /(\/\/|\/\*|#).*(\b(TODO|FIXME|HACK|WORKAROUND)\b|暫定|一時対応)/;
const EXIT = /#\d+|https?:\/\/|20\d{2}[-/]\d{1,2}|まで|たら|次第|\b(until|when|after)\b/i;

const diff = execFileSync('git', ['diff', '--cached', '-U0'], { encoding: 'utf8' });
const hits = diff
  .split('\n')
  .filter((line) => line.startsWith('+') && !/^\+\+\+ (b\/|\/dev\/null)/.test(line))
  .filter((line) => MARKER.test(line) && !EXIT.test(line));

for (const line of hits) console.log(`撤去条件なし: ${line.slice(1).trim()}`);
process.exitCode = hits.length ? 1 : 0;
```

試すときは、`git init` した検証用のディレクトリに上のスクリプトを `find-temporary.mjs` として保存し、次の3行を `demo.js` に保存します。

```javascript:demo.js
// TODO: 暫定でリトライを 1 回にする
// TODO(#123): 上流の修正が出たら削除する
// HACK: 2027-03 まで旧 API を呼ぶ
```

`demo.js` だけをステージして実行します。スクリプト自体にも `TODO` などの語があるので、`git add .` は使いません。

```bash
git add -- demo.js
node find-temporary.mjs
echo $?
```

撤去条件のない1行目だけが出て、終了コードは 1 になります（Node.js 26.0.0 で確認）。

```text
撤去条件なし: // TODO: 暫定でリトライを 1 回にする
1
```

### この簡易版の弱点

1行ずつ見るだけなので、次の誤指摘や見逃しがあります。

- 撤去条件を次の行に書くと、誤って指摘します
- 文字列の中の `//` や `#` もコメントとして扱います
- 同じ行のコードや文字列に `when` のような語が偶然あると、見逃します

River Review の [`temporary-without-exit` 検出器](https://github.com/s977043/river-review/blob/583cdd50b093680c06c80747066fb8f2b27f1e15/src/lib/heuristic-review.mjs)は、同じ考え方で、行ではなくコメントのまとまりを単位に判定します。「恒久的に残す」という宣言も許容します。対象はリポジトリ直下の `src/` `app/` `lib/` 配下の JavaScript / TypeScript で（テストや生成物などは除きます）、`knowledge-to-code-alignment` という Skill がレビュー計画に選ばれたときに動きます。

指摘の重大度は `nit` です。この指摘だけで River Review のゲートが止まらないようにしています。

## 繰り返す指摘は機械の検査へ移す

仕分けは一度で終わりません。AI や人が同じ指摘を繰り返していて、条件を言葉にできるようになったら、1番目か2番目へ移せないか考えます。

移すのは、安全性・説明のしやすさ・保守のしやすさが下がらない場合だけです。River Review でも、指摘からルールを自動で作って有効にする仕組みは持っていません。移すかどうかは人が決めます。

## まとめ

1. 繰り返し出るレビュー観点を1つ選ぶ
2. 「証明できる → ルールで拾える → 意味の理解が必要 → 責任が必要」の順に当てはめる（責任を伴う最終判断は人に残す）
3. 2番目に当たったら、小さな検出スクリプトにして、指摘してほしい例と、してほしくない例で確かめる

この仕分けは、River Review を使わなくても始められます。

## 参考

- [River Review の GitHub](https://github.com/s977043/river-review)
- [Judgment Placement](https://river-review.the3396.com/explanation/judgment-placement/)
- [Stop burning tokens on code review - Swizec Teller](https://swizec.com/blog/stop-burning-tokens-on-code-review)
