---
seed_id: seed-20261214-fabric-broken-aggregate-checks
title: "AI エージェントの実験記録を Fabric で集計し、壊れた集計を見抜く"
date: 2026-12-14
status: seed
topics:
  - microsoft-fabric
  - ai-agent
  - evaluation
source: experience
source_url: https://github.com/s977043/dynamic-agent-topology/issues/351
source_ref: s977043/dynamic-agent-topology research/fabric-analytics-351（PR #354・#367・#368・#369、2026-12-15確認時点ですべてマージ済み）
evidence_status: observed
promoted_to: articles/fabric-broken-aggregate-checks.md
article_type_candidates:
  - experience
  - evidence
---

# AI エージェントの実験記録を Fabric で集計し、壊れた集計を見抜く

## 観測事実

- 個人 OSS Dynamic Agent Topology（DAT）の EXP-001（T0 単体エージェントと T1 Worker→Verifier の比較、完了 18 Run・9 ペア）の公開記録を、許可リストを通して 5 表にし、Microsoft Fabric の Lakehouse・Notebook で集計した（#351）。
- Fabric 上の集計は、既存の正本スクリプト 2 本（`summarize_experiment.py`・`compare_paired_blocks.py`）の出力と全キーで一致した。集計 JSON の SHA-256 はローカル・Fabric・エクスポートからの再現で同じ値だった。
- 検査を付けても、独立レビューで検査の穴が何度も見つかった。例: `1` と `1.0` を区別しない行比較、上書き保存になる再投入、状態ラベルを残したまま値を書き換えても通る異常系の検査。
- 実行時、コードをクリップボード経由で貼った際に `\` が `¥` に化けて失敗した（実施者の調べ）。

## 自分の解釈

集計の値を出すこと自体は簡単で、難しいのは「壊れた集計が黙って通らない」ことを示す部分だった。

## 違和感 / Reader Problem

AI エージェントの比較実験は件数が少なく、欠測・重複・失敗試行の扱いを 1 つ間違えると結論が変わる。それでも集計結果は、壊れていても普通の数字に見える。

## 今の仮説

分析基盤（Fabric など）に載せるときの価値は、速さや規模より、正本との照合と異常系の検査を載せ替え先でも同じように回せるかにある。18 件では Fabric でなければできない分析は示せていない。

## 記事化の角度

- Experience: 4 本の PR と独立レビューで検査の穴を埋めていった過程
- Evidence: 正本照合・合成 fixture・エクスポートからの再現の結果

## 追記ログ

### 2026-12-14

- Seed を作成し、Draft Article Plan を追加した。記事の軸は元の Fabric セッションの提案を推奨として書いた。著者の確定はまだ。

## Approved Article Plan: zenn/fabric-broken-aggregate-checks

- approved_at: 2026-12-15
- channel: zenn
- slug: fabric-broken-aggregate-checks
- article_type: experience / evidence
- axis: 「壊れた集計を見抜く」。中心主張は著者が 2026-12-14 に確定（「この内容で、より深堀りして」）
- reader_problem: AI エージェントやチーム構成を比較する小さな実験の記録を、分析基盤で集計しようとしている開発者。集計は出るが、欠測を 0 にした・重複を片方捨てた・失敗試行を分母に入れた・感度分析に本判断を紐付けた、といった壊れ方は数字を見ても分からず、どこまで信じてよいか判断できない
- central_claim: 集計できただけでは結果を信じない。分析基盤に移したら、その結果が正しいことを移した先で確かめる。Fabric では Lakehouse・Delta 表・Notebook・SQL でそれを実測で示せたが、Fabric でなければできない新しい分析はまだ示せていない
- dual_goal: OSS（DAT の許可リスト・合成 fixture・照合コードを読者が自分のデータに使える）とコンテスト（Fabric を取り込み・蓄積・分析・提供の中核に置き、手順・構成図・コード・前提条件で再現性を示す）を両方満たす
- out_of_scope: EXP-001 の結論（Keep T0）の一般化や新規発見としての主張、T0 と T1 の優劣、Fabric の性能・費用・他製品との比較、Fabric の網羅的な使い方、テナント・ワークスペースなどの識別子、会社リポジトリの観測、試用の終了後の挙動
- claim_boundary: required
- claim_boundary_reason: マージ済みの PR の実測記録を引用し、18 件の Pilot 1 回から一般化しないため
- lifecycle: REVIEWED（著者が 2026-12-15 に PR #1148 のマージと記事公開を指示。公開準備・実反映は別途確認）
- publication_target: Zenn「Microsoft Fabric」コンテスト（公開目標 2026-12-30、応募締切 2027-01-11）。公開・応募の判断は著者
- tracking: https://github.com/s977043/dynamic-agent-topology/issues/351

### Evidence Boundary

引用元はすべて s977043/dynamic-agent-topology の `research/fabric-analytics-351/`。2026-12-15 に確認した状態で固定する。4 本ともマージ済み。

| PR | 状態 | 引用する commit |
| --- | --- | --- |
| #354 PR-A 計画・契約 | マージ済み | `c2f1aec86db4f6a2491f19894636e216bbb3ce77`（main） |
| #367 PR-B ローカル抽出 | マージ済み | `2e2dde4c963c3519b15c92860a3683efdcd080cd`（main） |
| #368 PR-C Fabric 取り込み | マージ済み | `a11fda6da487ef6d73cb07d729d2f6124ded0c68`（main） |
| #369 PR-D 異常系・再現 | マージ済み | `c7026d342af32548ef5d04ebdf4311473e5190e9`（main） |

- Observed:
  - Fabric の実行は実施者（著者）が Notebook に貼り付けて行った。1 回目はクリップボード経由で `\` が `¥` に化けて失敗した（`evidence/pr-c-fabric.md`「実行の経過」）
  - Fabric 上の画面とログ: `evidence/v08-log-1.png`・`v08-log-2.png`・`v08-chart.png`・`pr-d-log.txt`・`pr-d-scopes.png`
- Verified:
  - 取り込んだのは完了 18 Run・9 ペア・記録された失敗試行 3 件・判断 9 行。許可リスト `0.2.0` を通し、`notes` などの自由文は送っていない（PR-B の記録、`README.md`）
  - ローカルの独立実装が正本 2 本の全キーと一致（`evidence/pr-b-local.md`、`122/122`）
  - Fabric の Delta から読み戻した行だけの集計が、ローカルと同じ SHA-256 `68e827d3…` になり、SQL の集計とも一致（`evidence/pr-c-fabric.md`）
  - 合成 fixture 7 ケース（欠測・対象外・観測された 0、片側欠落、重複、統制の不一致、未登録の環境、分母 0）が Fabric 上でも期待どおり判定され、実測の表は変わらなかった（`evidence/pr-d-fabric.md`）
  - 16 件版の図に除外理由と「判断は 18 件版で下された」を表示し、失敗試行は分母の外に `unknown` 付きで表示した（同上）
  - ダウンロードした Notebook 1 ファイルの中身だけで集計を再現し、正本と全キーで一致（同上、V09）
  - 独立レビュー（Codex）で見つかった検査の穴: `1` と `1.0` を区別しない比較、上書き保存の再投入（PR-C）、状態ラベルを残した値の書き換え・記録にない試行の追加を見逃す検査（PR-D 第1回）
  - 言えないこと: Fabric でなければできない分析、EXP-001 の結論を超える新しい発見、試用の終了後に新しくエクスポートできること（各記録の「言えないこと」）
- Hypothesis:
  - 分析基盤の価値を示すには、規模の大きい入力や、ローカルでは難しい分析が別に要る

### Outline

1. 集計は出た。でも、壊れていても同じ顔をしている
2. 題材: 18 Run の小さな実験記録と、正本スクリプト
3. 送るものを絞る: 許可リストと 5 表
4. 移した先で正本と照合する: Delta 往復・全キー一致・SQL
5. わざと壊す: 合成 fixture 7 ケースと、レビューで見つかった検査の穴
6. 見せ方も検査する: 16 件版の図と、失敗試行の分母
7. クラウドを離れても再現できるか: エクスポートからの再現
8. 言えること・言えないこと（Fabric を使った理由を含む）

### 2026-12-15

- 著者の確定を受け、central_claim を言い直した。コンテスト要項（https://zenn.dev/contests/microsoft-fabric-2026 、2026-12-14 取得）の審査基準（課題解決と Fabric 活用の合理性、再現性・発展性、独創性）に合わせ、初稿を手順・構成図・コード・自分のデータへの適用の形に書き直した
- 仮想ペルソナ 5 人の感想と編集部レビュー（必須 1・推奨 7）を受け、用語の表、失敗試行を分母に入れたときの成功率の例、Fabric を使った理由、Notebook のログ画像、clone の手順、未実施の発展を追記した。#354・#367・#368 がマージ済みになったため、Evidence Boundary の commit を更新した
- 親セッションのレビュー（必須 2・推奨 1）を反映した。#369 が c7026d3 でマージされたため引用 commit を更新し、ブランチ前提の手順を削除した。失敗試行を分母に入れた成功率の数値は、data-dictionary の表示規則（counts_as_attempt が UNDECIDED の間は率を出さない）に合わせて削除した

- 2026-12-15: 著者から PR #1148 のマージ・記事公開の明示指示を受領。固定 commit、token 比の定義、正常系を含む 7 ケース、Notebook のセル生成手順と専用 Lakehouse の制約を補正。公開済みとはまだ記録しない。
