---
title: "はじめに"
---

:::message
- 対象読者: Claude CodeやCodexでAIレビューを使い始めた、またはチームへの導入を考えているエンジニア・テックリード
- 前提: PRレビューの経験があること。River Reviewの導入手順は第14章で最小限だけ扱い、詳細はREADMEに任せます
- 得られること: レビュー判断を機械・AI・人間のどこへ置き、どう検証・改善するかを、自分のチームで設計するための考え方
:::

この本は、River Reviewの機能一覧を説明するための本ではありません。

中心に置く問いは次です。

> **AIが生成する成果物が増えるほど、何を見て、何を根拠に、誰が「良い」と判断するのか。**

AIエージェントによってコードを書く速度は大きく上がりました。一方で、成果物を作る速度が上がっても、その成果物を受け入れてよいかを判断する速度は自動では上がりません。

生成される量が増えるほど、「計画と一致しているか」「テストは必要な失敗パスまで確認しているか」「AIのレビューコメント自体は正しいか」「どこから先は人が責任を持って判断すべきか」といった問いが増えます。

**チームの判断基準を、コードに。**

筆者が開発しているOSS [River Review](https://github.com/s977043/river-review) では、レビューの基準を Skill としてリポジトリで管理します。この考え方を **Review Judgment as Code** と呼びます。

レビュー観点・判断基準・Evidence・責任範囲・エスカレーション条件・品質評価方法を、一度きりのプロンプトや個人の経験に閉じ込めない考え方です。これらを **versioned / repo-owned / testable な資産**として持ちます。

## River Reviewを「AIコードレビューツール」とだけ捉えない

現在のRiver Reviewは、自身を **Review Judgment Platform / team-owned audit layer** と位置づけています。

入力はdiffだけではありません。

~~~text
Requirement
Design
Plan
Diff
Tests
JUnit
Coverage
Existing Review
        ↓
   River Review
        ↓
Finding / Evidence / Verdict
~~~

判断をどこで実行するかも分けます。

~~~text
Deterministic
Heuristic
Agentic Review
Human Judgment
~~~

機械で証明できるものは機械へ、意味理解が必要なものはAgentic Reviewへ、責任や不可逆性を伴うものはHuman Judgmentへ置きます。

## この本で扱うこと

1. **Why** — なぜAI時代にレビュー判断の設計が必要なのか
2. **What** — River Reviewは何を責務として持つのか
3. **Design** — Skill / Artifact / Evidence / Judgmentをどう分けるのか
4. **Practice** — Plan / Diff / Tests / Review Resultを実際にどうレビューするのか
5. **Reliability** — AIレビューそのものをどう検証するのか
6. **Improvement** — MemoryとEvaluationで判断基準をどう改善するのか
7. **Adoption** — チームへどの順序で導入するのか

目標はRiver Reviewのコマンドを暗記することではありません。「この判断は機械で決めるか、AIへ任せるか、人が判断するか」「何をEvidenceにするか」を設計できる状態を目指します。

## 用語マップ

本書に繰り返し出てくる用語を、先にまとめておきます。

| 用語 | まずはこう読む |
| --- | --- |
| Skill | **何を判断するか**。レビュー職務と判断基準 |
| Artifact | **何を材料にするか**。Plan / Diff / Testsなどの入力 |
| Evidence | **何を根拠にするか**。Findingを再確認できる材料 |
| Judgment Placement | **どこで判断するか**。機械・ルール・AI・人間の配置 |
| Human Judgment | **誰が責任を持つか**。受入・例外・不可逆な判断 |
| Finding | レビューで見つかった個々の指摘 |
| Verdict | レビュー結果としての判断材料。mergeの許可ではない |
| Gate | Plan段階・実装段階など、**いつ判断するか**の境界 |
| Riverbed | 過去のレビュー判断を記録し、次のレビューで再利用する記憶 |

ほかの用語は[付録A 用語集](https://zenn.dev/minewo/books/river-review-guide/viewer/a1_glossary)にまとめています。

:::message
**すぐ試したい場合は、[第14章「最初のRiver Reviewを実行する」](https://zenn.dev/minewo/books/river-review-guide/viewer/14_first-review)から読んでも構いません。** Claude CodeへPluginを入れ、作業中の変更に `/river-review:review-local` を実行するところまでを最小限で扱います。設計の背景は、試したあとで第1部から読めば足ります。
:::

## 3つの読み方

本編33章を必ず最初から最後まで読む必要はありません。目的に合わせて入口を変えられます。

### まず設計思想を理解したい

**第1部 → 第2部 → 第3部** を読んでください。

「なぜ必要か」「River Reviewは何を担当するか」「レビュー判断をどう分解するか」までがつながります。

### 実際のレビューへ使いたい

**第8章 → 第3部 → 第4部 → 第5部** が近道です。

第8章でPluginとCIの実行経路を押さえ、Skill / Artifact / Evidenceを理解します。そのうえで、Plan / Diff / Testsをどうレビューし、レビュー自体の完遂性をどう確認するかを追えます。

### チーム導入を判断したい

**第12・13章 → 第5部 → 第6部 → 第7部** を中心に読んでください。

第12・13章で判断の置き場所と人間が担う範囲を押さえてから、Review Coverage、Memory、Evaluation、Human Judgment、段階導入までを確認できます。

迷った場合は、Partページの「この部で答える問い」と「読み終えたとき」だけ先に読んでから進むと現在地を掴みやすくなります。

## 情報の基準

River Reviewの具体仕様は、**2026年10月6日時点の公開リポジトリ current main** を一次情報として確認して記述します。

公開前レビューで再現できるよう、本書の仕様確認snapshotは次です。

- River Review main: `a61dadfccdcf9ef154ebb23e354a7396a2123ff6`
- Latest Release: **v1.126.0**（2026年10月5日公開）

本書ではrelease済み機能だけでなくcurrent main上のExperimentalな契約も扱うため、次の状態を区別します。

- **Implemented** — snapshotのcurrent mainで実装を確認できる
- **Experimental** — 実装は存在するがStable Contractではない、またはobserve-only / opt-in
- **Planned / Direction** — 設計・roadmap上の予定や長期方向

> **ImplementedはStableと同義ではありません。** 実行コードが存在していても、外部interfaceとしてはExperimentalなものがあります。

River Reviewのmainは今後も変わります。公開・改訂時には、このsnapshot以降の差分とLatest Releaseを再確認します。

### Sources

- [River Review README](https://github.com/s977043/river-review/blob/main/README.md)
- [River Review 設計思想](https://github.com/s977043/river-review/blob/main/docs/philosophy.md)
- [Stable Interfaces](https://github.com/s977043/river-review/blob/main/pages/reference/stable-interfaces.md)
- [River Review Releases](https://github.com/s977043/river-review/releases)
