---
seed_id: seed-20261209-r0-routing-all-inputs
title: "エージェント構成の選択ルールを全入力で実行する"
date: 2026-12-09
status: seed
topics:
  - ai-agent
  - dynamic-agent-topology
source: experience
source_url: https://github.com/s977043/dynamic-agent-topology/pull/353
source_ref: s977043/dynamic-agent-topology policies/routing/R0_dynamic.yaml, scripts/audit_routing_states.py (main d93189f)
evidence_status: verified
promoted_to:
  - articles/dat-r0-routing-all-inputs.md
article_type_candidates:
  - tutorial
---

# エージェント構成の選択ルールを全入力で実行する

## 観測事実

- 2026-12-09、DAT `d93189f` の `audit_routing_states.py` を Python 3.14.7 で実行した。24状態、T0=6 / T1=3 / T2=6 / 一致なし=9。テスト8件成功。
- `risk=high` の反例は2件（complexity・ambiguity が low）。`risk: high` の分岐を先頭にすると、差分はこの2件だけ。
- 現象そのものは DAT #277 で既出。順序の意図は `docs/ARCHITECTURE.md` で「不明」とされている。

## 自分の解釈

分岐が少なくても、全入力を列挙すると、軽い構成に落ちる組と決まらない組を話題にできる。

## 違和感 / Reader Problem

エージェント構成の選び方をルールにしても、どの入力がどこへ落ちるかを確かめていない。

## 今の仮説

同じ確かめ方は、値の完全一致で判定する他の小さなルールにも使える。他のルールでは未検証。

## 既存知識との接続

- `articles/riskmap-first-match-shadow.md`: first-match で厳しいルールが隠れる（変更ファイルからの検出）
- `Qiita/public/dat-exp-001-advent.md`: 構成の比較実験
- `articles/dat-observation-gaps.md`: 運用記録の欠損

## 記事化の角度

- Tutorial: 全入力を列挙して、ルールの落ち先を数える（Zenn）

## 次に試すこと

- [ ] 自分の別のルールで同じ列挙をする

## 追記ログ

### 2026-12-09

- note 個人向けに「役割を足す前に減らしたい失敗を言葉にする」を起こした後、媒体を Zenn に変更した（ユーザー承認。親セッション経由）。技術の深掘りとして、解説の R0 の章を実行して確かめる切り口へ変えた。note 版は git 履歴 `c81ebfd` にある。

## Draft Article Plan: zenn/dat-r0-routing-all-inputs

- channel: Zenn
- slug: dat-r0-routing-all-inputs
- article_type: tutorial
- タイトル: AIエージェント構成の選択ルールを24通り実行したら、高リスクでも単独構成になる組があった（2026-12-09 著者が選択）
- reader_problem: タスクに応じてエージェント構成を変える条件を書いた開発者が、どの入力がどの構成に落ちるかを把握できない
- central_claim: 構成の選択ルールは全入力を列挙して実行すると、軽い構成に落ちる組と決まらない組が数えられる
- takeaway: 自分のルールの全組み合わせを実行し、一致なしの扱いと、軽くなってはいけない入力の反例を確かめる
- out_of_scope: 下記「書かない範囲」のとおり

### Evidence Boundary

- Observed: 上記「観測事実」の実行結果（AIエージェントが著者の指示で実行）
- Verified: R0 / E0 の内容、`dat-select` の手順、順序の意図が不明であること（DAT `d93189f`）
- Interpretation: 一致なしと反例の読み方、確かめる5手順
- 仮想例: 「認可の設定を1行直す」は説明用の例

### 書かない範囲

守る線:

- 構成の優劣、T2 のほうが安全という主張
- R0 を欠陥と断定すること、順序変更の採用
- 会社リポジトリの事例

文章上よければ触れてよい:

- EXP-001、RunObservation、5 Plane（本稿では扱わない）
