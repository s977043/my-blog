---
seed_id: seed-20261209-judgment-placement-review-triage
title: "AIレビューに全部投げない：レビュー観点を4つに仕分ける"
date: 2026-12-09
status: seed
topics:
  - code-review
  - river-review
source: experience
source_url: https://zenn.dev/minewo/articles/river-review-judgment-placement
source_ref: s977043/river-review 583cdd50
evidence_status: observed
promoted_to:
article_type_candidates:
  - tips
---

# AIレビューに全部投げない：レビュー観点を4つに仕分ける

## 観測事実

- Zenn の Judgment Placement 記事（2026-08-31 公開、2026-12-09 時点で ♡28）は、レビュー関連の記事で反応が最も大きい
- 著者が CodeRabbit のカレンダー向けに Qiita へ移植することを指示した（2026-12-09）

## Draft Article Plan: qiita/judgment-placement-review-triage

- approved_at:
- channel: qiita
- slug: judgment-placement-review-triage
- article_type: tips
- reader_problem: AI レビューを足すと指摘を読む時間が増え、どの観点を LLM に任せるべきか決められていない
- central_claim: レビュー観点を「証明できる / ルールで拾える / 意味の理解が必要 / 責任が必要」の順に仕分け、上の層で決まるものを AI に回さない
- out_of_scope: Deterministic Gate の Trust Boundary、finding-critic、コスト削減率や精度の効果
- recommended_channel_reason: Zenn の設計記事を、手元で試せる短い手順に書き直す

### Evidence Boundary

- Observed:
  - 本文のスクリプトを使い捨てリポジトリで実行し、3行のうち撤去条件のない1行だけを検出、終了コード 1（Node.js 26.0.0、2026-12-09）
- Verified:
  - s977043/river-review `583cdd50` の `src/lib/heuristic-review.mjs`（対象パス、恒久宣言の許容、severity `nit`、Skill の選択が前提）
  - 同 `pages/explanation/judgment-placement.md`（4層、promotion の条件）
- Unverified:
  - この仕分けを導入した効果（時間・指摘数の変化は計測していない）
