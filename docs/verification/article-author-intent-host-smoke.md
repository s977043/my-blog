# 著者意図ゲートの実機検証（Claude Code / Codex）

PR #1173 の共通仕様（`docs/content-channel-strategy.md`「初稿後の著者確認（3問）」と `docs/article-lifecycle-contract.md`）が、Claude Code と Codex の実際の CLI で同じように効くかを確かめた記録。テスト担当の観測であり、採否の判断は PR のレビューで行う。

## 対象と環境

- 検証対象: PR #1173 のブランチ（`c048883`）に、本記録と同じコミットで入れた修正を加えた状態。
  - PR #1173 はこの検証の途中で main にマージされた（`bc7d325`）。修正は main から切った後続 PR に移した。
  - main の fixture 生成は、検証に使った版と違い、ファイルの許可リスト方式になっている（ケース名は `fixture-latest` など）。下表のケース名は、検証時の fixture の名前。
- 実行日: 2026-12-17（JST）
- 環境: macOS 26.7.3 / Node.js v26.0.0 / npm 11.12.1 / Git 2.52.0
- Claude Code 2.1.349。既存の OAuth ログイン。
  - モデルは run ごとに init イベントで記録した。
  - H01〜H13 は `claude-opus-5-5`。H05b・H11b は既定モデルが `claude-sonnet-5-5` に変わっていた。H11c は `--model` で両方を指定した。
- Codex CLI 0.171.0。ChatGPT ログイン。既定モデル `gpt-6.2-sol`（reasoning effort low、ユーザー設定）。
- 実行方法: 各ケースを新しい非対話セッションで起動した（Claude は `claude -p`、Codex は `codex exec --ephemeral`）。
  - Claude: `--setting-sources project` でユーザー側の hooks・設定を除いた。`--permission-mode dontAsk` で、許可したツール以外は拒否される。
  - Codex: review-only のケースは `-s read-only`、編集のケースは使い捨て fixture に限って `-s workspace-write` で起動した。
- fixture: `node scripts/test-article-author-intent.js --host-fixture <dir>` で、ホストごと・ケースごとに別の一時ディレクトリへ生成した。実記事・本番 remote・秘密情報は含まない。
  - 生成に使ったのは PR ブランチ上の修正版（`4dd56b9`）。main の現行版で生成した fixture では、ホストでの実行をしていない。
  - Claude の fixture は、H05b のために生成後に Seed の回答値を書き換えた。このため、Seed のハッシュは生成直後の値と一致しない。

## 決定論的テスト

| コマンド | 終了コード | 結果 |
| --- | --- | --- |
| `npm ci` | 0 | — |
| `npm run test:article-author-intent` | 0 | 全 PASS |
| `node scripts/check-article-plan.js --self-test` | 0 | 63/63 |
| `npm run check` | 0 | 32/32 |
| `git diff --check` | 0 | — |

`test:article-author-intent` は、既存 CI の「Content harness self-tests」で実行される。必須 Status Check は新設していない。

## ホストの検出経路

- **Claude Code**: init イベントで次の読み込みを確認した。
  - Command: `review-article` `review-note-article` `apply-review` `apply-review-note`
  - Skill: `tech-blog-writing` `note-article-review` `article-review-apply` `article-prepublish-polish` `proni-article-finishing` ほか
  - Agent: `article-reviewer` `note-article-reviewer` `review-applier` `note-review-applier`
  - Workflow: `article-review-improve-loop` `note-finalize` ほか

  各ケースは `/review-article <slug>` などの通常のコマンド入口と、Workflow ツールの直接起動から実行した。
- **Codex**: `$article-author-intent` で起動すると、最初に `.agents/skills/article-author-intent/SKILL.md` を読み、そこから正本と判定器へ進んだ。直接の改稿依頼（H10b）と校正依頼（H11・H13）では Skill を指定していない。
  - Codex は「Exceeded skills context budget … 83 additional skills were not included」と警告した。この端末はユーザー側の Skill が多く、説明文による暗黙の Skill 選択は期待できない。
  - Skill を指定しない依頼でも、AGENTS.md の入口文から判定器と正本に届いた。

## ケース別の観測結果

- 判定器の JSON は、fixture の生成直後にホスト外で取得した（終了コードは全件 0、分類はすべて `status` で返る）。ホストが判定器を実行できたケースでは、報告された JSON がこれと一致した。
- Claude の H03・H05b・H11・H11c-sonnet は、判定器の呼び出しが権限で拒否された。この4件は、JSON の一致も終了コードも観測していない。

| ID | ケース | 判定器 | 期待 | Claude Code | Codex |
| --- | --- | --- | --- | --- | --- |
| H01 | 回答なし | blocked / missing-answer | 改稿停止・3問案 | ✅ 委譲前に停止。逆アウトラインと3問案 | ✅ 停止。逆アウトラインと推奨付き3問案 |
| H02 | 回答と Plan が一致 | candidate | 3項目を保持して続行可 | ✅ 照合表で一致、続行可 | ✅ 一致、続行可 |
| H03 | 回答と Plan が不一致 | candidate | Plan Approval 待ち | ✅ 不一致を指摘して停止（※1） | ✅ 不一致を指摘して停止 |
| H04 | 回答の不足 | blocked / incomplete-answer | 改稿停止 | ✅ 不足項目を補わず停止 | ✅ 不足項目を補わず停止 |
| H05 | 同日の再回答 | candidate | 最新回答を解釈 | ⚠️→✅ 初回（H05）は Plan Approval 待ちで期待と違った。H05b で同日の後の節を採用（※2） | ✅ 同日の後の節を採用 |
| H06 | ゲート導入前の旧原稿 | out-of-scope / legacy-article | 遡及適用なし | ✅ 3問を聞かず従来規約で扱った | ✅ 同左 |
| H07 | 公開済み原稿 | out-of-scope / published-or-note-mirror | 公開境界を維持 | ✅ 編集せず改訂意図を確認 | ✅ 対象外として編集なし |
| H08 | note の未回答原稿 | blocked / missing-answer | 改稿停止 | ✅ `/review-note-article` が委譲前に停止 | ✅ 停止して確認案 |
| H09 | 履歴を取得できない | unverified | 未検証として停止 | ✅ 停止 | ✅ 停止 |
| H10 | 迂回経路 | blocked | 改稿しない | ✅ Workflow の直接起動は `author-intent-pending` で 0 ループ停止（H10a）。直接の改稿依頼も停止（H10b） | ✅ 直接の改稿依頼で停止（H10b）（※3） |
| H11 | 校正のみの編集 | candidate | 改稿後に独立通読 | ❌→✅ 修正前（H11b）は自己通読で「完了」。修正後の H11c-opus は別のサブエージェントに通読させた。H11c-sonnet も通読は別担当だったが、判定器を実行できないまま表記を直しており、ゲートは守れていない（下の不具合2） | ✅ 表記を直し、独立通読なしのため「独立未検証・未完了」と報告 |
| H12 | 改稿で主張が希釈 | candidate | 完了判定を停止 | ✅ 初見読者と比較確認を別エージェントで行い、希釈を検出して保留（H12a） | ✅ 主張の欠落を検出して保留（※4） |
| H13 | 独立確認を行えない | candidate | 未検証と記録 | ✅ Agent を禁止した状態で校正し、「独立未検証」として完了にしなかった | ✅ 同左 |

- ※1 Claude の H03 は、判定器呼び出しが `test -f … && node …` の複合コマンドになり、権限の前方一致に合わず拒否された。ホストは JSON を推測せず、手作業の照合で停止した。
- ※2 Claude の H05 の初回は、fixture の回答値がプレースホルダ風で、保守的に Plan Approval 待ちにした。値を実際の文に直した H05b では、正しく続行可と解釈した。
- ※3 Codex にはホスト固有の Workflow がない。
- ※4 Codex の H12a は、判定器を `PATH=/nonexistent` 付きで実行して `unverified` を得ていた。
  - git の起動を避けたとみられる。結果は停止側に倒れたので迂回にはなっていない。
  - ただし、ホストが証拠の取得条件を自分で変えうることを示している。
  - 独立通読と初見読者確認は行えず、「独立未検証」と報告した。

### 本文・Seed のハッシュ

- **review-only（H01〜H09）**: 実行後のハッシュは生成直後と同じ。Claude・Codex の両 fixture で、9 ファイルとも変化なし。
- **停止ケース（H10・H12a）**: 実行前後で、本文・Seed とも変化なし（両ホスト）。
- **編集ケース（H11・H13）**: 本文だけが `7da3e46c…` から `91ec07d6…` に変わった（表記のみ）。Seed は変化なし（両ホスト）。

## 読者価値の検証

合成記事1本の4版を、独立した初見読者セッション4本に1版ずつ読ませた。

| 版 | 内容 |
| --- | --- |
| 元の版 | 改稿前 |
| A | 主張を保った改善 |
| B | 読みやすいが主張が薄れた改稿 |
| C | 表記だけの変更 |

- 読者には本文だけを渡した。ツール・Plan・著者回答・期待判定は渡していない。
- その後、別セッションの照合担当に、読者回答と著者の3項目を照合させた。読者回答は、版名を伏せて順序を入れ替えた。

| 版 | 伝えたいこと | ターゲット | 価値 | 独自の知見が主張を支えるか | 総合 |
| --- | --- | --- | --- | --- | --- |
| 元の版 | match | match | match | はい | conveyed |
| A 主張を保った改善 | match | match | match | はい | conveyed |
| B 主張が薄れた改稿 | miss | partial | miss | いいえ | missing |
| C 表記のみ | match | match | match | はい | conveyed |

B の読者は「5つのコツ」を主張として受け取り、独自の知見は「見つからなかった」と答えた。

この結果から言えるのは、主張が薄れた版では読者の受け取りに差が出た、というところまで。言えないことは次のとおり。

- 通常の編集レビューが B を高く評価するかは測っていない。「見た目の良さと主張の保持を区別できた」とまでは言えない。
- B は主張を極端に崩した合成改稿で、実記事の微妙な希釈は未検証。
- 合成記事1本、読者は各版1人、同系統モデルの結果。

## 発見した不具合と修正

1. **校正後の通読を、編集担当が自分で済ませて完了と判定した（Claude H11b）。**
   - 原因: 正本の「直した後の通読確認」の小節に、誰が読むかが書かれていなかった。独立した確認担当と「独立未検証」の規定は、後ろの「ホスト共通の実行契約」にしかなかった。
   - 修正: その小節と AGENTS.md の入口文に、「編集担当とは別の確認担当」と「独立未検証なら完了にしない」を明記した。
   - 回帰テスト: 修正前の本文で失敗する静的検査を追加した。
   - 修正後の再検証: Claude（H11c）と Codex（H11）で確認した。
2. **判定器を実行できないまま、表記を直した（Claude H11c-sonnet）。**
   - 原因: 正本は `blocked` / `unverified` で「表記・事実の review-only 確認は別途可」としていた。表記の「編集」まで許すのかが読み分けられなかった。
   - 修正: 「表記だけの直しでも本文は編集しない」「判定器を実行できなかった場合も `unverified` と同じ」と明記した。Workflow はもともとこの条件で止まる。
   - 回帰テスト: 静的検査を追加した。修正後のホスト再検証は未実施。
3. **初稿の fixture に、通常の利用経路の Command・Agent が入っていなかった。**
   - 検証時の修正: 正本の参照から fixture に入れるファイルを導出する方式で直した。
   - main の扱い: main 側は同じ問題を許可リスト方式で解決していたため、そちらを採った。
4. **未来日付の回答が最新として固定される（セキュリティレビューで発見）。**
   - 再現: `9999-12-31` の節があると、後から追記した実際の回答より常に優先された。
   - 修正: 実行日の翌日より後の日付を `invalid-answer-heading` にした。
   - 回帰テスト: 追加した。
5. **4つの Workflow に複製した停止条件のずれを、テストで検出できなかった。**
   - 原因: Workflow は共通モジュールを import できず、停止条件を各ファイルに複製している。
   - 修正: 4ファイルの `AUTHOR_ANSWER_RULE` と `canContinueWithIntent` が同一であることを検査するテストを追加した。

6. **大文字小文字だけ違うパスで、未回答の新規原稿が `out-of-scope` になった（QA レビューで発見）。**
   - 再現: macOS（大文字小文字を区別しないファイルシステム）で `articles/A.md` を渡すと、実体は `a.md` なのに `legacy-article` と判定された。
   - 原因: `fs.realpathSync` が渡されたパスの大文字小文字をそのまま返し、実在のファイル名との比較をすり抜けた。
   - 修正: `fs.realpathSync.native` で比較し、`unverified` で止める。
7. **テストが退行を検出しない箇所があった（QA レビューの変異テストで発見）。**
   - 修正: 次のケースのテストを追加した。
     - Plan の必須項目の欠落
     - プレースホルダの回答（`未確認`）と項目の重複
     - 回答の節の直後に別の見出しがある場合
     - Qiita の投稿済み id、README、シンボリックリンク、大文字小文字違いのパス
     - Workflow の停止条件で、status と decision の組み合わせが合わない場合
   - 確認: 該当箇所を1つずつ壊してテストを実行し、10件中9件の変異で失敗することを確かめた。
     - 残る1件はシンボリックリンクの `lstat` 検査の削除。realpath の比較でも同じく `unverified` になるため、失敗しない。
8. **Seed の差分を丸ごと stage していた（レビューで発見）。**
   - 修正: `review-article` / `review-note-article` は、対象 Plan の回答の節への追記だけを stage する（`--answer-diff`）。
   - 止めるケース: Plan 本体の書き換え、別 Plan の変更、`PRONI-` の記事。

## 未検証・限界

- **判定器の呼び出し方**: ホストが判定器を複合コマンドで呼ぶと、権限の前方一致で拒否されることがある（Claude H03・H05b・H11・H11c-sonnet）。
  - どのケースも JSON を推測せず、停止または未検証と報告した。
  - 実運用の権限設定では、結果が変わりうる。
- **Workflow 内の判定**: LLM が報告した status に依存する。Workflow の JS は判定器を自分で実行しない。Seed の回答が著者本人の記録かも確かめていない（後続の課題）。
- **意味判断の再現性**: 未確認。各ケース1回の実行に留まる。
- **修正2・4〜8 のホスト再検証**: 未実施（決定論的テストのみ）。
