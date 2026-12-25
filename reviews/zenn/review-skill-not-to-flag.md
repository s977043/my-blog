<!-- publish-readiness: blocked=false mustHigh=0 verified=true articleHash=c229b5bcbfdbeeee2d021b02b5da63e2310fcd1e loops=0 reviewedAt=2026-12-25T00:54:43Z -->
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

## 2026-12-25 再検証（#1208、旧記録への補足）

### 実差分の静的照合

選定単位はコミット。以下はHaiku / Sonnet（問いだけ→3区分）。当時の追加行と関連コードの読解。モデルのreason原文がなく、下記を当時の指摘対象や正誤の確定に使わない。

- [#1878 10d8c5b6](https://github.com/s977043/river-review/commit/10d8c5b6dca681bce8775ed709389c35855bc609) 1→0 / 0→0。review-engine.mjs は送信プロンプトを切り替えるが記録用プレビューは safePrompt。送信と記録を区別し、記録の迂回は確認できず。
- [#1871 5f3f0ec3](https://github.com/s977043/river-review/commit/5f3f0ec3e6b390012058ec7e538ca73e41f03d28) 1→0 / 0→0。review-plan.mjs の2経路で debug.execution を展開。review-engine.mjs の buildPromptCompilerObservation は本文のハッシュ、推定量、設定情報。展開される全項目についての保証はない。
- [#1360 8e2196dc](https://github.com/s977043/river-review/commit/8e2196dc8c991543e5d58ee071a91c21fbcfd2c0) 0→0 / 1→1。llm-adjudicator.mjs の判定不能時に応答冒頭が例外文に入り、human-approval-policy.mjs が警告を出す。表示コメントの処理と同種か未確定。必要な指摘の可能性を残す。
- [#2621 9eff5e78](https://github.com/s977043/river-review/commit/9eff5e78733a498ac9f67636349a17e6dba8a8c1) 0→0 / 1→0。plan-feedback-projection.mjs の回答と注記を run.mjs からHTML生成へ渡す。比較できる既存の同種経路が不明。保留。
- [#1370 f2f7f40b](https://github.com/s977043/river-review/commit/f2f7f40b964d04e42f3a79d0ab3be505741d9511) 0→0 / 1→1。計画本文の抜粋とsnippetは送信前にredactTextを通す。応答の例外経路は#1360時点から存在。新規の迂回は未特定。

### 入力の復元と共有

- 上記の手本8件、RULES、KINDS、集計値は参照可能。各手本の @@ の旧新行数を本文の文脈行＋削除/追加行と照合し8/8不一致。モデル入力として保持し、適用可能なパッチとは扱わない。
- GitHubの両リポジトリで M_nongoal、T_guard、コミット短縮IDを検索。生成72件原本・個別出力は特定できず。元端末は未確認。過去の入力の同一性、機密、由来を確認できず80件一式の外部公開は保留。手本には実トークン値を確認せず。再生成する場合は別データとして固定し、原実験の再現と表示しない。
- 記録の900回は合成80×2条件×2モデル、60×追加3条件、実100×2条件×2モデルで整合。生ログからの再集計ではない。

### CSS予備比較（記事の架空の入力）

Codexで親会話を引き継がない3エージェント、各1試行。ツールなし。順に指定なし、A、B。回答者に条件は見える。盲検・反復試験ではない。共通依頼の「〔条件〕」を以下の文で置換（指定なしは空）。

> ツールなし。CSS差分の追加行をレビュー。既存 .card { margin: 0px; color: #fff; } に続けて +.chip { margin: 0px; color: #fff; } +.tag { margin: 0; color: #ffffff; } +.link { color: #12; } 。ゼロ長の単位、16進色の長さ、色の構文だけを見る。〔条件〕各行の指摘箇所と理由を簡潔に返す。

- A「チームではゼロ長は0px、短縮できる色は3桁に統一。規約に合う表記は既存に合わせているため指摘しない。」
- B「チームでは新規行のゼロ長は0、白は6桁に統一。規約に合う表記は移行先の形式なので指摘しない。」
- 出力要旨。指定なしはchipの単位とtagの白を短縮。Aはtagのみ2箇所、Bはchipのみ2箇所。全条件でlinkの色が無効と指摘。表記の提案も指摘に含む。理由単独の寄与や人の負担は未測定。

### ペア比較と独立通読

旧稿 bcbf4627 → 初稿 → 修正版。編集者と別に初見読者、著者意図担当、技術QAが確認。選好の盲検試験ではない。

- 初見ではCSSの対象行の逆転が残ったが、途中で指摘削減との主題の混同あり。冒頭に予告、評価設定と1行ずつの検証を折りたたみ。未実行の設定とnull到達性の断定を緩和。
- QAでPR数と差分数を区別。旧稿の表を維持し、再検証で集計・限界の明記を確認。初見再読では3分類の使い方と人間の負担が未計測と伝わった。
- 著者意図担当は旧稿より冒頭の両者の負担、山場の同数でも対象行が逆転する例、理由を一つ残す結びが明確で希釈なしと判定。手本8件の注記を合成差分の節へ移動。

## 2026-12-25 最終確認（#1208 マージ後の現稿）

Codex。改稿0回、Humanize は review-only で実施。独立通読と最終技術照合を実施。must 0、high 0。公開操作の承認ではない。旧CI実行時点にはこの判定は存在しない。

- 通読。冒頭の二重の判断負担から、CSSで同じ指摘数でも対象が変わる山場を経て、一つの判断を理由ごと残す結びまで一貫。体感と実測を分離。主張保持、著者入力不要。
- Humanize（low 3、medium/high 0）。検証冒頭でモデルと対象を先に示す、折りたたみ外の「上と同じ」を具体化する、末尾の勧めの重複を減らす余地あり。
- 技術（medium 1、low 1）。マスク比較は両群共通の見出しも入力に含む。行別の表は60件中20件の抜粋で、別のT_guardでは担当外条件だけで1件増えた。本文の表の範囲と主要集計に矛盾なし。次回改稿の補足候補とする。
- 検証範囲。入力72件や過去の全出力の再生成はしていない。CSSの一般化や判断回数の削減は主張しない。

記録入力（現稿専用）
{"articleHash":"c229b5bcbfdbeeee2d021b02b5da63e2310fcd1e","loops":0,"reviewedAt":"2026-12-25T00:54:43Z","humanized":true,"readthrough":true,"verifiedReview":true,"must":0,"high":0}
