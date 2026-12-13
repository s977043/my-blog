---
seed_id: seed-20261213-ai-review-ground-truth-design
title: "AIコードレビューの正解データをどう設計するか：検出率100%でも追加効果を測れなかった理由"
date: 2026-12-13
status: seed
topics:
  - ai-driven-development
  - code-review
  - evaluation
  - ground-truth
  - dat
  - verification-first
source: mixed
source_url: https://zenn.dev/minewo/articles/sakura-ai-engine-agent-review-comparison
source_ref: https://github.com/s977043/dynamic-agent-topology/tree/ddc89fc4e47195941f8628f2dcfdedf866dd4c9f/research/sakura-review-pilot
evidence_status: verified
promoted_to:
article_type_candidates:
  - evidence
  - tutorial
  - analysis
---

# AIコードレビューの正解データをどう設計するか

公開済みのさくらのAI Engine比較実験を起点とする、別記事のSeed。シリーズ名の候補は「AI駆動開発の定説を検証する」。主題は構成の優劣ではなく、**追加効果を測れる評価セットと採点方法をどう作るか**。現時点では企画候補であり、原稿・媒体・公開時期・新しい実験の実行は未承認。

## 観測事実

- [公開記事](https://zenn.dev/minewo/articles/sakura-ai-engine-agent-review-comparison)（2026-12-11公開、12-13追記）は、さくらのAI Engineの同一モデル gpt-oss-120b を用いたA（一次レビュー）、B（共有Aを同じレビュアーとして見直す）、C（共有Aを検証役として見直す）の比較。B/Cはsystem promptの1文が違う。同一モデルに一次結果を再入力する実験であり、独立エージェントや異モデルの優劣を調べた実験ではない。
- 132リクエストの内訳はpreflight 6、Train 18、Test 108。Testは12ケース×3反復の36 paired blocksで、3条件すべての既知欠陥検出率は1.00。一次レビューで上限に達したため、検出率の追加改善を測れなかった。36反復ブロックを独立した36種類のケースとは扱わない。
- C/Aの負担はケース別経路比の中央値でトークン2.12倍、待ち時間1.97倍。Bの保留2件により実験全体はINCONCLUSIVE。C対Aの参考比較は提案された10ポイント改善基準を満たさず、C対Bの参考再集計も指示の優劣の根拠にはしない。
- Q01（座席番号）：変更後の `allowed(3, 3)` がTrueになる上限の欠陥は既知ラベル。整数を入力の前提にするか、型検査まで求めるかが当時の判定保留の論点だった。比較用コードも `allowed(0.5, 3)` を受理するが、小数入力の再現チェックはoracleにない。元の保留2件を再裁定しない。 [仕様・コード](https://github.com/s977043/dynamic-agent-topology/blob/ddc89fc4e47195941f8628f2dcfdedf866dd4c9f/research/sakura-review-pilot/cases/Q01.json) / [oracle](https://github.com/s977043/dynamic-agent-topology/blob/ddc89fc4e47195941f8628f2dcfdedf866dd4c9f/research/sakura-review-pilot/oracle/Q01.json)
- Q09（ページ分割）：開始位置と件数は非負整数という入力前提。非負チェックの追加を求めた指摘はA/B各3件、C1件で、公開記事上は誤検出。仕様違反と防御的な提案を区別する材料。 [仕様・コード](https://github.com/s977043/dynamic-agent-topology/blob/ddc89fc4e47195941f8628f2dcfdedf866dd4c9f/research/sakura-review-pilot/cases/Q09.json) / [oracle](https://github.com/s977043/dynamic-agent-topology/blob/ddc89fc4e47195941f8628f2dcfdedf866dd4c9f/research/sakura-review-pilot/oracle/Q09.json)
- Q06（数量入力）：組み込みintのみを許可する仕様だが、変更後のisinstanceは値が1以上ならTrueやintのサブクラスも受理する。既知ラベルはbool受理、Bのサブクラス指摘は妥当な追加指摘（1種類を3反復）で、既知ラベル基準の適合率には入らない。 [仕様・コード](https://github.com/s977043/dynamic-agent-topology/blob/ddc89fc4e47195941f8628f2dcfdedf866dd4c9f/research/sakura-review-pilot/cases/Q06.json) / [oracle](https://github.com/s977043/dynamic-agent-topology/blob/ddc89fc4e47195941f8628f2dcfdedf866dd4c9f/research/sakura-review-pilot/oracle/Q06.json)
- 重複を含む誤検出はA/B/Cで6/8/6件。保留と妥当な追加指摘は適合率の分母・分子に含めない。AとCで集計が一致しても指摘の内訳は異なる。確定したC対Bの誤検出差は36レビューで2件で、題材によって向きが異なる。
- 固定commitのケース・oracle・プロンプト・検査コードは公開済み。[README](https://github.com/s977043/dynamic-agent-topology/blob/ddc89fc4e47195941f8628f2dcfdedf866dd4c9f/research/sakura-review-pilot/README.md) にオフライン手順がある。12-13の公開改訂ではPython 3.12.13でvalidate（15ケース）とtest_offline（21テスト）の通過が記録された。これは入力・oracle・模擬応答処理の確認で、実測結果の再現ではない。
- 個別実測応答・非公開判定データは本Seed作成では取得していない。既存記事に記載された判定と公開コードの確認に限定し、非公開データを転載しない。実測のfinding transitionや再集計は未実施。

## 自分の解釈

- 既知欠陥の検出率100%は、仕様全体が正しいことや、すべての欠陥を検出できたことを意味しない。
- エージェントを増やす前に、追加効果を観測できる難易度、入力前提と期待動作が明確な仕様、再現可能なoracle、未知の妥当指摘の扱いを整える必要がある。
- 集計値だけでは分からない、既知欠陥の見落とし、誤検出の導入・解消、重複、未知の妥当指摘、判定保留を分けると、改善対象を検討できる。
- これは今回の限定的な実験に基づく設計上の示唆。一般に多段レビューが不要という主張ではない。

## 違和感 / Reader Problem

AIコードレビューの品質を測りたい開発者が、既知欠陥の検出率や指摘数だけを比較しても、追加工程の有効性や判定の信頼性を判断できない。評価セット、仕様、正解ラベル、採点方法のどこを直せば、次の検証で答えを得られるのかを具体的に示す。

## 今の仮説

- 入力の前提と拒否すべき入力を明示し、仕様とoracleを対応づけることで、仕様の曖昧さに起因する保留を減らせる可能性がある。保留件数の減少自体は品質向上の証明ではない。
- 予備評価で難易度を点検し、本評価用ケースを分離・凍結することで、追加工程による改善を観測できる余地を確保できる可能性がある。
- 正解外の妥当な指摘を独立裁定・別集計することで、既知ラベルの適合率では表せない価値を捉えられる可能性がある。
- 以上は次回検証の仮説。元の評価セットや集計の変更、今回の実測結果への遡及適用はしない。

## 既存知識との接続

- 先行記事・元Seed: [さくらAI比較](https://zenn.dev/minewo/articles/sakura-ai-engine-agent-review-comparison) / [元Seed](./2026-11-02-sakura-agent-review-comparison.md)。
- DATの実験正本: https://github.com/s977043/dynamic-agent-topology/tree/ddc89fc4e47195941f8628f2dcfdedf866dd4c9f/research/sakura-review-pilot。プロンプト、case-manifest、oracle、検査手順をcommitで固定して参照する。
- [DAT EXP-001の判断記録](https://github.com/s977043/dynamic-agent-topology/blob/main/experiments/EXP-001-t0-vs-t1/DECISION.md) は別の実装タスク比較。数値を直接比較・合算しない。
- 既存のQA/レビュー記事Seed（2026-12-11-ai-review-qa-session、2026-12-09-judgment-placement-review-triage、2026-12-09-review-skill-not-to-flag）とは、評価データ設計を主軸にして重複を避ける。QAが出したPASSの検証という企画（my-blog #1134/#1135）とも区別する。
- PlanGateの事前条件、River Reviewの根拠に基づく採否判断、DATの構成比較は将来の応用候補。実装済み・有効性確認済みとは書かない。

## 記事化の角度

第一候補（Zenn向け技術深掘り、媒体は未決定）：

- Experience: 132回の比較検証で検出率の天井に達し、保留が残ったという観測から始める。
- Evidence: Q01/Q09/Q06の仕様・コード・oracleを小さな例で比較する。
- Analysis: 既知欠陥の検出と仕様の網羅性、誤検出と防御的提案、妥当な追加指摘と保留の区別。
- Tutorial: 仕様、入力前提、期待動作、再現チェック、既知ラベル、裁定基準、予備/本評価の分離を点検する手順。必要なら新しい合成fixtureでオフライン確認する。未実行のfixtureを実測と扱わない。
- 持ち帰り: 自分の評価セットの「改善を測れる余地」と「正否を判断できる根拠」を点検する。

### 続編・派生候補（仮）

| 回 | 仮テーマ | 読者が得るもの | 必要な根拠・追加検証 |
| --- | --- | --- | --- |
| 1（公開済み） | 検証役の追加に価値はあるか | A/B/Cの対照比較と判定保留の扱い | 既存公開記事。結論を変更しない |
| 2（本Seedの第一候補） | AIコードレビューの正解データをどう設計するか | 仕様とoracleの対応、追加指摘と保留を区別する方法 | 固定済み3ケース、必要なら新しいオフラインfixture |
| 3 | 独立レビューは見落としを減らせるか | 一次結果を見せる/見せない設計の違い | 共有一次結果と非共有の条件を分けた新しい対照比較。同一モデルの独立実行と異モデル比較も分ける。未実施 |
| 4 | 検証役をいつ追加すべきか | 品質・負担の採用条件と限定導入 | 難易度・リスクを事前定義し、追加しない場合と追加する場合を比較。見落としと誤検出、人間の確認負荷を測る。未実施 |
| 5 | DATで動的にエージェント構成を選ぶ | 固定構成と条件付き選択を公平に比較する方法 | 選択条件を予備セットで固定し、held-outケースで比較。選択自体のコストと見逃しも測る。未実施 |
| 6 | River Reviewに検証結果をどう還元するか | 評価ラベル、根拠、保留、採否判断を分ける設計 | 現行RRの契約・実装を確認し、限定PoCの検証証跡を取得。未実施 |

派生候補はタイトル・順序・媒体を確定するものではない。主張が独立し根拠が揃った段階で既存のSeed/Article Plan運用に従って分離する。1記事に全論点を詰め込まない。

## 次に試すこと

- [ ] 固定版のQ01/Q06/Q09と対応oracleを再取得し、公開可能な最小コード例と「前提・期待動作・チェック・既知ラベル」の対応表を用意する。元fixtureは変更しない。
- [ ] Q01の入力前提を変えた合成例を別のfixtureに作る。小数入力が契約外なのか、明示拒否の対象なのかを仕様に書き、失敗先行で再現チェックを作る。結果は新規観測として記録する。
- [ ] 欠陥あり/なし、難易度、重大度、ケースの関連性を事前に定義する。予備評価と本評価を分離し、結果を見て都合よく本評価を選び直さない。
- [ ] 既知TP/FP、重複、additional、pendingの定義と採点手順を固定する。未知の妥当指摘は再現根拠と独立裁定を必要とし、未裁定は保留する。件数と分母を記録する。
- [ ] 個別指摘の遷移分析は、公開可能なデータと対応する採点の利用可否を確認できた場合だけ行う。データがない場合は未実施とする。
- [ ] 第一候補の記事化時に、元記事と既存QA記事の重複、中心主張、読者の持ち帰り、一次情報、書かない範囲を整理してDraft Article Planを作る。
- [ ] 新しいモデルAPI実験、動的選択、RRへの実装は別計画とし、予算・実行・採用・公開の各ゲートに従う。

## 追記ログ

### 2026-12-13

- 公開済み記事の改訂を起点に、評価設計を別記事の主題として捕捉。元記事の実測値・正式判定を維持し、続編の候補を整理した。
- 公開記事の更新経緯は [my-blog #1140](https://github.com/s977043/my-blog/pull/1140) と [#1141](https://github.com/s977043/my-blog/pull/1141) を参照（記事管理の履歴であり、技術的な主張の一次資料はDATの固定版と公開記事）。
- ここではSeedのみを作成。記事本文、Draft Article Plan、新規実験、OSSの変更、公開操作は行わない。
