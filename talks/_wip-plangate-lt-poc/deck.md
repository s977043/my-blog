---
marp: true
paginate: true
size: 16:9
---

# 承認なし、コードなし

AI に実装させる前に、計画を承認する

<!--
message: AI に書かせる前に承認する、というテーマを一言で示す
attention: タイトル
layout: hook
columns: 1
time: 0:30
evidence: brief.md Core Thesis
-->

---

# 実装の前に、何を承認していますか

<!--
message: 聴衆が自分の運用を振り返る問いを置く
attention: 問い
layout: question
columns: 1
time: 1:00
evidence: brief.md Audience Problem
-->

---

# 3 点が揃うまで、本番コードを書かせない

![w:1120 人が承認した計画・タスク・受入テストの 3 点が揃うと、ゲートを通って本番コードに進める](figures/approved-set.png)

<!--
message: PlanGate は、人が承認した計画・タスク・受入テストが揃うまで本番コードを書かせない
attention: 「書かせない」
layout: evidence
columns: 1
time: 1:30
evidence: PlanGate README 冒頭の説明
-->

---

# 5 つの段で進める

![w:1120 計画、承認、実装、検証、引き継ぎの 5 段が並び、承認と実装の間にゲートがある](figures/gate-flow.png)

<!--
message: 型は 5 段で、承認は実装の手前にある
attention: 承認
layout: progressive-diagram
columns: 1
time: 2:00
evidence: PlanGate README「PlanGate の本質的価値」の表
-->

---

# 承認は、ツールで検査できる

- plan.md なしの本番コード編集
- 承認なしの実装
- 承認後の plan.md の改変

hook を配線した場合（Level 3 以降）

<!--
message: 承認の有無と承認後の改変は、hook を配線すると hook と CLI で検査できる
attention: 「ツールで検査できる」
layout: evidence
columns: 1
time: 1:30
evidence: PlanGate README「不変条件を hook / CLI で検査できます」の一覧
-->

---

# まず Level 1 から

計画の承認だけ。ツールの検査は Level 3 から

<!--
message: 導入は計画の承認だけの Level 1 から始められる。hook による検査は Level 3 から
attention: 「Level 1」
layout: application
columns: 1
time: 1:30
evidence: PlanGate README「段階的導入レベル」
-->

---

# 書かせる前に承認し、承認を検査する

<!--
message: Talk Brief の core_thesis と一致させる
attention: 一文の持ち帰り
layout: takeaway
columns: 1
time: 0:45
evidence: brief.md Core Thesis
-->
