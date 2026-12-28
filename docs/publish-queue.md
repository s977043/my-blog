# Publish Queue（手動公開・デッドラインリスト）

> 週次自動化スケジューラは凍結中（[`archive/README.md`](./archive/README.md)）。これは**人が手動で公開する順番＋締切**のリスト。Codex/Gemini 検証：リストだけでは停滞する→**デッドライン必須・不完全でも締切で公開**（相互リンク完成や2本同時を待たない）。

## #858反映後の再検証

最新mainは `66ff0c82`（[#858](https://github.com/s977043/my-blog/pull/858)）。Open Issueは[#670](https://github.com/s977043/my-blog/issues/670)のみ、Open PRは0件。今回の実行順・検証結果・残件は[公開残件実行計画の再検証欄](./publish-followups-2026-10-15.md#858反映後の再検証実行計画)を参照する。

PRONIは#856〜#858の広報・多視点レビュー指摘と見出し修正まで反映済み。下記Queueの過去日時付き記載は当時の履歴であり、内部数値の扱いや本文は最新mainを正とする。**10/15のPRONI WXR・Packetも本文改訂によりstale**。最新原稿から再生成し、既存note下書きは直接編集で照合する。広報指摘反映と最終承認を同一視せず、社内最終承認・カバー・実表示確認・外部反映は証拠確認まで未完了とする。

#852に10/16の公式note export取り込み実績があるため、Canary比較用ファイルを再探索する。現環境での実ファイル取得と完全比較PASSは未確認。Canaryのcanonical公開URLも未確認であり、公開後のSeed / Graph / Metrics / Learningは開始しない。

## 公開ルール（凍結期間中）

- 1 件ずつ手動公開。締切が来たら**内容が完璧でなくても publish する**（完璧主義の停滞回避＝Gemini 指摘）
- 手順は各記事内「公開当日チェックリスト」に従う（ignorePublish→false / updated_at / コメント削除 / `npm run check` / `npm run publish:qiita`）
- 公開したら下の Done へ移動し、公開日を記録
- Zenn は `published_at` を締切日 18:00 JST に設定 → release/zenn へ反映（公開ペースは [`publish-operating-policy.md`](./publish-operating-policy.md) §Rate-limit 遵守を参照）
  - **実観測の注記（2026-08-28 10:45 JST 実測）**: 当時記載していた「24h/3本」より実効はさらに厳しい。`loop-maturity-rubric-audit`（published_at 2026-08-27 14:45 JST）の **18時間13分後**に release/zenn へマージした `river-review-judgment-placement`（sync PR #551、2026-08-27 23:58 UTC マージ）は、マージから約1時間45分経過時点で **HTTP 403** かつ `https://zenn.dev/api/articles?username=minewo&order=latest` に**未出現**＝deploy されなかった。同時刻の対照群 `loop-maturity-rubric-audit` は HTTP 200 / API 出現あり（id 640688）。**rate-limit 数値の正本は [`docs/publish-operating-policy.md`](./publish-operating-policy.md) §Rate-limit 遵守**（実効 ~24h/1本、`check:zenn-pace` は 1 件 WARN / 2 件 FAIL）。この実測はその「実効 ~24h/1本」を支持する追加観測であり、新規公開の間隔を判断するときに参照する

## 状態遷移（機械可読）

各 Queue 行は先頭に `[state]` を持つ。**エージェントはこの表の遷移条件だけで状態を進め、`requires-human` に入ったら停止して通知する。**

| state | 意味 | 次へ進む条件（機械判定） |
|---|---|---|
| `backlog` | 候補として起票済み。着手可否は未判定 | 締切が設定され、一次情報の参照先が1つ以上ある |
| `ready` | 着手可能。一次情報が揃っている | 対応する `articles/<slug>.md` が存在する |
| `drafting` | 本文執筆中 | `npm run check` が通る |
| `in-review` | レビュー中 | `reviews/zenn/<slug>.md` の `publish-readiness` が `blocked=false` かつ `mustHigh=0` |
| `ready-to-publish` | 公開待ち | `npm run check:zenn-pace` が FAIL でない |
| `publishing` | **main 段だけ公開済み**。`articles/<slug>.md` は `published: true` で main にマージ済みだが、`release/zenn` 未マージのため Zenn には未反映 | `curl -s -o /dev/null -w "%{http_code}" https://zenn.dev/minewo/articles/<slug>` が `200`（＝ Zenn deploy 発火済み）→ `done` へ移し live URL を記録する |
| `requires-human` | **異常停止**。人間の確認が必要 | （機械では進めない。人間が原因を解消して前の state へ戻す） |
| `done` | 公開済み。live URL と HTTP 200 を記録 | — |

#### なぜ `publishing` が要るか（Zenn 公開の2段階性）

Zenn の公開は2段階である。`main` へ `published: true` をマージしても Zenn には反映されず、**`release/zenn` へマージした時点で公開される**（`main` への push は deploy をトリガーしない。rate-limit 対策。手順は [`AGENTS.md`](../AGENTS.md) §「Zenn 公開フロー」）。

そのため main 段のマージから release/zenn マージまでの間、**「記事は `published: true` だが、まだ公開されていない」という窓が必ず生じる**。この窓に対して既存の state はどちらも誤りだった。

- `ready-to-publish` のまま残す → 記事が `published: true` なので `npm run check:queue-drift` が FAIL する（未公開 state なのに公開フラグが立っている＝乖離扱い）
- `done` へ移す → `done` の定義は「公開済み。live URL と HTTP 200 を記録」。この時点では HTTP 200 が取れず、公開されていない記事を公開済みとして扱うことになる（以後の rate-limit ペース計算と相互リンク作業が誤った前提で進む）

`publishing` はこの窓そのものを表す state で、**`published: true` であることが正常**である点が他の未公開 state と異なる。`check:queue-drift` は `publishing` 行に対してのみ判定を反転させ、`published: false` のままの `publishing` 行（main 段の flip が未マージ／巻き戻った）を FAIL とする。

### `requires-human` への遷移条件（異常停止の定義）

以下のいずれかを満たしたら、state を `requires-human` に落として**理由を行末に追記し停止する**。

- `in-review` で改善ループが **5 回**を超えても `mustHigh > 0` が残る
- 改善ループ **2 回連続で `mustHigh` が減少しない**（収束していない）
- `check:zenn-pace` が FAIL（rate-limit 抵触。公開は翌日以降）
- `check:publish-readiness` が `stale`（レビュー後に本文が変わった）
  - **対象外**: `published: false` → `true` のフリップだけによる `stale`。`check:publish-readiness` の鮮度判定は記事の blob hash（`git hash-object articles/<slug>.md`）の一致で行うため、**front matter の `published` 行しか変えていなくても hash は必ず変わる**。つまり公開のたびに機械的に stale が出る。これは「レビュー後に本文が変わった」という本来の検知対象ではないので、`requires-human` に落とさない。判定手順は `git diff` で差分が `published:` の 1 行のみであることを確認すること。確認できたら reviews ファイルの `articleHash` をフリップ後の値へ更新し、**本文が変わっていない事実（diff が `published` 行のみ）を根拠として明記する**。差分が `published` 行以外に及んでいた場合は通常どおり `requires-human` を適用する
- 一次情報の参照先が実在しない（リンク切れ・削除済みスクリプト）

> **なぜ数値を決め打ちするか**: 「収束しなければ人間へ」だけでは、エージェントは収束していないことを自分で認めない。回数という**外形的な基準**にすることで、判定に主観が入る余地を消す。5 回 / 2 回連続は現時点の暫定値で、実測が溜まったら見直す（この数値自体が仮説）。

## Queue（締切順）

2026-10-15 JST の残件・3ループレビュー・再開条件は [公開残件実行計画](./publish-followups-2026-10-15.md) を参照。公開状態は本キュー、Canary は Issue #670 を正本とする。


- `[done]` #17 (zenn) は 2026-12-28 公開済み（下記 Done 参照）
- `[dropped]` **#11 (zenn) 2026-09-10 破棄**: 「worktree 分離だけでは防げない、並列AIセッションのGit事故を事後検知で機械化する」（`articles/parallel-session-git-accident-detection.md`。原稿は完成していたが削除。git 履歴から取り出せる）。**破棄理由**: 題材が my-blog 発で、2026-09-08 に成文化した `AGENTS.md` §題材と媒体の対応（my-blog 発の題材は記事にしない）に抵触する。題材差し替えを検討し growth-lab の同型事故を照合したが、報告された3件のうち2件が実物と一致せず（#1002 は base=develop・3ファイルで150ファイル衝突の痕跡なし、#1007 と #1015 は触るファイルが重複しない）、成立しなかった。加えて記事後半の検知系（`check-pr-staleness.sh` と self-test 9ケース、`scripts/hooks/`）は my-blog にしか存在せず、題材を差し替えると主眼の「事後検知で機械化する」が丸ごと消える。**再開する場合**: 他リポジトリで同型の事故と検知系が揃ってから書き直す。theme-discovery スコアは 17/20 で市場の空白も確認済みだった
- `[done]` #7 (zenn-book) は **2026-06-01 公開完了**（下記 Done 参照）。本文・図・cover・5系統＋ultracode レビュー完了後、release/zenn PR #350 マージで go-live
- `[done]` #9 (zenn)「Bookを多層AIレビューで作った話」は 2026-06-04 公開済み。https://zenn.dev/minewo/articles/multi-agent-book-review-workflow （2026-10-15 JST 再確認: HTTP 200。公開チェーン #372 → #373、下記 Done 参照）
- `[done]` #2 公開時、本文「関連記事」の scope-creep 参照に下記 Done の実 Qiita URL を差し込む（相互リンク確定）
- `[done]` #3〜#6 はデザイン三部作 Qiita 化＋PlanGate Qiita 化。Codex 助言に基づく段階公開（PlanGate → DESIGN.md → penpot-react → open-design）。1週ペース・初動の反応とタイトル調整余地を確保
- `[done]` #6（open-design）は Zenn 原典が 2026-05-26 週公開予定のため、Zenn 公開後の cross-post `:::note info` 有効化を**公開作業の前段**に組み込む（コメントアウト退避済み、手順は記事内 HTML コメントに記載）
- `[done]` #8 (open-design) は memory `project_open_design_article_scheduled` で記録済みの予定日。公開ペースは [`publish-operating-policy.md`](./publish-operating-policy.md) §Rate-limit 遵守を参照
- **`npm run suggest:theme -- --apply` による自動補充は停止中**（2026-09-08）。signal 源が my-blog の `scripts/` と `AGENT_LEARNINGS.md` で、`AGENTS.md` §題材の出どころ（記事作成まわりは書かない）に反する候補しか出さないため。テーマ発掘は他リポジトリを対象に `theme-discovery` スキルで行う。

<!-- 2026-09-08: `[backlog]` 5 件（記事 lint / Zenn 公開運用 / テーマ自動起票）を方針変更により削除した。復活させない。 -->
<!-- suggest:theme:insert-here 自動起票はこの行の直前に追記される。締切未設定の候補が締切つきの行より上に来ないよう、位置を固定している。移動・削除するとスクリプトが停止する。 -->

## Done

- 2026-12-28 zenn approval-vs-verification-display https://zenn.dev/minewo/articles/approval-vs-verification-display （queue #17。**HTTP 200・Zenn API 出現を確認済み**〔published_at 2026-12-28 11:17 JST〕。前回の新規公開〔2026-12-25 09:47 JST〕から 24h 以上空けて公開。公開チェーン: 初稿 #1198 → 改稿 #1224・#1227・#1230 → flip #1232 main 段 → release/zenn #1233。公開直前の PlanGate 最新リリースは v8.26.0 で本文の記述と一致）

- 2026-12-25 zenn review-skill-not-to-flag https://zenn.dev/minewo/articles/review-skill-not-to-flag （queue 外。**HTTP 200・og:title・Zenn API 出現を確認済み**〔published_at 2026-12-25 09:47 JST〕。前回の新規公開〔2026-12-24 09:40 JST〕から 24h 以上空けて公開。公開チェーン: 初稿 #1108 → 実測追記 #1137 → flip #1206 main 段 → 改稿 #1212 → release/zenn #1208）

- 2026-12-24 zenn dat-r0-routing-all-inputs https://zenn.dev/minewo/articles/dat-r0-routing-all-inputs （queue 外。**HTTP 200・og:title・Zenn API 出現を確認済み**〔published_at 2026-12-24 09:40 JST〕。前回の新規公開〔2026-12-15 10:55 JST〕から 24h 以上空けて公開。公開チェーン: 本文 #1109 → flip #1203 main 段 → release/zenn #1205〔記事と図のみ。CI の依存監査を通すため #1197・#1201・#1202 の修正も同梱〕）

- 2026-12-15 zenn fabric-broken-aggregate-checks https://zenn.dev/minewo/articles/fabric-broken-aggregate-checks （queue 外。Microsoft Fabric コンテスト向け技術検証記事。**HTTP 200・og:title・Zenn API 出現を確認済み**〔id 711968、published_at 2026-12-15 10:55 JST〕。前回公開〔2026-12-13 07:18 JST〕から約51.6h 空けて反映。公開チェーン: 原稿改善 #1148 → flip #1163 main 段 → sync #1164 release/zenn。コンテスト応募は未実施。本文は note シリーズとは独立した記事。）

- 2026-12-13 zenn surface-ultra-hybrid-qa https://zenn.dev/minewo/articles/surface-ultra-hybrid-qa （queue 外。Zennfes Autumn 2026 構想部門の応募記事〔締切 12/16、応募は著者〕。**HTTP 200・og:title・Zenn API 出現を確認済み**〔id 708251、published_at 2026-12-13 07:18 JST〕。前回公開〔2026-12-11 08:26〕から約 47h 空けて反映。sync PR は 24h 経過前に Draft で作り、マージ可能な時刻をタイトルに記載した。公開チェーン: 初稿 #1115 → flip #1123 main 段 → 校正 #1132 → sync #1136 release/zenn → 公開後改善 #1139）
- 2026-12-11 zenn sakura-ai-engine-agent-review-comparison https://zenn.dev/minewo/articles/sakura-ai-engine-agent-review-comparison （queue 外。Zennfes Autumn 2026 の応募候補〔締切 12/16、応募は著者〕。**HTTP 200・og:title・Zenn API 出現を確認済み**〔published_at 2026-12-11 08:26 JST〕。前回公開〔2026-11-24 14:44 の Book〕から 401.7h 空けたため rate-limit に触れず、マージ直後に反映。公開チェーン: レビュー #1104 → タイトルと冒頭 #1110 → C対B の再集計と公開前レビュー #1116 → flip #1122 main 段 → sync #1124 release/zenn）
- 2026-12-06 qiita plangate-advent-start https://qiita.com/mine_take/items/00819aef2e6a29756dc9 （queue 外。2026-12-15 の Qiita 同期確認で Done 未記録と判明し追記。**HTTP 200 を確認済み**〔id 00819aef2e6a29756dc9、created_at は Qiita API より〕）
- 2026-12-06 qiita river-review-advent-skill https://qiita.com/mine_take/items/9e228e518be155b01bd9 （queue 外。2026-12-15 の Qiita 同期確認で Done 未記録と判明し追記。**HTTP 200 を確認済み**〔id 9e228e518be155b01bd9、created_at は Qiita API より〕）
- 2026-11-24 zenn book plangate-agent-governance https://zenn.dev/minewo/books/plangate-agent-governance （queue 外。**HTTP 200・Zenn API 出現を確認済み**〔published_at 2026-11-24 14:44 JST〕。前回公開〔2026-11-23 07:23〕から 31.3h 空けて反映。公開チェーン: v8.24.0 更新 #1052 → flip #1063 main 段 → sync #1064 release/zenn）
- 2026-11-23 zenn dat-observation-gaps https://zenn.dev/minewo/articles/dat-observation-gaps （queue 外。**HTTP 200・og:title・Zenn API 出現を確認済み**〔published_at 2026-11-23 07:24 JST〕。前回公開〔2026-11-18〕から 120.9h 空けたため rate-limit に触れず、マージ直後に反映。公開チェーン: レビュー #1043 → 図の追加 #1047 → flip #1057 main 段 → sync #1058 release/zenn）
- 2026-11-18 zenn claude-code-hook-fail-open https://zenn.dev/minewo/articles/claude-code-hook-fail-open （queue 外。**HTTP 200・og:title・Zenn API 出現を確認済み**〔published_at 2026-11-18 06:31 JST。図 2 枚の配信と alt も公開ページで確認〕。前回公開〔2026-10-29〕から 24h 以上空けたため rate-limit に触れず、マージ直後に反映。一次情報は growth-lab の `.claude/hooks/safety.sh`。公開チェーン: レビュー #1044 → 図 2 枚と Codex レビュー反映 #1046 → flip #1048 main 段 → sync #1049 release/zenn。Codex レビューで、本文の `trap EXIT` が実物の hook に入っていないと判明し、「さらに足すなら」の推奨へ書き換えてから公開した）
- 2026-11-05 qiita pnpm-duplicate-lockfile-repair https://qiita.com/s977043/items/43e56cbb1bc22e0ff533 （queue 外。**HTTP 200 を確認済み**〔id 43e56cbb1bc22e0ff533〕。一次情報は digital-omikuji #466〔記事は 03cbb89 時点に固定、公開前に同 PR が develop 取り込み後マージ済みと判明したため一文追記〕。草稿 #957 → `npm run publish:qiita` で公開。タグ `Expo` が `expo` に正規化。公開後の drift 0）
- 2026-10-29 zenn riskmap-first-match-shadow https://zenn.dev/minewo/articles/riskmap-first-match-shadow （queue 外。**HTTP 200・og:title を確認済み**〔Zenn API の一覧には記録時点で未出現〕。一次情報は river-review #2784。前回公開〔2026-10-20 23:41〕から約 200 時間空けたため rate-limit に触れず。公開チェーン: 初稿 #917 → Antigravity リライト #919 → flip #920 main 段 → タイトル変更 #923〔Codex・Antigravity のレビューで「検出方法」を「診断ロジック」へ〕→ sync #924 release/zenn。旧 sync #922 はタイトル変更のため close。既存 3 記事からの張り返しは #921 → #925〔release/zenn update〕）
- 2026-10-27 qiita codex-skill-budget-overflow https://qiita.com/s977043/items/a608df866f86dcfb3874 （queue 外。**HTTP 200 を確認済み**〔id a608df866f86dcfb3874〕。一次情報は river-review #2782。Seed #900 → Plan 反映 #901 → 初稿・レビュー 3 回 #902 → `npm run publish:qiita` で公開。Qiita 側でタグ `Codex` が `codex` に正規化された。公開後の drift は本記事 0 件〔既存の sdd-tdd-nonblocking-agent の drift 1 件は別件〕）
- 2026-10-23 qiita advisory-ai-review-silent-failure https://qiita.com/mine_take/items/e6ee9784ad2e50d0f6eb （queue 外。2026-12-15 の Qiita 同期確認で Done 未記録と判明し追記。**HTTP 200 を確認済み**〔id e6ee9784ad2e50d0f6eb、created_at は Qiita API より〕）
- 2026-10-21 note 個人のAI開発ナレッジを、チームの改善ループへ育てるまで https://note.com/mine_unilabo/n/nf85851cf7f48 （queue #12、会社公式 PRONI。**HTTP 200・og:title を確認済み**。広報チェック OK〔2026-10-20〕・エンジニア 2 名のプレビュー再確認を経て公開。マガジン追加済み。最終反映: #871〔広報コメント 2 件・図 3 枚〕→ #872〔公開前レビュー 2 点〕。note 下書きはエディタで直接編集し、2026-10-21 の公式エクスポートで published/ へ取り込み）
- 2026-10-20 zenn openspec-plangate-living-spec https://zenn.dev/minewo/articles/openspec-plangate-living-spec （queue 外。**HTTP 200・og:title・Zenn API 出現を確認済み**〔id 663451、published_at 2026-10-20 23:41 JST〕。前回公開〔2026-10-14 15:30〕から約 148 時間空けたため rate-limit に触れず、マージ直後に反映。readiness は `blocked=false mustHigh=0 verified=true`〔reviewedAt 2026-10-11〕。公開チェーン: flip #873 main 段 → sync #875 release/zenn）
- 2026-10-14 zenn ai-agent-team-topology-judgment-escalation https://zenn.dev/minewo/articles/ai-agent-team-topology-judgment-escalation （queue 外。**HTTP 200・Zenn API 出現を確認済み**〔id 663450、published_at 2026-10-14 15:30 JST〕。前回公開〔2026-10-13 07:21〕から 24h 以上空けて公開。公開チェーン: Fable 5.1 追記 #836 → flip #837 main 段 → sync #838 release/zenn。`river-review-judgment-placement` からの張り返しは #840 → #842〔release/zenn update もマージ済み。2026-10-15 JST に公開ページでリンクを確認〕）
- 2026-10-13 zenn river-review-core-design https://zenn.dev/minewo/articles/river-review-core-design （queue 外。**HTTP 200・og:title・Zenn API 出現を確認済み**〔id 663452、published_at 2026-10-13 07:21 JST〕。前回公開〔2026-10-11 23:46〕から 24h 以上空け、`check:zenn-pace` の STRICT ゲートが 17.0h 時点で止めたのを 25.3h 時点の CI 再実行で通してからマージ。公開チェーン: レビュー 3 ループ #744 → 公開前レビュー反映 #811 → flip #823 main 段 → sync #825 release/zenn。`river-review-judgment-placement` からの張り返しは #826 → #833〔release/zenn update もマージ済み。2026-10-15 JST に公開ページでリンクを確認〕）
- 2026-10-11 zenn plangate-fresh-context-restart https://zenn.dev/minewo/articles/plangate-fresh-context-restart （queue 外。**HTTP 200・og:title・Zenn API 出現を確認済み**〔id 661227、published_at 2026-10-11 23:47 JST〕。前回公開〔2026-09-06 06:37〕から約 854 時間空けたため rate-limit に触れず。公開チェーン: レビュー #804 → Gemini・Codex・agy 指摘の反映 #808 → flip #805 main 段 → sync #813 release/zenn。#813 には River Review Book の更新〔#785〕を同梱した〔X 告知3本目の窓は終了とユーザー判断〕。レビューで出た「v8.23.0 に standard 以上の規定が無い」は事実誤認で、v8.23.0 のタグで確認して取り下げた〔AGENT_LEARNINGS 2026-10-11〕。関連3本からの張り返しは別 PR）
- 2026-09-09 zenn agent-utilization-vs-flow-efficiency https://zenn.dev/minewo/articles/agent-utilization-vs-flow-efficiency （queue 外。theme-discovery 20/20 で起案し、当日中に企画→執筆→レビュー→公開まで通した。**HTTP 200・Zenn API 出現を確認済み**〔id 648446、published_at 2026-09-09 15:57 JST〕。**前回公開〔2026-09-06 06:37〕から 81.3 時間**空けたため rate-limit に触れず、マージ直後に反映。公開3点セット: 初稿 #632 → 再検証反映 #634 → flip #633 main 段 → sync #635 release/zenn でマージし deploy 発火。一次情報は個人リポジトリ3つ〔growth-lab / PlanGate / river-review〕の実測のみで、`AGENTS.md` §題材と媒体の対応 に従い会社リポジトリと my-blog は使っていない。`/review-improve-loop` を2回〔loops 3 + 1、サブエージェント16体〕。1回目は Loop3 で must/high=0 により早期終了、2回目の最終 Verify が出した high 1件〔在庫側には留保を徹底しているのに PR 側の「速くなった」だけベースラインが無い内部不整合〕を #634 で解消した。レビューで訂正した事実誤り4件: 「97本が一度も push されていない」の過剰断定〔`comm -23` では判定できない。`merge-base --is-ancestor` で 97 = 31 取り込み済み + 66 未統合 に切り分けて実測〕/ 関連記事リンクの 404 / Scrum Guide 2020 の誤引用〔WIP 制限は Kanban Guide for Scrum Teams 側〕/ 上記のベースライン不在。**sync 時の注意 2 件**: ①`sync-release-zenn.sh` の公開影響プレビューが 0 件と誤表示した〔`false→true` の遷移のみ数え、新規ファイルが最初から `true` のケースを検知しない〕ため `published:` を全件手動突合した ②release/zenn に main へ存在しないファイルが 13 件蓄積しており、AGENTS.md §単方向不変条件に反していたため main 側採用で削除した〔うち 2 件は PR #626 の `proni-`→`PRONI-` リネームの削除側が未伝播。sync スクリプトは `articles_note/drafts/` の rename/rename しか自動解決しない〕）
- 2026-09-06 zenn ai-second-brain-multi-agent-memory https://zenn.dev/minewo/articles/ai-second-brain-multi-agent-memory （queue #15、締切 2026-08-31 以降。**HTTP 200・Zenn API 出現を確認済み**〔id 618264、published_at 2026-09-06 06:37 JST〕。公開2点セット: flip #601 main 段〔`publishing` state を新設して初適用〕→ sync #613 release/zenn でマージし deploy 発火。**前回公開〔2026-09-04 02:27〕から 52.2 時間**空けたため rate-limit に触れず、マージ直後に反映された。readiness は `blocked=false mustHigh=0 verified=true`、articleHash は公開フリップ後の値と一致〔フリップは `published` 行1行のみで本文不変〕。なお #602 として先に sync PR を作ったが main が10コミット進んで古くなったため、現行 main から #613 として作り直してクローズした）

- 2026-09-04 zenn proceed-driven-agent-session-log https://zenn.dev/minewo/articles/proceed-driven-agent-session-log （queue #16、締切 2026-09-01 から3日遅れ。公開直前に PR #582 で全面改稿し、タイトルを「AIエージェントの事故・未遂を、次のガードレールに変える — 「進めて」で境界に触れた3件」へ変更。あわせて未反映だった F3〔「漏れ出る」が private リポジトリという実態より強い〕を解消し、`git stash drop` を「不可逆」と断定せず Git 公式ドキュメントの到達不能オブジェクト復旧に言及する形へ修正した。公開3点セット: 改稿 #582 → flip #583 main → sync #584 release/zenn でマージし deploy 発火。**HTTP 200・Zenn API 出現を確認済み**〔id 618265、published_at 2026-09-04 02:27 JST〕。主張境界レビューは一次情報5件すべて一致で Approve〔PR #257/#258 の実在、AGENT_LEARNINGS 2026-05-17/05-18/06-18 エントリと照合〕）

- 2026-08-31 zenn river-review-judgment-placement https://zenn.dev/minewo/articles/river-review-judgment-placement （queue #13、締切 8/29 を 2 日超過。id 640689、published_at 08:41 JST。**rate-limit hit からの復旧事例**: 8/28 08:58 の sync PR #551 マージが前回公開〔8/27 14:45〕の 18時間13分後で、Zenn が「次の記事は投稿数の上限に達したためデプロイされませんでした」と名指しで拒否。同一 deploy の既存 update 2 件は反映されたため、**rate-limit は新規 publish のみに掛かる**ことが確定した。8/28 19:07 に再実行を予約したがネットワークエラーで失敗し、8/31 08:41 に PR #566 で再実行して公開成功〔前回公開から 90 時間〕。公開3点セット: flip #550 main / sync #551〔hit〕/ 再 sync #566。HTTP 200・og:title・Zenn API 出現・canonical リンク〔#548〕・X 導線〔#539〕の反映をすべて確認済み）

- 2026-08-29 note agent-harness-engineering-note https://note.com/mine_unilabo/n/nd6a5d83d1488 （queue 外の新規執筆。「失敗をモデルのせいにしない。AI駆動開発を『Model + Harness』で考える」。記事本体 #558 → 冒頭・結論を個人の経験起点へ調整 #561 → WXR 再生成・note 手動公開。公開後、過去2記事からのシリーズ導線を #562、関連する前史「AI駆動開発はアジャイルにフィットするのか」への接続を #563 で整備。note公開済みだが、次回公式エクスポート取り込みで `published/nd6a5d83d1488.md` が生成されるまでは `articles_note/new/agent-harness-engineering-note.md` を編集用正本として残す。公開済み記事への相互リンク反映は note 管理画面でまとめて手動対応する。2026-10-21 に published 取り込み済みを確認し new/ 原稿を削除）

- 2026-08-27 zenn loop-maturity-rubric-audit https://zenn.dev/minewo/articles/loop-maturity-rubric-audit （queue #14、締切 8/31 から 4 日前倒し。ループ成熟度ルーブリックによる自己採点と改善の記録。公開3点セット: X導線追加 #539 → flip #540 main → sync #541 release/zenn でマージし deploy 発火。HTTP 200・og:title・Zenn API 出現を確認済み〔id 640688、published_at 14:45 JST〕。レビュー経緯は /review-improve-loop 2ループ〔Humanize PASS〕＋ Codex CLI の独立ファクトチェック10件＋セルフレビュー。指摘由来の追随PRが #532 #533 #534。公開時 check:publish-readiness は stale WARN〔recorded=598f2ddb / current=64441e91〕だったが、レビュー後の差分は #539 のX導線4行の追記のみと全件確認のうえ公開した）

- 2026-08-20 note shaping_the_build_note https://note.com/mine_unilabo/n/n5070e13232ce （queue 外の新規執筆、WXR インポート→手動公開。id n5070e13232ce、publishAt 18:37 JST。前記事 `ai_engineering_essence`〔n103182c44979〕の続編として Andrew Ng の Skills Map を起点に企画したが、複数視点レビューで主題を2回転換: ①#517 で Time to Learning を中心に再構成しタイトルを「AIがコードを書く時代、エンジニアは『何を作るか』をどう決めるのか」→「AI時代の開発で短くすべきは、Time to CodeではなくTime to Learning」へ変更②#518 で冒頭に自己紹介と問題提起を加筆〔6,154→7,156字〕。図版は #504 で3点追加後、#517 の再構成で本文参照が1点〔shaping-decision-loop.png〕に減り、#519 でヒーロー画像を新タイトル版へ差し替え。WXR は改稿のたびに再生成が必要で、実際に2回作り直した〔16:02版→18:37版〕。`--base-url` 付き生成→verify_wxr 合格→インポート→手動公開。HTTP 200・note API 出現・eyecatch 設定を確認済み）

- 2026-08-20 zenn ai-review-gate-not-called https://zenn.dev/minewo/articles/ai-review-gate-not-called （queue #10、締切 8/24 から4日前倒し。Humanize ゲートの運用実測記事。当初「review-only Humanizer の設計論」で企画したが、多段レビューで中心主張を2回差し替え: ①4視点構成レビュー〔読者/スクラム・EM/編集/敵対的〕が初期の単一原因論を棄却し n=3 → n=8 の運用実測へ ②ChatGPT/GPT-5.6 Sol が Critical 2件を検出〔Skill の `allowed-tools` を排他的権限制限と誤認・公式仕様照合で訂正／「成果物がない」から「未実行」を推論〕。Codex CLI は事実誤認4件を検出、Gemini CLI は IneligibleTierError で実行不能。セルフ Humanize は passed:false〔F02〕→太字76→45。flip #510 main / sync #511 release/zenn でマージ→deploy 発火、HTTP 200・og:title・API 出現確認済み〔published_at 01:39 JST、id 636381〕）

- 2026-08-02 zenn ai-merge-ready-state-machine https://zenn.dev/minewo/articles/ai-merge-ready-state-machine （queue 外の新規執筆。PlanGate Delivery層〔v8.18〕を題材に「AIにPRを収束させるがマージはさせない」設計。構成案(#493)→ChatGPT執筆→事実検証(コード断片・6ファイル参照が実装と一致)→#495改稿(GitHub権限説明)→一次検証(PRマージ=Contents write をGitHub公式で確認)→/review-improve-loop 2周(Humanize passed)。flip #497 main / sync #498 release/zenn でマージ→Zenn deploy 発火、HTTP 200/API 反映確認済み〔published_at 12:17 JST〕。前回課題だったZenn連携中断は本公開時点で復旧済み）
- 2026-08-02 note ai_engineering_essence https://note.com/mine_unilabo/n/n103182c44979 （新規 note 公開、WXR インポート→手動公開。図解2枚〔Loop/Graph PNG〕付き。`articles_note/new/ai_engineering_essence_note.md` は編集の正本として残置、次回エクスポート取り込みで `published/n103182c44979.md` が自動生成される）
- 2026-07-20 zenn ai-agent-self-improvement-loop-design https://zenn.dev/minewo/articles/ai-agent-self-improvement-loop-design （queue 外の新規執筆。AIエージェントの自己改善を記録・棚卸し・機械化・剪定の4機能として設計。全面改稿→3ペルソナ×最大3ループ→Humanize〔論証観点T11〜T15〕→Codex外部レビュー2回で磨き込み。Loop1 が Skills 切り詰め仕様の事実誤りを検出〔セルフ/Codex 見落とし〕→公式仕様と自環境観測を分離。flip PR #484 main / sync PR #486 release/zenn でマージ→Zenn deploy 発火。デプロイ時に Zenn 側で「リポジトリの参照でエラー」バナーが出たが 1ファイル更新は反映され HTTP 200 / API 出現確認済み〔published_at 09:34 JST〕）
- 2026-06-22 qiita open-design-design-quality https://qiita.com/s977043/items/af06444b664553ecdc8a （queue #6。Zenn「Open Designでデザイン品質を上げる：Penpot契約運用とDESIGN.mdの続編」cross-post、Full レビュー済 PR#286。id:af06444b664553ecdc8a、締切 6/23 から 1 日前倒しで公開。ハイジーン（HTMLコメント削除／private:false・ignorePublish:false／cross-post `:::note info` 有効化）→ `npm run check` 全パス → `publish:qiita` → HTTP 200 反映確認済み）
- 2026-06-15 qiita penpot-react-design-system-contract https://qiita.com/s977043/items/8c4802b14352d6412ea5 （queue #5。Zenn「PenpotとReactを同じ契約で運用するデザインシステムの作り方」cross-post、Full レビュー済 PR#286。id:8c4802b14352d6412ea5、締切 6/16 から 1 日前倒しで公開。ハイジーン（HTMLコメント削除／private:false・ignorePublish:false／updated_at）→ `npm run check` 全パス → `publish:qiita` → HTTP 200 反映確認済み）
- 2026-06-11 zenn ai-review-rate-limit-fallback https://zenn.dev/minewo/articles/ai-review-rate-limit-fallback （queue 外の新規執筆。AIレビューをレート制限で止めない可用性多重化〔L1/L2/L3〕。多段磨き込み（実体験反映→3ペルソナ反復→Gemini L3レビュー→文章推敲→CI文脈除去→de-AI推敲＋3ペルソナ再レビュー）を経て公開。途中 #404 並列セッション衝突を調停。PR #413 main / #414 release/zenn でマージ→Zenn deploy 発火、HTTP 200 反映確認済み）
- 2026-06-10 qiita design-md-guide-and-adoption-log https://qiita.com/s977043/items/1ce6753867f4b166d74b （queue #4。Zenn「DESIGN.md 導入ガイド」cross-post、Full レビュー済 PR#285。id:1ce6753867f4b166d74b、締切 6/9 から 1 日遅れで公開）
- 2026-06-05 zenn river-review-plugin-migration https://zenn.dev/minewo/articles/river-review-plugin-migration （River Review の Claude Code/Codex プラグイン対応記事。queue 外の新規執筆、GitHub README を情報源に構成。Round 1/2 レビュー収束〔PR #379-#382〕→ PR #383 main / PR #384 release/zenn でマージ→Zenn deploy 発火、公開反映確認済み）
- 2026-06-04 note hermes-introduction-note https://note.com/mine_unilabo/n/nc1ac531190c9 （新規 note 公開、WXR インポート→手動公開。`articles_note/new/hermes-introduction-note.md` は編集の正本として残置、次回エクスポート取り込みで `published/nc1ac531190c9.md` が自動生成される）
- 2026-06-04 zenn multi-agent-book-review-workflow https://zenn.dev/minewo/articles/multi-agent-book-review-workflow （queue #9。PR #372 main / PR #373 release/zenn でマージ→Zenn deploy 発火、多層AIレビュー収束済み）
- 2026-06-02 qiita sdd-tdd-nonblocking-agent https://qiita.com/s977043/items/05934596111b9065465d （Zenn「仕様を揃えて止めない…3原則」cross-post、PR #353 改善反映、id:05934596111b9065465d）

- 2026-06-01 zenn-book plangate-guide「AI にコードを書かせる前にやること — PlanGate 実践ガイド」 https://zenn.dev/minewo/books/plangate-guide （全9章/無料、PR #350 で release/zenn マージ→公開。5系統×複数ラウンド＋ultracode レビュー収束、cover 500×700。issue #325）
- 2026-05-18 qiita claude-code-scope-creep-countermeasure https://qiita.com/s977043/items/a25ec91ea411f39bf340
- 2026-05-21 zenn ai-agile-value-increases https://zenn.dev/minewo/articles/ai-agile-value-increases （PR #289 main / PR #290 release/zenn、予定6/6から前倒し公開）
- 2026-05-22 zenn river-reviewer-v033-improvement-loop https://zenn.dev/minewo/articles/river-reviewer-v033-improvement-loop — 当初 5/22 rate-limit hit でデプロイ拒否、2026-05-25 に release/zenn 空 commit（4ded8e6）で再デプロイ→公開反映確認済
- 2026-05-25 zenn open-design-design-quality https://zenn.dev/minewo/articles/open-design-design-quality （PR #305 main / PR #306 release/zenn、予定5/26から前倒し公開）
- 2026-05-19 qiita ai-coding-preflight-checklist https://qiita.com/s977043/items/b8dacca4ce2d9079454a （queue 上に残存していた古い #2 を実態に合わせて Done へ移動）
- 2026-05-27 qiita plangate-ai-coding-workflow https://qiita.com/s977043/items/6041bbc2659412341d54 （PR #314 経由で公開、予定6/2から前倒し）
- 2026-05-28 qiita multi-ai-discussion-roadmap-rewrite https://qiita.com/s977043/items/4e89a93c2ebfb928e2b1 （PR #319 経由で公開、予定6/30から前倒し、note原典 n5fe2e97b9600 cross-post）
