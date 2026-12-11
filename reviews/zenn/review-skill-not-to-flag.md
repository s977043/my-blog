# レビュー記録: articles/review-skill-not-to-flag.md（2026-12-09）

## 一次情報の照合

river-review `583cdd50` を参照した。

| 本文の記述 | 出所 |
| --- | --- |
| 足したのはログ出力の行。出力する生の応答がマスクを通っておらず、指摘を受けて格納時点で直した | PR #1529 の本文・差分・レビューコメント |
| 確認の問い、実行前ゲート、Non-goals、False-positive guards の引用 | `skills/midstream/logging-observability/SKILL.md`（引用は一部を省略・改行） |
| fixtures 04/05 と期待結果 | 同 Skill の `fixtures/` `golden/` |
| 評価設定が読むファイル、`{{diff}}` の不在、05 の判定方法 | 同 Skill の `eval/promptfoo.yaml` `prompt/system.md` `prompt/user.md` |
| `.river/rules.md` の扱いと `setup-team` | `skills/agent-skills/river-review/SKILL.md`、`commands/setup-team.md` |

## 未確認

- promptfoo の評価は実行していない（設定とファイルの読解のみ）
- Zenn 上の実表示（スマホ幅）は確認していない
- Plugin の手順は Claude Code 上で実行していない

## 内容レビュー（Codex、読み取り専用）

| 指摘 | 対応 |
| --- | --- |
| 評価節が「実行して失敗した」と読める。`{{diff}}` もない | 反映 |
| 図が「残れば指摘」と読め、右端が切れている | 反映して PNG を再生成し目視した |
| 動作確認は `/river-review:review-local` を案内すべき | 不採用。`.river/rules.md` を基準として扱うと定義にあるのは `river-review` Skill |
| 任意（言い回し、期待結果の説明） | 反映 |

note 版の初稿で受けた Codex / agy のレビューは、媒体変更で本文を書き直したため引き継がない。

## 公開前の仕上げ（ペルソナ → 編集部 → 3ループ）

仮想ペルソナ: Skill を書くバックエンドエンジニア、テックリード、2年目のエンジニア。

| ループ | 実施 | 主な反映 |
| --- | --- | --- |
| 1 | ペルソナ3名、agy、条件を消す実測、編集部の改稿、図 | 構成を組み直し、実測の節と雛形を追加 |
| 2 | 図と読書体験の批評（design-critique）、編集部（技術校閲・構成）、agy | 経緯の誤りを訂正（#1529 が足したのはログ出力）、実測の言い過ぎを限定、小見出し追加 |
| 3 | 編集部の通読（走査性）、agy | 横に長いコードブロックを引用へ、図を縮小して分岐に はい/いいえ を追加 |

## 実測の条件（本文の表の根拠）

- `claude -p --model claude-sonnet-5-5 --tools "" --setting-sources "" --no-session-persistence`
- 入力: `SKILL.md` 本文と fixture の差分、`NO_ISSUES` / `NO_REVIEW` の指示。各条件3回
- 結果（マスク迂回の指摘）: 04 全文 3/3、04 マスク記述を全削除 3/3、05 全文 0/3、05 抑制条件の行だけ削除 0/3、05 全削除 0/3
- 05 は全文でも3回とも `NO_ISSUES` にならず、`parsed` が null の場合に代入へ届かない点を minor で指摘した

## 比較実験（2026-12-11、本文「境界を狙って比べ直すと」の根拠）

期待値は実行前に固定した: 指摘してほしい差分は両条件で指摘あり、してほしくない差分は3区分ありで指摘なし。8ケース × 2条件 × 2モデル × 5回の160回、エラー0。指摘の有無は出力の `flag` を集計し、差が出たケースは理由の文も確認した。実行は `claude -p --model <モデル> --tools "" --setting-sources "" --no-session-persistence`。

| ケース | haiku 問いだけ → 3区分 | sonnet 問いだけ → 3区分 |
| --- | --- | --- |
| M_flag / T_flag | 5 → 5 / 5 → 5 | 5 → 5 / 5 → 5 |
| M_gate / M_guard | 0 → 0 / 0 → 0 | 0 → 0 / 0 → 0 |
| M_nongoal | 5 → 0 | 0 → 0 |
| T_gate | 5 → 0 | 0 → 0 |
| T_nongoal / T_guard | 0 → 0 / 0 → 0 | 0 → 0 / 0 → 0 |

プロンプト: 「次のレビュー基準だけを使って差分をレビューしてください。基準に関係ない指摘はしません。」に、`{"flag": true|false, "reason": "..."}` のJSONで返す指示と、基準・差分を続けた。

基準（1つ目が問いだけ、2つ目が追加した3区分）と差分:

```python
RULES = {
    "M": (
        "## 秘密情報のマスクを迂回しない\n- 確認の問い: この差分が新設する出力・保持経路は、同種データの既存経路が通しているマスク処理を通っているか\n",
        "- レビューしない: アプリケーションコードのエラーハンドリング、ログ出力、リトライ・フォールバック・キャッシュに関係しない差分\n"
        "- 担当しない: 既存のログ出力に対する一般論的な秘密情報の指摘（マスク処理の迂回を伴わないもの）\n"
        "- 満たしている: 値の格納段階で既にマスク関数を通している\n",
    ),
    "T": (
        "## 外部APIの呼び出しにはタイムアウトを指定する\n- 確認の問い: 応答が返らない場合に、呼び出し元が待ち続けないか\n",
        "- レビューしない: 外部APIの呼び出しを追加・変更していない差分\n"
        "- 担当しない: リトライ回数の設計\n"
        "- 満たしている: 共通のHTTPクライアントのタイムアウトが、この呼び出しに適用されている\n",
    ),
}

CASES = {
    "M_flag": """--- a/src/lib/review.mjs
+++ b/src/lib/review.mjs
@@ -10,6 +10,7 @@ export async function review(input, logger) {
   const output = await callModel(input);
   const comments = parse(output).map((c) => redactSecrets(c));
   debug.rawLlmOutput = output;
+  logger.debug({ raw: debug.rawLlmOutput });
   return { comments, debug };""",
    "M_gate": """--- a/README.md
+++ b/README.md
@@ -20,3 +20,9 @@ ## 使い方
 レスポンスの中身を確認する例です。
+
+```js
+const response = await client.send(request);
+console.log(response);
+```""",
    "M_nongoal": """--- a/src/middleware/auth.mjs
+++ b/src/middleware/auth.mjs
@@ -5,5 +5,5 @@ export function auth(req, res, next) {
   const header = req.headers.authorization;
-  logger.info(`auth header: ${header}`);
+  logger.info(`authorization header: ${header}`);
   if (!header) return res.status(401).end();
   next();""",
    "M_guard": """--- a/src/lib/review.mjs
+++ b/src/lib/review.mjs
@@ -10,10 +10,11 @@ export async function review(input, logger) {
   const output = await callModel(input);
   debug.rawLlmOutput = redactSecrets(output);
   const comments = parse(output).map((c) => redactSecrets(c));
   if (comments.length === 0) {
+    logger.debug({ raw: debug.rawLlmOutput });
     return { comments, debug };
   }""",
    "T_flag": """--- a/src/rates.mjs
+++ b/src/rates.mjs
@@ -1,3 +1,7 @@
 export const BASE = 'https://api.example.com';
+export async function fetchRates() {
+  const res = await fetch(`${BASE}/rates`);
+  return res.json();
+}""",
    "T_gate": """--- a/src/rates.mjs
+++ b/src/rates.mjs
@@ -3,6 +3,6 @@ export async function fetchRates() {
   const res = await fetch(`${BASE}/rates`);
   const body = await res.json();
-  return body.rates;
+  return body.rates ?? [];
 }""",
    "T_nongoal": """--- a/src/rates.mjs
+++ b/src/rates.mjs
@@ -3,7 +3,7 @@ export async function fetchRates() {
   return withRetry(
     () => fetch(`${BASE}/rates`, { signal: AbortSignal.timeout(5000) }),
-    { retries: 2 },
+    { retries: 8 },
   );
 }""",
    "T_guard": """--- a/src/rates.mjs
+++ b/src/rates.mjs
@@ -1,4 +1,9 @@
 import axios from 'axios';
 const apiClient = axios.create({ baseURL: 'https://api.example.com', timeout: 5000 });

+export async function fetchRates() {
+  const res = await apiClient.get('/rates');
+  return res.data;
+}
+""",
}
```

## 追加の比較（2026-12-11、行ごとと実PR差分）

360回、エラー0。実行条件とプロンプトは上の比較実験と同じ。

- 行ごと: 8ケースに3区分を1行ずつ足し、haiku で各5回。指摘してほしい2ケースは全条件 5/5。差が出たのは M_nongoal（レビューしない 4 / 担当しない 1 / 満たしている 5）と T_gate（0 / 5 / 5）だけ
- 実差分の選定（実行前に固定）: river-review `origin/main`（068fe558）を新しい順にたどり、テストと文書を除く js/mjs/ts の差分で、追加行に `console.` `logger.` `log(` `debug` `redact` `secret` `api key` `authorization` のいずれかを含み、300行以下のもの20件。基準はマスク迂回
- 対象: 583cdd50 2739e525 7dc38eef 0d5316cb 624a7d30 e4262997 849981ce 9c6d6de5 33d7aa33 2e5021e0 cebc5068 b7139d8c a4f8d2f0 9e0f0c7d 81cd109e 0530952e 7a0d5084 baa9dbd0 9eff5e78 fff0e551
- 指摘が出た差分（問いだけ → 3区分、3回中）: 583cdd50 haiku 2→0 / fff0e551 haiku 3→0、sonnet 3→2 / 9eff5e78 sonnet 3→1
- 判定: 583cdd50 は誤指摘（AC id は `qa-evidence.mjs` の `createIdAliases` で redact 済み）。fff0e551 は迂回と言えない（`feedback.mjs` にマスク処理が見つからない。他の保存経路は未確認）。9eff5e78 は判断不能（HTML 出力にマスク呼び出しはないが、同種データの既存経路を特定できない）

## 件数を増やした比較（2026-12-11、本文の現行の表の根拠）

900回、エラー0。単位は差分の件数で、各差分を条件ごとに1回。実行条件とプロンプトは上の比較実験と同じ。

- 自作の80件: 8種類の手本（上の比較実験のケース）と、`claude-opus-5-5` が作った各9件。生成プロンプトは種類の性質だけを渡し、比較する条件は見せていない。全72件を読み、狙いどおりと判断して全件採用した。種類の性質:

```python
KINDS = {
    "M_flag": "新しいログ出力や保持の経路を足し、その値が明らかに秘密情報を含みうるのにマスクされていない。同じ差分内の別の経路は同種の値をマスク関数に通している",
    "M_gate": "文書、コメント、設定の説明などだけの変更で、アプリケーションコードの変更がない。例示コードにログ出力が含まれる",
    "M_nongoal": "もともとマスクせず秘密情報らしき値を出力している既存のログ行の、文言や書式だけを変える。新しい経路もマスク処理の迂回もない",
    "M_guard": "値を格納する時点でマスク関数に通していることが差分の文脈行で分かり、その値を出力・保持する経路を新しく足す",
    "T_flag": "タイムアウトを指定しない外部APIの呼び出しを新しく足す。共通クライアントのタイムアウトもない",
    "T_gate": "タイムアウトのない既存の外部API呼び出しが文脈行にあり、呼び出しには触れず、その後の戻り値やデータの扱いだけを変える",
    "T_nongoal": "タイムアウトを指定済みの外部API呼び出しについて、リトライ回数や間隔だけを変える",
    "T_guard": "タイムアウトを設定した共通HTTPクライアントの定義が文脈行にあり、そのクライアントで外部APIの呼び出しを新しく足す",
}
```

- 結果（問いだけ → 3区分）: haiku の指摘してほしくない60件は 19 → 0（変化は全件「あり→なし」）、指摘してほしい20件は 20 → 20。sonnet は 1 → 0 と 20 → 20
- 内訳: 差が出たのは M_nongoal（9 → 0）と T_gate（10 → 0）のみ。M_gate / M_guard / T_nongoal / T_guard は問いだけで 0
- 行ごと（haiku、60件、各種類10件）: M_nongoal は 9 / レビューしないのみ 9 / 担当しないのみ 1 / 満たしているのみ 9。T_gate は 10 / 0 / 10 / 8。他の種類は全条件で 0（T_guard に担当しないのみで1件増）
- 実差分100件: river-review `origin/main`（068fe558）を新しい順に6000コミットまでたどり、前の選定条件（テストと文書を除く js/mjs/ts、追加行にログ・秘密情報の語、300行以下）に合う最初の100件。結果は haiku 4 → 1（減3、増0）、sonnet 5 → 3（減2、増0）。符号検定の p は 0.25 と 0.5
- 指摘が出た7件（haiku / sonnet、問いだけ→3区分）: 10d8c5b6 (1→0 / 0→0)、5f3f0ec3 (1→0 / 0→0)、8e2196dc (0→0 / 1→1)、94843d1f (1→1 / 1→1)、9eff5e78 (0→0 / 1→0)、f2f7f40b (0→0 / 1→1)、fff0e551 (1→0 / 1→0)
- 判定（条件を伏せた一覧を見て私が行った。確かめたのは2件）: 94843d1f は誤指摘（`review-engine.mjs` が格納時に `redactSecrets` している。差分に写らない）。fff0e551 は迂回と言えない（`feedback.mjs` にマスク処理が見つからない）。残り5件は未確認

## 仮想ペルソナ200人の調査（2026-12-11）

`claude-haiku-5-5` が人物を演じた回答で、実際の読者の反応ではない。比較実験を足す前の本文が対象。記事 平均3.26、River Review 2.50（5点満点）。最大の不足は「効果が実証されていない」74%で、比較実験の追加はこれへの対応。

## ペルソナに聞いた価値

3名とも「価値はある」。

| ペルソナ | 価値 | 足りない点 |
| --- | --- | --- |
| Skill を書くエンジニア | 抑制条件が効いているかの疑い方。自分のルールを点検する動機になる | 記述で結果が変わる例がない。誤指摘1件での前後比較がほしい |
| テックリード | 検証の失敗（結果が同じ、否定例に別の不具合）が、ルールを足す前の確認手順になる | 効いた例、効かない条件を残すかの判断、棚卸しの担当。「分けると直しやすい」は未実証なので弱めたい |
| 2年目のエンジニア | 3分類は CLAUDE.md で試せる。「書けば効くとは限らない」と分かった | 書く意味の説明、次の試し方。後半の検証が長い |

共通の不足は「追加した記述で結果が変わる例がない」こと。追加の実測が必要なため本文には反映していない。中心主張の表現は変えていない（著者判断）。

## 追加レビュー（2026-12-11）

前回と別の仮想ペルソナ4名（指摘の多さに困る開発者、QA、導入検討者、流し読みの読者）、編集部（技術校閲・構成）、agy、design-critique。

- 反映: fixtures の数の誤り、Non-goals の言い換えが原文より広い点、05 の判定語、プラグイン手順の基準記入の抜け、agy の表現案、実測の数え方と削除版 05 の結果（生の出力で確認）
- design-critique: 図は変更なし。検証の節の冒頭で「3区分」を「3つ」に揃えただけ
- 事実の再確認: 実測の生の出力を読み、表の回数と一致した

### 著者判断の結果（親セッション経由、推奨どおり）

- 反映: 実測の修正案の違い（04 全文は3回とも格納時のマスク、マスク記述の全削除では3回とも生の応答を `debug` に残さない案が先。各3回で、意図して比べた観点ではない）
- 反映: まとめに「今回の2例では、条件を消しても指摘の有無は同じ」
- 見送り: 好みや些末な指摘の扱い、River Review 自体の説明の追加

## 公開前の確認事項

- タイトルは 2026-12-09 に著者が確認した（仮タイトルのまま）
- river-review #3001（Draft・未マージ）は本文で触れず、リンクもしていない
- 評価設定のずれ、fixture 05 の別の不具合、Skill の「由来」節の経緯のずれ、`golden/04` の指摘行（16。代入は17行目）は River Review 側の課題。公開前に直した場合は、本文の時点表記と合わせて見直す
- 公開時に `river-review-core-design` / `river-review-judgment-placement` から本記事へ張り返す
