---
seed_id: seed-20261222-approval-vs-verification-display
title: "AI の承認は、何を確認したと言えるのか"
date: 2026-12-22
status: seed
topics:
  - ai-driven-development
  - plangate
  - river-review
source: experience
source_url:
source_ref: s977043/PlanGate#1722
evidence_status: observed
promoted_to:
article_type_candidates:
  - experience
  - analysis
---

# AI の承認は、何を確認したと言えるのか

> Metadata contract は `../TEMPLATE.md` と `../../docs/article-lifecycle-contract.md` を正とする。

## 最近起きたこと

PlanGate の arbiter を空のプロジェクトで動かすと、hook の物理配線を変える差分が人を通らずに AUTO_APPROVED になる漏れが見つかった（s977043/PlanGate#1722、修正 PR は #1728 でマージ前）。同梱の写しを使う Plugin 利用者にも同じ影響がある。単体テストでは気づけなかった。

River Review でも、手順を踏んでいない検証が「確認済み」と出る（s977043/river-review#3074）。どちらも「手順を踏んだこと」と「確認できたこと」が出力上で区別されない形で現れた。

## 今の仮説

見つける力の不足だけでは説明できず、出力が「やった」と「確かめた」を区別しないことが問題の根にある。少数の実例からの観察であり、一般化と効果は主張しない。

## 記事化の角度

- Experience: 自作ツールを空の環境で試して穴を見つけた経緯
- Analysis: 承認の判定が入力（変更ファイル、申告）で変わる仕組みと、表示で区別すべき状態

## Approved Article Plan: zenn/approval-vs-verification-display

- approved_at: 2026-12-22
- channel: zenn
- slug: approval-vs-verification-display
- article_type: experience
- reader_problem: AI の承認や PASS を導入したが、承認ログがあっても、誰が何を確かめたのか説明できない。
- central_claim: AI の承認では、判定が一貫して正しく見えても、確認できているのは照合先の範囲だけである。その照合先が最新かは、出力から読み取れない場面があった。（2026-12-22 著者決定: 通読確認で、事例の実体が「照合先の表が古かった」であり当初の主張より狭いと分かり、主張を事例に合わせて限定した）
- out_of_scope: 会社リポジトリでの利用事例と所感（匿名化しても書かない）、PlanGate #1733 と、その出所である業務アプリでの観測、効果の測定、他製品との比較、CLI の使い方、v2 preview の評価。
- claim_boundary: 個人リポジトリの公開 Issue と PR の範囲。「区別できない形で出た場面が複数あった」までで、「区別されない」と断言しない。少数の実例で、改善効果は主張しない。#1728 は未マージの状態で書く。レビューの回数は #1728 の記録どおりに書き、変更の規模（29 ファイル）も併記して小さく見せない。
- recommended_channel_reason: 再現表とコードの引用が中心の技術の深掘りのため

### 初稿後の著者回答（2026-12-22）

- 価値: 自チームの AI 承認フローを、申告か実測か、検証者は別か、確認済みの証跡は何か、の3問で点検できます。
- 伝えたいこと: 承認の問題は検出力だけではなく、手順を踏んだことと確認できたことが出力で区別されない場面があることです。
- ターゲット: AI の承認やレビューを導入済み、または設計中のエンジニアと EM です。

### 初稿後の著者回答（2026-12-22）

- 価値: 自チームの AI 承認フローを、申告か実測か、検証者は別か、確認済みの証跡は何か、照合先は正本と同期されているか、の4問で点検できます。
- 伝えたいこと: AI の承認では、判定が一貫して正しく見えても、確認できているのは照合先の範囲だけです。その照合先が最新かは、出力から読み取れない場面がありました。
- ターゲット: AI の承認やレビューを導入済み、または設計中のエンジニアと EM です。

### 構成案

1. 導入: 承認ログに approved とあるのに、誰が何を確認したか説明できない。#1722 の再現を結果だけ見せ、この種の仕組み全般で起きうると一般化する
2. 場面: 計画承認と PR レビューを扱う、3〜4 行
3. 山場: 判定が入力で変わる仕組みを #1722 の再現で見せる
4. 直す側の重さ: #1722 の修正に計画レビュー 10 ラウンド、実装後レビュー 2 ラウンド。重さが自己申告に流れる誘因になる、という因果で節 3 につなぐ
5. 設計の方向: 提案段階のものだけ（#3074 の検証方法の欄など）
6. 締め: 自チームの承認フローを点検する 3 問と、状態の表（申告のみ / 実行済み・未照合 / 実行済み・照合済み / 人が確認）

### Evidence Boundary

- Observed:
  - 空のプロジェクトで同梱の arbiter.py に changed_files だけ変えて渡すと、`.codex/hooks/eh-bridge.sh` が AUTO_APPROVED（exit 0）、`.claude/rules/x.md` は HUMAN_ESCALATED（exit 2）になる（#1722 本文の記載）
- Verified（手元で再現済み、2026-12-22）:
  - 空ディレクトリを cwd に、PlanGate main（`3bfe3fd`）の同梱 arbiter.py へ changed_files だけ変えて入力。`src/app.py` は AUTO_APPROVED（exit 0）、`.claude/rules/x.md` は HUMAN_ESCALATED（priority 1: touches-HO、exit 2）、`.codex/hooks/eh-bridge.sh` は AUTO_APPROVED（exit 0）。#1722 の表と一致
  - 入力条件: verdicts approve/approve、lite 4 軸 true、gates PASS、`class: no-merge`。`class: merge` だと priority 3（Human-owned 固定）で全件 HUMAN_ESCALATED になり、漏れは出ない。漏れは no-merge の経路に限る
  - `src/app.py` で `no_new_design` だけ false にすると HUMAN_ESCALATED（priority 2: lite=false）。申告値 1 つで判定が反転する
  - 実行は `python3 arbiter.py --input <json>`。`python3 -I` では同梱モジュール（c3_contract）を読めず起動しない
- Verified（公開情報で確認済み）:
  - #1722 と #1728 の存在、7 行の追加、計画レビュー 10 ラウンド、実装後レビュー 2 ラウンド（PR 本文と docs/working/TASK-1722、2026-12-22 に確認）。#1728 は 29 ファイル、+2311/-84、マージ前
  - river-review#3074 の本文は、初版の「指摘はどれも実害に当たった」を取り下げ済み
- Unverified:
  - 「レビュー指摘が実行すると外れた」事例の公開根拠（見つからなかったため記事には使わない）
  - 所要時間などの数字、効果の大きさ

### 2026-12-22 方針

著者の判断: #1733 を外し、#1722 を主軸にする。節 4 の検証側の話（river-review の QA 入口）は、出所に会社リポジトリの観測を含むため、扱いは未決定（本文では予告に留める案）。

## 次に試したいこと

- [x] #1722 の再現表を手元で再実行して確かめる（2026-12-22 完了）
- [x] #1728 のマージ状況を再確認する（2026-12-26 確認: 2026-12-22 JST にマージ、`638e120`。最新リリース v8.26.0 は修正を含まない。本文の未マージの記述を更新）
- [ ] 節 4 の検証側の話を入れるか、著者が決める
