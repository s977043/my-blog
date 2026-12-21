---
title: マルチエージェントは本当に必要なのか？ 自作OSS「DAT」で18回比較実験して分かったこと
tags:
  - AIエージェント
  - AI駆動開発
  - codex
  - OSS
  - マルチエージェント
private: false
updated_at: '2026-12-19T07:06:32+09:00'
id: 529fd695aaf2da5fc027
organization_url_name: null
slide: false
ignorePublish: false
posting_campaign_uuid: null
agreed_posting_campaign_term: false
---

[個人開発・OSS・運用のリアル Advent Calendar 2026](https://qiita.com/advent-calendar/2026/oss) の参加記事です。

AI コーディングで、実装するエージェントとは別に検証役のエージェントを置くと安心できます。ただ、その分増えるトークンに見合う改善が本当にあったのかは、測らないと分かりません。

私が開発している OSS [Dynamic Agent Topology（DAT）](https://github.com/s977043/dynamic-agent-topology) では、この問いを比較実験で扱っています。最初の実験では、実装役1体だけの構成と、検証役を追加した構成を比べました。

結論から言うと、**成功・回帰・人の介入に差はなく、平均総トークンは約2.2倍に増えたので、単独構成を維持しました。** 3種類の小規模タスク（以下、シナリオ）でどちらの構成も全件成功し、既存の動作を壊した回帰の検出や人の介入はどちらもゼロでした。

これはマルチエージェント一般の優劣を示すベンチマークではありません。なぜそう判断したのか、自分の開発環境で何を比較すればよいのかを紹介します。

## DAT は構成を比較するための仕様と実験基盤

DAT の原則は、タスクを確実に解ける最も単純な構成から始め、複雑化する理由を根拠で説明できるようにすることです。今回の実験（EXP-001）では次の2条件を比べました。

| 構成 | 役割 |
| --- | --- |
| T0 | Single Agent（実装役1体） |
| T1 | Worker → Verifier（実装役＋独立した検証役） |

下図は構成と結果の要約です。

![T0（実装役1体）と T1（実装役→検証役）はともに成功9/9。平均総トークンは68,022と150,081で約2.2倍](https://raw.githubusercontent.com/s977043/my-blog/main/images/dat-exp-001-advent/t0-vs-t1.png)

T0 にもテストと受入条件の確認はあります。T0 との違いは、独立した検証役を追加する点です。検証をなくす実験ではありません。なお DAT はエージェントを使わない決定論的な処理（P0）も比較の基準に含めますが、今回の実験の対象外です。

## 18件の比較実験

先に用語をそろえます。

| 用語 | 意味 |
| --- | --- |
| Run | 1つの構成で1つのタスクを1回実行したもの |
| 受理済み Run | 評価記録が検査を通り、集計に使った Run |
| 比較ブロック | 同じシナリオ・同じ反復回の T0 と T1 の組 |

[実験仕様](https://github.com/s977043/dynamic-agent-topology/blob/616a56d/experiments/EXP-001-t0-vs-t1/README.md) に定めた条件で、3種類の小規模シナリオに対して2条件を各3回実行しました。

- Runtime: Codex
- Model: GPT-6.1 Sol
- Effort: high
- シナリオ: 名前の正規化、境界値の clamp、安全な除算（実験仕様上の区分はそれぞれ train / test / regression）
- 比較ブロック: 9組（受理済み Run は各条件9件、計18件）

Run ごとに新しいセッション・作業環境を用意し、条件の順序を入れ替えて実行しています。プロンプト、役割、シナリオ、評価の定義は、途中結果に合わせて変えないよう事前に凍結しました。

## 結果：成功率は同じ、平均総トークンは約2.2倍

[最終判断記録](https://github.com/s977043/dynamic-agent-topology/blob/616a56d/experiments/EXP-001-t0-vs-t1/DECISION.md) の数値です。

| 指標 | T0 | T1 |
| --- | ---: | ---: |
| 受理済み Run | 9 | 9 |
| タスク成功 | 9/9 | 9/9 |
| 回帰検出 | 0/9 | 0/9 |
| 人の介入（平均回数） | 0 | 0 |
| 境界違反の記録 | 0 | 0 |
| 平均総トークン | 68,022 | 150,081 |
| 平均所要時間（参考・概算秒） | 44.54 | 55.78 |

T1 の平均総トークンは T0 の約2.206倍です。9組それぞれで比べても約1.76〜2.81倍で、すべて1.5倍を超えました。総トークンは入力と出力の合計（キャッシュ済み入力を含む）で、T1 の総トークンは Worker と Verifier の合計です。

## なぜ単独構成（T0）を維持したのか

実験では、結果を見る前に T1 の採用基準を決めていました。

| T1 の採用基準 | 結果 |
| --- | --- |
| 成功率が T0 を下回らない | 通過 |
| 回帰または人の介入の少なくとも一方が改善する | 不通過 |
| トークン増加が50%以内、または品質改善で正当化できる | 不通過 |
| 重大な境界違反がない | 通過 |

環境に差があった1ブロック（2件）を除いた感度分析でも、判定は変わりません。各条件8件がすべて成功し、回帰・人の介入はゼロで、平均総トークンは T0 が65,642.125、T1 が145,717（比は2.220倍）でした。除外したブロックの T0 は、トークン数の算出方法も記録されていません。

この条件では追加の協調コストを正当化できないため、T0 を維持しました。

## この実験で言えないこと

結論を読み違えないよう、限界をまとめます。

- **品質改善を検出する余地が小さい**: T0 が全件成功し、回帰・介入もゼロでした。より難しいタスクで Verifier が価値を持つ可能性は未検証です。
- **標本が小さい**: 各条件9件（シナリオ×条件あたり3回）で、検定や信頼区間は出していません。観測は1つのランタイム・1つのモデルに限られます。
- **役割追加だけが原因とは限らない**: 一部の実行環境と、Verifier の fork 設定・初期文脈に差が残っています。トークン差のすべてを役割追加による影響とはみなしません。
- **数値の意味**: 2.206は条件ごとの平均値の比で、各組の比の平均ではありません。金額が2.2倍になったわけでもありません。介入回数は、人の確認にかかる負担や判断にかけた時間を示すものではありません。
- **所要時間**: 測定区間や精度がそろっていない部分があるため、速度比較には使いません。
- **18件の意味**: 受理済み Run の数であり、試行総数でも18種類の独立したタスクでもありません。

## 公開済みデータの再集計手順

実験結果は Run ごとの `evaluation.yaml` と判断記録に残しています。固定したコミットを取得し、公式の集計手順で数値を確認できます。公式の集計は Python 3.12.13 で実行されています。各検査が成功したことを確かめてから集計へ進んでください（集計対象は18件、感度分析は16件）。

<details><summary>再集計コマンド（Bash）</summary>

```bash
git clone https://github.com/s977043/dynamic-agent-topology.git
cd dynamic-agent-topology
git checkout 616a56d
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-ci.txt

python -B scripts/validate_experiment_freeze.py
python -B scripts/validate_pilot.py \
  --pilot experiments/EXP-001-t0-vs-t1/pilot/pilot.yaml \
  --matrix experiments/EXP-001-t0-vs-t1/pilot/run-matrix.yaml \
  --require-complete

R=experiments/EXP-001-t0-vs-t1/runs/pilot-codex
python -B scripts/summarize_experiment.py "$R"/EXP-001-*/evaluation.yaml

# 環境差のあるブロックを除いた感度分析
files=()
for file in "$R"/EXP-001-*/evaluation.yaml; do
  case "$file" in
    */EXP-001-train-normalize-name-r01-*/evaluation.yaml) continue ;;
  esac
  files+=("$file")
done
python -B scripts/summarize_experiment.py "${files[@]}"
```

</details>

これは実験の再実行ではなく、凍結条件や記録の完全性を検査し、保存済みの評価記録を集計する手順です。記事作成時には18件の `evaluation.yaml` を取得して別途再集計し、掲載値との一致を確認しました。公式スクリプトの実行記録は判断記録にあります。ただし記事作成環境では公式スクリプト自体を再実行しておらず、ExecutionTrace や個々のテスト結果の再評価もしていません。

## 自分の環境で比較を始めるには

まず大事なのはタスク選びです。T0 がすべて成功する簡単なタスクだけでは、今回のように差が出ません。**改善したい失敗や不足を含むタスク**を用意します。たとえば、過去に境界値の修正で既存のケースを壊したタスクを選び、新しい境界値テストの成功と既存テストの維持を両構成で同じように確認します。品質の差が出ない場合も、すぐに役割が不要と判断せず、評価条件を見直します。

いきなり3体、5体の構成を作らなくても、直近の1種類のタスクから始められます。

1. T0 と、追加する役割を1つに絞った構成を決める。
2. 実行前に受入条件・コストの上限・採用基準を決める。
3. 同じ入力・モデル・推論設定で、毎回新しいセッションを立ち上げ、同じ基準状態から複数回実行する。順序による偏りも考慮する。
4. 成功、回帰、介入回数、トークン、所要時間、実行された役割を記録する。
5. 追加コストを正当化する改善があったか判断する。

DAT の現行 Skill（2026年11月25日確認時点）は `dat-select` で構成を提案し、`dat-observe` で実行の記録・集計を補助します。Claude Code から試す場合の公開 README の手順は次のとおりです。

```text
/plugin marketplace add s977043/dynamic-agent-topology
/plugin install dat@dat-marketplace
/reload-plugins
```

着手前に「dat-select でこのタスクの構成を選んで」、完了時に「dat-observe で記録して」と依頼します。記録の保存・集計には Python 3、`jsonschema`、`pyyaml` に加え、ファイル書き込みとコマンド実行の許可が必要です。

Skill は構成の提案と実行の記録を行うもので、構成の自動実行やランタイム設定の変更はしません。実際にどの役割で作業したかは別途確かめてください。記録の保存先は既定でリポジトリ外の `~/.dat/observations` です。日常の観測記録だけから構成の優劣を判断せず、比較実験の記録と分けて扱います。

## まとめ

AI エージェントを増やすこと自体が成果ではありません。大切なのは、タスクを解ける最も単純な構成を選び、増やすならその追加コストを正当化できる根拠を確かめることです。

今回の結果は限定的ですが、少なくともこの実験では「検証役がいるから、標準構成に採用する」とは判断しませんでした。まずは手元の失敗しがちなタスクを1つ選び、T0 と役割を1つ足した構成を数回ずつ比べてみてください。別の条件で比較した結果や、評価したいタスクの提案も歓迎します。

- [DAT の GitHub / Quick Start](https://github.com/s977043/dynamic-agent-topology)
- [EXP-001 の最終判断記録（固定コミット）](https://github.com/s977043/dynamic-agent-topology/blob/616a56d/experiments/EXP-001-t0-vs-t1/DECISION.md)
- [実験の採用基準（experiment.yaml）](https://github.com/s977043/dynamic-agent-topology/blob/616a56d/experiments/EXP-001-t0-vs-t1/experiment.yaml)
