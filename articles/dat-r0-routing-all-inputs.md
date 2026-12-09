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

**この記事で扱わないこと**: 構成どうしの品質やコストの優劣。ここで実行したのはルールの判定だけで、エージェントは動かしていません。
:::

## TL;DR

私が開発しているOSS [Dynamic Agent Topology（DAT）](https://github.com/s977043/dynamic-agent-topology) の構成選択ルール（R0）を、値の分かる入力を24通りに抽象化して実行しました。ルールを当てる手順は、構成を選ぶSkill `dat-select` 単独の場合です。

- 24通りのうち9通りは、どの条件にも合わず「選択保留」でした。
- `risk: high` でも、複雑さと曖昧さが `low` の2通りは単独エージェント構成（T0）になりました。
- `risk: high` の条件を先頭へ移すと、変わるのはその2通りだけでした。ただし、この並べ替えはDATに採用していません。

![値の分かる入力を24通りに抽象化してR0の3つの分岐に上から当てた内訳。T0が6通り（うち高リスクが2通り）、T1が3通り、T2が6通り、選択保留が9通り](/images/dat-r0-routing-all-inputs/routing-24.png)

## R0は3つの条件を上から当てるだけのルール

DATは、タスクに使うエージェントの構成を選び、実際の動きを記録して比較するための仕様とSkillです。このうち構成を選ぶ `dat-select` は提案までで、エージェントの起動や設定の変更はしません。

この記事に出てくる構成は次の3つです。

| 構成 | 役割 |
| --- | --- |
| T0 | Worker（実装役）のみ |
| T1 | Worker → Verifier（検証役） |
| T2 | Worker → Reviewer（指摘役）→ Verifier |

構成を選ぶ `dat-select` というSkillは、条件をSkill内に持たず、次のポリシーファイルを読んで当てはめます。

```yaml:policies/routing/R0_dynamic.yaml
rules:
  - when: {complexity: low, ambiguity: low}
    topology: T0-single-agent
  - when: {existingEvidence: strong, risk: medium}
    topology: T1-worker-verifier
  - when: {risk: high}
    topology: T2-worker-reviewer-verifier
```

`existingEvidence: strong` の目安は、変更の正しさを十分に確かめられる既存のテスト、再現手順、過去の観測があることです。値の判定基準はポリシーでは定めていません。

読み方で大事なのは、**上から調べて最初に一致した条件を使う**ことです。YAMLはルールを配列で並べているだけで、この当てはめ方は `dat-select` の手順にあります。

どれにも合わないときや、入力が分からず分岐を決められないときは、構成を推測せず「選択保留」として人か呼び出し元に確認します。

## 入力を24通りに抽象化して列挙する

条件は3つですが、入力は4つあります。それぞれを「ルールに出てくる値」と「それ以外の既知の値」に分けると、組み合わせは24通りです。

| 入力 | 抽象化した値 | 個数 |
| --- | --- | ---: |
| `complexity` | `low` / それ以外 | 2 |
| `ambiguity` | `low` / それ以外 | 2 |
| `existingEvidence` | `strong` / それ以外 | 2 |
| `risk` | `high` / `medium` / それ以外 | 3 |

R0は値の完全一致しか見ないので、「それ以外」は1つにまとめても判定が変わりません。「分からない」という入力は、この列挙に含めていません。

DATのリポジトリには、この列挙をする診断スクリプトがあります。次の手順で再現できます。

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

私の環境（2026年12月9日、Python 3.14.7）では、テスト8件が成功し、判定の内訳は次のようになりました。

```json:出力の抜粋
"states_checked": 24,
"selection_counts": {
  "<no-match>": 9,
  "T0-single-agent": 6,
  "T1-worker-verifier": 3,
  "T2-worker-reviewer-verifier": 6
}
```

## 9通りは選択保留になる

`<no-match>` の9通りが、`dat-select` の「選択保留」に当たります。内訳は、複雑さか曖昧さが `low` でないもののうち、次の2種類です。

- `risk` が `high` でも `medium` でもない：6通り
- `risk` は `medium` だが、`existingEvidence` が `strong` でない：3通り

後者は、「影響は中くらいで、確かめる手段が弱い」タスクです。いちばん人の目が欲しくなりそうな組ですが、R0は構成を答えません。

R0には既定の分岐がありません。ただし、DATをプロジェクト設定（Project Binding）と組み合わせる場合は、一致しないときに `defaultTopology` を使う別の規則があります。この記事の9通りは、その設定を含まない結果です。

保留を「決め忘れ」と見るか「人に聞くべき場所」と見るかは、ルールを使う側が決めることになります。列挙すると、保留になる条件を一覧にできます。

## `risk: high` が単独構成になる2通り

この挙動は、DATの [Issue #277](https://github.com/s977043/dynamic-agent-topology/issues/277) で先に指摘されていたものです。診断スクリプトはそれを再現できる形にしていて、「`risk: high` なら、`risk: high` の条件が指定する構成（T2）になる」という性質を検査します。この性質は、DATが採用した決まりではなく検査用の仮説です。

反例は2件ありました。

| complexity | ambiguity | existingEvidence | risk | 判定 |
| --- | --- | --- | --- | --- |
| low | low | strong | high | T0 |
| low | low | それ以外 | high | T0 |

原因は順序です。先頭の条件は `risk` を見ないので、複雑さと曖昧さが低ければそこで確定し、`risk: high` の条件まで届きません。「やることは単純で明確だが、間違えたときの影響が大きい」変更、たとえば権限の設定を1行直すような作業が、この組に入り得ます（説明用の例です）。

上限を決める別のポリシー（E0）は、構成を `T2` まで、エージェントを3体までに制限します。上限であって下限ではないため、この2通りは引き上げられません。

## 順序を入れ替えると、何が変わるか

では `risk: high` の条件を先頭にすればよいでしょうか。入れ替えた場合との差分を、同じ24通りで確かめました。リポジトリのルートで次のコードを実行します。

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

出力は2行で、どちらも上の反例が `T0` から `T2` に変わるものでした。T1の3通りと保留の9通りは変わりません。

それでも、DATはこの順序を変えておらず、先ほどの性質も採用していません。この結果だけでは決められない理由は、次のとおりです。

- 現在の順序が意図した設計かどうかは、リポジトリの文書でも「不明」としています。
- 列挙で分かるのは判定の差だけです。高リスクの変更でT2がT0より安全かは、比べていません。
- ルールを使っている側があれば、順序の変更で提案が変わります。

診断スクリプトも、反例があっても終了コード0を返し、CIの必須チェックにはしていません。反例は「欠陥が確定した」ではなく「決める必要がある場所」です。

なお、現在の判定でT0が提案されても、高リスクの操作や独立した確認を省いてよいという意味にはなりません。実行を許すかどうかは、導入先の権限や承認の仕組みが決めます。

## 自分のルールで確かめるなら

構成の選択に限らず、条件分岐を設定ファイルに書くときは、次の順で確かめられます。

1. 各入力を「ルールに出てくる値」と「それ以外」にまとめる
2. 全組み合わせを実行し、結果ごとの件数を出す
3. 何にも合わない組を、どう扱うか決める
4. 「この入力なら軽い結果にならないはず」という性質を1つ書き、反例を探す
5. 反例が出たら、順序を直す前に、現在の挙動が意図したものかを確認する

値が完全一致で判定され、今回のように `2 × 2 × 2 × 3 = 24` 通りに収まるルールなら、結果を手で追えます。範囲の比較や時間・状態の変化があるルールは、この方法だけでは足りません。

実際に使うルールの順序問題を、変更されたファイルから検出する例は、[「書いたはずのルールが効かない」first-matchの落とし穴と、River Reviewの診断ロジック](https://zenn.dev/minewo/articles/riskmap-first-match-shadow) で紹介しています。あちらは実際に変更されたファイルを診断する方法で、この記事は入力が来る前に組み合わせを調べる方法です。

## 参考

- [Dynamic Agent Topology](https://github.com/s977043/dynamic-agent-topology)
- [図解アーキテクチャ解説・日本語リファレンス](https://github.com/s977043/dynamic-agent-topology/blob/d93189f/docs/ARCHITECTURE_GUIDE.ja.md)
- [R0 有限状態探索PoCの記録](https://github.com/s977043/dynamic-agent-topology/blob/d93189f/docs/rfc/R0_FINITE_STATE_VERIFICATION_POC.md)
- [R0の入力と当てはめ方](https://github.com/s977043/dynamic-agent-topology/blob/d93189f/docs/ARCHITECTURE.md)
