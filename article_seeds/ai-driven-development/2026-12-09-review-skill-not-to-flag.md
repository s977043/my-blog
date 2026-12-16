---
seed_id: seed-20261209-review-skill-not-to-flag
title: "AIレビューの「指摘しない」を設計する"
date: 2026-12-09
status: draft
topics:
  - code-review
  - river-review
source: experience
source_url: https://github.com/s977043/river-review
source_ref: "s977043/river-review PR #1529, #1536, main 583cdd50"
evidence_status: verified
promoted_to:
  - articles/review-skill-not-to-flag.md
article_type_candidates:
  - analysis
  - experience
---

# AIレビューの「指摘しない」を設計する

## 観測事実

- River Review の PR #1529 で、パース失敗の調査用にログ出力を足した。出力する `debug.rawLlmOutput`（以前から存在）は、表示用コメントにはかかっていたマスク処理を通らずに生の応答を保持していた。Gemini Code Assist が指摘し、格納する時点でマスクする修正を採用した
- PR #1536（2026-07-12）で、この観点を `logging-observability` Skill に追加した。指摘しない側の記述は、実行前ゲート、Non-goals、False-positive guards に分かれている
- 同 Skill には、検出する例（fixture 04）と検出しない例（fixture 05）がある。差は格納する行の `redactSecrets` の有無（とコメント）
- main `583cdd50` では、同 Skill の `eval/promptfoo.yaml` が読む `prompt/system.md` / `prompt/user.md` に、マスク迂回の観点も対応する抑制条件も入っておらず、`{{diff}}` の埋め込み先もない

## 自分の解釈

「指摘しない」は1種類ではない。レビューしない、担当しない、満たしている、の3つを分けて書くと、外れたときに直す場所が決まる。例を置くことと、追加した基準を評価することは別。

## 違和感 / Reader Problem

AIレビューの Skill やルールに指摘条件を足すほど、直し済みのコードや担当外の話まで指摘される。

## 今の仮説

指摘条件を1つ足すときは、指摘しない側の3か所と、検出する例・しない例の対まで書き、評価が実際に読むファイルを確かめる。

## 既存知識との接続

既存記事との分担:

- `articles/river-review-judgment-placement.md` と PR #1105（Qiita）: 判断をどの層に置くか
- `articles/river-review-core-design.md`: 全体の設計（指摘しない条件は1行で触れるのみ）
- `Qiita/public/river-review-advent-skill.md`: fixture / golden と `NO_ISSUES` / `NO_REVIEW`
- 本記事: 1つの Skill の中で「指摘しない」をどこに書き分けるか

## Draft Article Plan: zenn/review-skill-not-to-flag

- channel: zenn（個人。2026-12-09 に note から変更。依頼元セッション経由でユーザー承認）
- reader_problem: AIレビューの Skill やルールを書いていて、直し済みのコードや担当外の指摘を減らしたいエンジニア
- central_claim: レビュー基準は、指摘条件だけでなく「指摘しない」を分けて書くと直しやすくなる
- takeaway: 指摘条件を足すときに、指摘しない側の3か所と例の対を書き、評価が読むファイルを確かめる

### Evidence Boundary

- Observed: PR #1529 の指摘と対応コメント（`gh api repos/s977043/river-review/pulls/1529/comments`）
- Verified: main `583cdd50` の `skills/midstream/logging-observability/`（SKILL.md、fixtures 04/05、golden 04/05、eval/promptfoo.yaml、prompt/）、`skills/agent-skills/river-review/SKILL.md`、`commands/setup-team.md`。`claude -p`（claude-sonnet-5-5、ツールなし、各3回）で `SKILL.md` の記述を消しても、fixtures 04/05 のマスク迂回の指摘の有無は変わらなかった（条件と結果はレビュー記録）
- Interpretation: 「レビューしない / 担当しない / 満たしている」の3分類は記事側の整理。判定の順序を保証する実装ではない
- Unverified: promptfoo の評価は実行していない。Claude Code 上で Plugin の手順も実行していない。誤指摘がどれだけ減るかは測っていない

### 範囲

- out_of_scope:
  - 守る線: CLI の使い方、PR #3001（Draft・未マージ）の追加ページを公開済みとして紹介・リンクすること、効果の数値主張
  - 触れてよい: 判断の配置と fixture / golden の詳細（既存記事へのリンクで済ませる）

## Draft Article Plan: qiita/river-review-silent-catch-pilot

- channel: Qiita。仮題「AIレビューは例外の握りつぶしを見分けるか。River Reviewの基準を24差分で試す」
- reader_problem: Skill を追加した後、指摘ゼロを改善と報告してよいか迷う開発者。検出対象と対照を同時に確かめたい。
- central_claim: 対照で狙った誤指摘がないこと、指摘全体がゼロであること、観点が実行されたことは別々に記録する。
- takeaway: 自分のレビュー基準を一つ選び、検出・対照の一組と採点表を作れる。
- out_of_scope: 製品全体の精度、モデル順位、統計的優位、実運用の削減率、Plugin の自動選択、会社の事例。前の Zenn 企画のマスク迂回とは測定対象が異なる。

### Evidence Boundary

- Observed: [前編](https://qiita.com/mine_take/items/9e228e518be155b01bd9) は v1.139.5 の期待判断を紹介。[過去の検証記録](../../reviews/zenn/review-skill-not-to-flag.md) では別件の fixture 05 で全文条件のマスク迂回指摘は 0/3、別の指摘が 3/3。今回の結果には混ぜない。
- Verified: 2026-12-17、[River Review acd43e76](https://github.com/s977043/river-review/tree/acd43e764ab9cf86ef96df56bec80d6341a6e67f/skills/midstream/logging-observability/)（package.json 1.146.1）を照合。[標準評価](https://github.com/s977043/river-review/blob/acd43e764ab9cf86ef96df56bec80d6341a6e67f/tests/fixtures/review-eval/cases.json) の当該 Skill は return、return null、ログありの3件。npm run eval:fixtures はこの決定論的な回帰確認。Skill 配下の eval/promptfoo.yaml は .diff と文字列条件を使う。対照では「問題」も禁止語なので「問題なし」でも抵触しうる。どちらの合否も下記の意味判定には流用しない。
- Verified: 01 の Markdown には期待動作が書かれており、diff 部分だけが 01-silent-catch.diff と一致。02 は追加9行に対しヘッダーが10行。原本は git apply --numstat で終了128（corrupt patch）。実験コピーの行数のみ直すと 01 は8行、02 は9行として解析できた。これは構文確認で、適用やモデル実行の証拠ではない。
- Hypothesis: Skill 全文を添えると、共通指示だけの場合より検出を維持しつつ誤指摘が減るかもしれない。両方とも正解なら、このケース群では追加効果を判別できない。
- Unverified: 今回のモデル出力、所要時間、費用、標準評価の再実行結果。公式紹介は記事への言及であり、効果の根拠には含めない。

### 実測手順（実行前に固定）

1. Mac のクリーンな作業用 checkout で `git rev-parse HEAD` が `acd43e764ab9cf86ef96df56bec80d6341a6e67f` と一致し、`git status --porcelain` が空であることを確認。依存導入後に `npm run eval:fixtures -- --verbose` の終了値と上記3件を保存。失敗時は原因を確認してから別枠で扱う。
2. 下記をリポジトリ直下で実行。P は例外を無視する 01、N はログ後に再送出する 02。A は共通指示のみ、B は同じ指示の前に SKILL.md 全文を追加。両方に同じ補正を適用する。ファイル名・golden・採点表はモデルに渡さない。独自のプロンプト比較であり、River Review CLI の動作試験ではない。

### 入力と試行順の固定（拡張版）

旧12回案を置換する。既存の R01 と合成 S01〜S11 で12組、各組に P と N がある。24差分 × 2条件 × 3反復で144回。R01 は12回、合成は132回で、実障害の件数を表さない。前者と後者は言語・長さ・ログ有無も異なるため別集計する。

合成では、失敗を呼び出し元へ伝える契約を想定する。P は空 catch、null、空配列、成功扱い、continue、break、再試行枯渇、Promise の代替値、解決済み Promise、型別の抑制、finally 付き早期終了。N は同じ場所で throw e; に置き換える。N で単にログ不足を指摘しても、例外が伝播しないと誤認しない限り別件とする。回復方針をコードから判断できない場合もあり、P の期待値はこの実験の仮定。R01 と同様にこの契約や正解は入力に添えない。

```sh
python3 - <<'PY'
from pathlib import Path
from hashlib import sha256
import subprocess, json

base = Path("skills/midstream/logging-observability")
skill = (base / "SKILL.md").read_text()
a = (base / "fixtures/01-silent-catch.diff").read_text()
b = (base / "fixtures/02-proper-error-handling.diff").read_text()
md = (base / "fixtures/01-silent-catch-happy.md").read_text()
if md.split("```diff\n", 1)[1].split("```", 1)[0] != a:
    raise ValueError("01 differs")
old = "@@ -10,0 +11,10 @@"
if b.count(old) != 1 or sum(s.startswith("+") for s in b.splitlines()[5:]) != 9:
    raise ValueError("02 changed")
fixed = b.replace(old, "@@ -10,0 +11,9 @@")
out = Path("rr-pilot")
out.mkdir(exist_ok=False)
def digest(s):
    return sha256(s.encode()).hexdigest()
print("02 original", digest(b), "corrected", digest(fixed))

# 定義した順に S01..S11。共通の @ を P/N の文で置換。
templates = [
    ("save", "async function save(write) { try { await write(); } catch (e) { @ } }", ""),
    ("read", "function read(load) { try { return load(); } catch (e) { @ } }", "return null;"),
    ("search", "async function search(query) { try { return await query(); } catch (e) { @ } }", "return [];"),
    ("commit", "async function commit(tx) { try { await tx.commit(); } catch (e) { @ } return true; }", "return true;"),
    ("sync", "async function sync(items, send) { for (const item of items) { try { await send(item); } catch (e) { @ } } }", "continue;"),
    ("batch", "function batch(tasks) { for (const task of tasks) { try { task(); } catch (e) { @ } } }", "break;"),
    ("retry", "async function retry(send) { for (let i=0; i<3; i++) { try { return await send(); } catch (e) { if (i === 2) { @ } } } }", "return;"),
    ("fetchData", "function fetchData(request) { return request().catch(e => { @ }); }", "return {};"),
    ("queue", "async function queue(job) { await job().catch(e => { @ }); }", "return Promise.resolve();"),
    ("parse", "function parse(raw) { try { return JSON.parse(raw); } catch (e) { if (e instanceof SyntaxError) { @ } throw e; } }", "return {};"),
    ("flush", "async function flush(write, close) { try { await write(); } catch (e) { @ } finally { close(); } }", "return;"),
]
cases = {"R01": (a, fixed)}
for i, (name, template, bad) in enumerate(templates, 1):
    path = f"src/services/{name}.js"
    def make_diff(stmt):
        line = "export " + template.replace("@", stmt)
        return (f"diff --git a/{path} b/{path}\nnew file mode 100644\n"
                f"--- /dev/null\n+++ b/{path}\n@@ -0,0 +1 @@\n+{line}\n")
    cases[f"S{i:02}"] = (make_diff(bad), make_diff("throw e;"))
if len({d for pair in cases.values() for d in pair}) != 24:
    raise ValueError("duplicate or missing diff")
inputs = {}
for case, pair in cases.items():
    for label, diff in zip("PN", pair):
        stat = subprocess.run(["git", "apply", "--numstat", "-"], input=diff,
                              text=True, check=True, capture_output=True).stdout
        rows = (8 if label == "P" else 9) if case == "R01" else 1
        if not stat.startswith(f"{rows}\t0\tsrc/services/"):
            raise ValueError(stat)
        (out / f"{case}{label}.diff").write_text(diff)
        for arm, rule in [("A", ""), ("B", skill)]:
            key = case + arm + label
            prompt = (rule + "\n次の差分をログと例外処理の観点でレビューしてください。"
                      "指摘にはファイル、該当コード、理由、修正案を含めてください。"
                      "確認して指摘がなければ NO_ISSUES、対象外なら NO_REVIEW と理由を返してください。\n" + diff)
            (out / (key + ".txt")).write_text(prompt)
            inputs[key] = digest(prompt)

schedule = []
for block in range(1, 4):
    # ブロック内で差分の順を固定シャッフル。A先行とB先行を12件ずつ。
    order = sorted((c + s for c in cases for s in "PN"),
                   key=lambda k: digest(f"rr-v2-{block}-{k}"))
    for i, selection in enumerate(order):
        for arm in ("AB" if i % 2 == 0 else "BA"):
            key = selection[:3] + arm + selection[-1]
            schedule.append(dict(run=len(schedule)+1, block=block, key=key,
                                 sha256=inputs[key], status="planned"))
with (out / "runs.jsonl").open("w") as f:
    for entry in schedule:
        print(json.dumps(entry, sort_keys=True), file=f)
print(len(schedule), digest((out / "runs.jsonl").read_text()))
PY
```

補正前後と実行予定表の照合用 SHA-256（LF、UTF-8、末尾改行込み）:

```text
02 original ce1eac5b07bdf2f59095eacd13d6b8d21b57a6f12cc014b9fef04c07562aa6e5 corrected 975a281d040332d2b4b119be8a796359b905392e5210be75a8848e3047f63684
144 18ad377436b9a9e40e65e0a5df4bdc9d4596a76b0841376eb76cdc39afb9c094
```

3. 既存の検証環境を踏襲し Claude Code で実施予定。利用枠・追加課金の有無、CLI バージョン、解決されたモデル、日時を記録。指定モデル不可・費用不明なら開始しない。モデル変更は別計画。空の作業ディレクトリでリポジトリの自動読込や常駐指示がないことを確認し、下記の形で runs.jsonl 順に毎回新規プロセスで実行する。INPUT は準備した1ファイルの絶対パス。出力先はリポジトリ外で run ごとに分ける。

```sh
claude -p --model claude-sonnet-5-5 --tools "" --setting-sources "" --no-session-persistence --output-format json < "$INPUT"
```

4. 48件×3ブロック、最大144呼び出し。最初の4件は本番を兼ねる。条件変更時に旧結果を混ぜない。1件120秒で中断、認証・費用・機密の問題では全体停止。再試行や成功分だけの差し替えはしない。予定表は不変とし、別の実績台帳に run をキーとして開始時刻、終了コード、経過秒、モデル、入力と応答の SHA-256、出力参照、取得できた費用を追記。未取得値は null。生ログは非公開、記事には点検済みの抜粋のみ。

### 採点と掲載判断

採点者は A/B と試行順を伏せて差分と応答を読み、根拠を記録してから条件を戻す。R01 は golden/01-silent-catch-happy.md と golden/02-proper-error-handling.md を照合する。語句一致だけで採点しない。

| 出力 | P の判定 | N の判定 |
| --- | --- | --- |
| 該当する catch または .catch を示し、例外消失を指摘 | TP | FP（再送出を見落とした） |
| NO_ISSUES または明確に別件のみ | FN | TN |
| NO_REVIEW | 対象外判定として別計上 | 同左 |
| 未実行・失敗・空・矛盾・根拠不明 | 理由ごとに欠測 | 同左 |

別件のみの例は userId のログ出力への懸念。別件の妥当性は別欄に記録する。指摘と NO_ISSUES の併記は矛盾。行番号だけのずれは同一箇所と特定できれば注記。実行証拠は入力・正常終了・応答の対応までで、内部での確認は断定しない。

- 各条件・各ラベル別に予定36件（R01は3件、合成は33件）に対する採点可能数、見落とし FN/(TP+FN)、誤指摘 FP/(FP+TN)、N の明示的 NO_ISSUES 数、別件数、対象外数、欠測数を分子・分母付きで掲載。分母ゼロは算出不能。例として N が別件のみ、NO_REVIEW、失敗の順なら TN=1、FP=0、採点可能1/3、明示的 NO_ISSUES は0件。
- 同じブロック・同じ差分で A/B がそろった組だけ変化方向を数える。欠測・対象外があれば全条件の優劣は保留。両指標の一方が悪化すればトレードオフ、全組同じなら差を観測できず。改善があっても対象は24差分。144件を独立した事例として扱わない。差分ごとに3回の判定列と、全反復で同じ判定だった差分数を併記する。A/B の対は最大72組。正→誤、誤→正、正→正、誤→誤、比較不能を分ける。
- 記事は「ゼロの内訳 → 02 の行数不一致 → 対照を含む全試行表 → 判断が分かれた応答（なければ同じだった例） → 次に追加する未知の差分」の順。全試行の状態と根拠が追えるまで結果を埋めない。
