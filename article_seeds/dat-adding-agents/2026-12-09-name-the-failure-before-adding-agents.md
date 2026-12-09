---
seed_id: seed-20261209-name-failure-before-adding-agents
title: "エージェントを足す前に、減らしたい失敗を言えるか"
date: 2026-12-09
status: seed
topics:
  - ai-agent
  - dynamic-agent-topology
source: experience
source_url: https://github.com/s977043/dynamic-agent-topology/pull/353
source_ref: s977043/dynamic-agent-topology experiments/EXP-001-t0-vs-t1/DECISION.md, docs/ARCHITECTURE_GUIDE.ja.md (main d93189f)
evidence_status: verified
promoted_to:
  - articles_note/new/name-the-failure-before-adding-agents.md
article_type_candidates:
  - insight
---

# エージェントを足す前に、減らしたい失敗を言えるか

## 観測事実

- DAT の EXP-001（18 Run の Pilot）では、T0（実装役1体）と T1（実装役→検証役）の成功率がともに 9/9、回帰と人の介入がともに 0 だった。平均総トークンは T1 が T0 の約 2.2 倍で、判断は Keep T0。
- T1 の採用基準の1つ「回帰または人の介入の少なくとも一方が改善する」は、T0 がすでに 0 のため改善の余地がなかった（DECISION の判断基準との照合、基準2「床効果」）。
- DECISION の開示事項 13: この3 Scenario は T0 で既に解ける難度で、T1 の品質上の寄与を測れる難度の Task では結果が変わり得る。
- アーキテクチャ解説（PR #353）は「限定的な比較実験」と「実務への標準採用」を区別すると定めている。

## 自分の解釈

- 役割を足す前に「今の構成で何が失敗しているか」を言えないと、足した効果を確かめる場所がない。
- 「足さない」判断と「その役割は役に立たない」という判断は別物。

## 違和感 / Reader Problem

確認役のエージェントを足すと安心できるが、チームの標準にしてよいかを説明する材料がない。

## 今の仮説

足す前に「減らしたい失敗」を1つ書き、それが起きるタスクで比べると、採否を話せる。この手順の効果は未検証。

## 既存知識との接続

- `Qiita/public/dat-exp-001-advent.md`: 実験の条件・結果・再集計手順（実装者向けの実験報告）
- `articles/dat-observation-gaps.md`: 運用記録の欠損

## 記事化の角度

- Insight: チームの採否を決める人向けに、比較の前に言語化することを1つに絞る（note）

## 次に試すこと

- [ ] 過去に失敗したタスクを使い、T0 と T1 を比べる（未実施）

## 追記ログ

### 2026-12-09

- 起点セッションの仮の切り口「必要性をどう確かめるか」は、Qiita の実験記事の持ち帰り（T0 と役割を1つ足した構成を比べる）と重なるため、比較の前段「減らしたい失敗を言えるか」に絞った。

## Draft Article Plan: note/name-the-failure-before-adding-agents

- channel: note（個人。媒体は起点セッションの判断で、著者未指定）
- slug: name-the-failure-before-adding-agents
- article_type: insight
- 仮タイトル: AIエージェントを増やす前に。「どの失敗を減らしたいか」を言えますか
- reader_problem: 開発で AI エージェントを使うチームの運用を考える人が、確認役のエージェントを足すと安心はできるが、標準にしてよいかを決められない
- central_claim: エージェントを足す前に、今の構成で減らしたい失敗を1つ言えるようにする。言えなければ、足した効果を確かめる場所がない
- takeaway: 足したい役割について「減らしたい失敗・それが起きるタスク・見合う追加コスト」を実行前に書く
- out_of_scope: 下記「書かない範囲」のとおり

### Evidence Boundary

- Observed: 著者の OSS（DAT）の EXP-001 の結果。出所は固定コミットの DECISION
- Verified: DAT は構成の提案と記録をするだけで自動実行しない（`docs/ARCHITECTURE_GUIDE.ja.md` 01章、`skills/dat-select/SKILL.md`）
- Interpretation: 「減らしたい失敗を先に言う」という手順は、EXP-001 の床効果から筆者側が引き出した整理。著者未確認で、手順の効果も未検証
- 仮想例: 本文の「境界値の修正で既存の動作を壊す」は説明用の例で、実際に起きた事例ではない

### 書かない範囲

守る線:

- マルチエージェント一般の優劣、EXP-001 の条件を超える一般化
- 請求額・速度の比較
- 著者が語っていない失敗談や感情の創作
- 会社リポジトリの事例

文章上よければ触れてよい:

- 5 Plane、R0 の分岐、段階導入などの DAT の仕様（本稿では扱わない）
