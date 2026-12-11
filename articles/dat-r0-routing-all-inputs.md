---
title: "AIエージェント構成の選択ルールを24通り実行したら、高リスクでも単独構成になる組があった"
emoji: "🧮"
type: "tech"
topics: ["aiエージェント", "ai駆動開発", "マルチエージェント", "テスト", "dat"]
published: false
---

:::message
**対象読者**: タスクに応じてAIエージェントの構成を変える条件を、ルールとして書こうとしている開発者

**この記事で分かること**: 条件が3つしかないルールでも、入力の組み合わせを列挙すると「軽い構成に落ちる組」と「何も決まらない組」が数えられること

**この記事で扱わないこと**: 構成どうしの品質やコストの優劣。実行したのはルールの判定を再現するPythonの診断スクリプトで、エージェントは動かしていません。AIエージェントのSkillが同じ判定をするかどうかは未確認です。
:::

## TL;DR

私が開発しているOSS [Dynamic Agent Topology（DAT）](https://github.com/s977043/dynamic-agent-topology) の構成選択ルール（R0）について、`complexity` / `ambiguity` / `existingEvidence` / `risk` の4つの入力を、値が分かる場合の24通りに抽象化し、判定を実行しました。プロジェクトごとの設定（Project Binding）を併用しない場合の結果です。

- `risk: high` でも、複雑さと曖昧さが `low` の2通りは単独エージェント構成（T0）になりました。
- 24通りのうち9通りは、どの条件にも合わず「選択保留」でした。
- `risk: high` の条件を先頭へ移すと、変わるのは1つ目の高リスクの2通りだけでした。ただし、この並べ替えはDATに採用していません。

ここで扱うのは構成の提案で、実行を許すかどうかは導入先の権限や承認が決めます。

DATを使わない方向けに、後半の「DATがなくても使える5手順」へ、手順と書き換えて使えるスクリプトをまとめました。

![値の分かる入力を24通りに抽象化してR0の3つの分岐に上から当てた内訳。T0が6通り（うち高リスクが2通り）、T1が3通り、T2が6通り、選択保留が9通り](/images/dat-r0-routing-all-inputs/routing-24.png)
*T0は実装役のみ、T1は実装役→検証役、T2は実装役→指摘役→検証役。図の「複雑さ」は`complexity`、「曖昧さ」は`ambiguity`です*

## R0は3つの条件を上から当てるだけのルール

DATは、タスクに使うエージェントの構成を選び、実際の動きを記録して構成どうしを比較するための仕様とSkillです。このうち構成を選ぶSkill `dat-select` は提案までで、エージェントの起動や設定の変更はしません。

この記事に出てくる構成は次の3つです。

| 構成 | 役割 |
| --- | --- |
| T0 | Worker（実装役）のみ |
| T1 | Worker → Verifier（検証役） |
| T2 | Worker → Reviewer（指摘役）→ Verifier |

条件はSkillの中ではなく、次のポリシーファイルにあります。

```yaml:policies/routing/R0_dynamic.yaml
rules:
  - when: {complexity: low, ambiguity: low}
    topology: T0-single-agent
  - when: {existingEvidence: strong, risk: medium}
    topology: T1-worker-verifier
  - when: {risk: high}
    topology: T2-worker-reviewer-verifier
```

当てはめ方で大事なのは、**上から調べて最初に一致した条件を使う**ことです。YAMLはルールを配列で並べているだけで、この当てはめ方は `dat-select` の手順にあります。

どれにも合わないときや、入力が分からず分岐を決められないときは、構成を推測せず「選択保留」として人か呼び出し元に確認します。

値の判定基準はポリシーでは定めていません。DATの文書にあるのは次の任意の読み取り例で、定義や閾値ではありません。

- `complexity: low`：1ファイルの誤字修正、手順の決まった定型の変更
- `ambiguity: low`：完了条件や期待する出力が依頼文に書かれている
- `existingEvidence: strong`：対象の変更を検証できる既存のテスト、再現手順、過去の観測がある（あるだけでは `strong` と判定しない）
- `risk`：`high` は認可・secret・本番操作・データ削除に関わる変更、`medium` は影響範囲が限られるが誤りが利用者に届きうる変更

## 入力を24通りに抽象化して列挙する

条件は3つですが、入力は4つあります。それぞれを「ルールに出てくる値」と「それ以外の既知の値」（たとえば `complexity: medium`）に分けると、組み合わせは24通りです。

| 入力 | 抽象化した値 | 個数 |
| --- | --- | ---: |
| `complexity` | `low` / それ以外 | 2 |
| `ambiguity` | `low` / それ以外 | 2 |
| `existingEvidence` | `strong` / それ以外 | 2 |
| `risk` | `high` / `medium` / それ以外 | 3 |

R0は値の完全一致しか見ないので、「それ以外」は1つにまとめても判定が変わりません。「分からない」という入力は、この列挙に含めていません。

2026年12月9日に、私の環境（Python 3.14.7）でDATのリポジトリにある診断スクリプトを実行しました。内訳はT0が6通り、T1が3通り、T2が6通り、一致なしが9通りでした。診断スクリプト自体のテスト8件も成功しています。

:::details 再現手順と出力の抜粋
```bash
git clone https://github.com/s977043/dynamic-agent-topology.git
cd dynamic-agent-topology
git checkout d93189f
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-ci.txt
python -B scripts/audit_routing_states.py
python -B scripts/test_audit_routing_states.py
```

```json:出力の抜粋
"states_checked": 24,
"selection_counts": {
  "<no-match>": 9,
  "T0-single-agent": 6,
  "T1-worker-verifier": 3,
  "T2-worker-reviewer-verifier": 6
}
```
:::

## 9通りは選択保留になる

一致なし（`<no-match>`）の9通りが、`dat-select` の「選択保留」に当たります。どれも複雑さと曖昧さの少なくとも一方が `low` でない組で、さらに次のどちらかです。

- `risk` が `high` でも `medium` でもない：6通り
- `risk` が `medium` で、`existingEvidence` が `strong` でない：3通り

なお、`risk` が `medium` で `existingEvidence` が `strong` でない組でも、複雑さと曖昧さがどちらも `low` ならT0になります。

R0には既定の分岐がありません。Project Bindingを併用する場合は、一致しないときに `defaultTopology` を使う別の規則がありますが、今回の24通りの集計では使っていません。

R0の手順では、これらは確認に回ります。分岐を足して埋めるか、このまま残すかは、ルールを使う側の判断です。列挙すると、保留になる条件を一覧にできます。

## `risk: high` が単独構成になる2通り。原因は条件の順序

次の2通りは、`risk: high` なのに判定がT0でした。

| `complexity` / `ambiguity` | `existingEvidence` | 判定 |
| --- | --- | --- |
| `low` / `low` | `strong` | T0 |
| `low` / `low` | それ以外 | T0 |

この挙動は、DATの [Issue #277](https://github.com/s977043/dynamic-agent-topology/issues/277) で先に指摘されていたものです。診断スクリプトはそれを再現できる形にしていて、「`risk: high` なら、R0の3つ目の条件が指定する構成（T2）になる」という性質を検査します。この性質は、DATが採用した決まりではなく検査用の仮説です。検査で出た反例は、表の2件と一致します。

原因は順序です。先頭の条件は `risk` を見ないので、複雑さと曖昧さが低ければそこで確定し、`risk: high` の条件まで届きません。「やることは単純で明確だが、間違えたときの影響が大きい」変更、たとえば権限の設定を1行直すような作業が、この組に入り得ます（説明用の例です）。

ここでT0が提案されても、高リスクの操作をそのまま実行したり、独立した確認を省いたりしてよいという意味にはなりません。実行を許すかどうかは、導入先の権限や承認の仕組みで決まります。

上限を決める別のポリシー（E0）は、構成を `T2` まで、エージェントを3体までに制限します。上限であって下限ではないため、この2通りでE0が構成を引き上げることはありません。

## 順序の入れ替えは未採用。試すと変わるのは2通りだけ

`risk: high` の条件を先頭へ移して同じ24通りで差分を取ると、変わったのは上の反例2件が `T0` から `T2` になる点だけで、T1の3通りと保留の9通りはそのままでした。`risk: high` の条件が他と重なるのは先頭の条件との2通りだけで、T1の条件とは `risk` の値が違い重ならないためです。

:::details 差分を出すコード（リポジトリのルートで実行）
再現手順で有効化した仮想環境のまま、次のコードを `diff_routing.py` に保存して `python -B diff_routing.py` を実行します。

```python
import sys
sys.path.insert(0, "scripts")
from itertools import product
from audit_routing_states import audit, load_rules, select_first_match
from pathlib import Path

rules = load_rules(Path("policies/routing/R0_dynamic.yaml"))
reordered = [rules[2], rules[0], rules[1]]  # risk: high を先頭へ
domains = audit(rules)["domains"]

for values in product(*domains.values()):
    task = dict(zip(domains, values))
    before = select_first_match(rules, task)[1]
    after = select_first_match(reordered, task)[1]
    if before != after:
        print(task, before, "->", after)
```
:::

それでも、DATはこの順序を変えていません。差分が2通りでも、次の点が残ります。

- 現在の順序が意図した設計かどうかは、リポジトリの文書でも「不明」としています。
- 列挙で分かるのは判定の差だけです。高リスクの変更でT2がT0より安全かは、比べていません。
- すでにこのルールを使っている利用者がいれば、順序の変更で提案が変わります。

DATの記録では、この性質を採用するには別に事前の比較をして、人が判断する必要があるとされています。そのため診断スクリプトは反例があっても終了コード0を返し、CIの必須チェックにもしていません。反例が出ても欠陥とは限りません。順序をどうするか、判断が必要な点が見つかった段階です。

私の暫定の考えでは、順序を変えるかどうかは比較してから決めるとして、それまでは `risk: high` なのにT0になった提案に「高リスクだが単独構成」と注記するだけでも、見落としは減らせそうです。これは試していない案で、効果は確かめていません。

## DATがなくても使える5手順

構成の選択に限らず、値の完全一致で判定して最初の一致を使い、組み合わせが今回の24通り程度に収まるルールなら、次の手順で一致なしと反例を確かめられます。範囲の比較や時間・状態の変化があるルールは、この方法だけでは足りません。

1. **値をまとめる**: 各入力を「ルールに出てくる値」と「それ以外」にする（値が分からない場合の扱いは別に確かめる）
2. **全部実行する**: 全組み合わせで判定し、結果ごとの件数を出す
3. **一致なしの扱いを決める**: 既定の扱いを足すか、人に確認するケースとして残すかを決める
4. **反例を探す**: 「この入力なら軽い扱いにならないはず」という性質を1つ書き、全組み合わせで反例を探す
5. **意図を確認する**: 反例が出たら、順序を変える前に、現在の挙動が意図したものかを確かめる

手順1〜4は、Pythonの標準ライブラリだけで書けます。次のスクリプトはR0の条件を書き写したもので、DATの診断スクリプトとは別の実装です。実行すると、T0が6、T1が3、T2が6、一致なしが9、反例が2件になりました。

:::details 書き換えて使える check_rules.py
```python:check_rules.py
import sys
from collections import Counter
from itertools import product

# ここを自分のルールに置き換える。上から順に調べ、最初に一致したものを使う
RULES = [
    ({"complexity": "low", "ambiguity": "low"}, "T0"),
    ({"existingEvidence": "strong", "risk": "medium"}, "T1"),
    ({"risk": "high"}, "T2"),
]
# 入力ごとに「ルールに出てくる値」と「それ以外」を並べる
DOMAINS = {
    "complexity": ["low", "other"],
    "ambiguity": ["low", "other"],
    "existingEvidence": ["strong", "other"],
    "risk": ["high", "medium", "other"],
}


def select(task):
    for when, result in RULES:
        if all(task[key] == value for key, value in when.items()):
            return result
    return "NO-MATCH"


counts = Counter()
counterexamples = 0
for values in product(*DOMAINS.values()):
    task = dict(zip(DOMAINS, values))
    result = select(task)
    print(*values, result, sep=",")
    counts[result] += 1
    # 「risk high なら T0 にならないはず」という性質の反例
    counterexamples += task["risk"] == "high" and result == "T0"

print(dict(counts), "反例:", counterexamples, file=sys.stderr)
```
:::

判定の一覧を `python3 check_rules.py > routing.csv` で保存しておくと、ルールを変えた後に `python3 check_rules.py | diff routing.csv -` で比べられます。試しに `risk: high` の条件を先頭へ移すと、2行が `T0` から `T2` に変わり、`diff` は終了コード1を返しました。このコマンドをCIに置けば、判定先の変化に気づけそうです（CIでは試していません）。件数の比較だけでは、組の入れ替わりを見落とします。

まずは `RULES` と `DOMAINS` を自分のルールに置き換えて、一致なしの件数を数え、反例を1つ探してみてください。

## 参考

ルールの順序で厳しい条件が隠れる問題を、変更されたファイルから検出する例は、[「書いたはずのルールが効かない」first-matchの落とし穴と、River Reviewの診断ロジック](https://zenn.dev/minewo/articles/riskmap-first-match-shadow) で紹介しています。あちらは変更されたファイルを使う診断で、この記事は入力が来る前に組み合わせを調べる方法です。

- [Dynamic Agent Topology](https://github.com/s977043/dynamic-agent-topology)
- [図解アーキテクチャ解説・日本語リファレンス](https://github.com/s977043/dynamic-agent-topology/blob/d93189f/docs/ARCHITECTURE_GUIDE.ja.md)
- [R0 有限状態探索PoCの記録](https://github.com/s977043/dynamic-agent-topology/blob/d93189f/docs/rfc/R0_FINITE_STATE_VERIFICATION_POC.md)
- [R0の入力と当てはめ方](https://github.com/s977043/dynamic-agent-topology/blob/d93189f/docs/ARCHITECTURE.md)
