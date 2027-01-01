# 独立実装QA — 2027-01-02 抜き取り評価の反映

## 範囲・判定

`work/` の指定7ファイルを前回 `blind-audit-20270101/work/` と比較。既存AGENTS.md、主張保護、Workflowの実際のプロンプト組み立て、テストを照合した。記事本体・実装・PRは変更していない（このQA記録のみ追加）。実験の事実確認結果は提供済み記録として参照し、公開元・実データは再取得していない。

**新規 must: 0 / high: 0。** 実装は採用可能。指摘と未検証事項を下記に残す。

- 保護領域の変更は引き続き high で分離。事実や経験の創作、著者承認の代替、review-only Skill の編集権限追加、公開状態変更、公開原稿の書き替えを許す変更はない。
- 中心主張の保護、集計条件が変わったときの限定、部分的成功と全体成功、検出と因果の区別、未検証と誤りの区別は読者の誤読防止に寄与しうる。新しい全件ゲートではない。本試行から全記事・人間の評価へは一般化しない。
- `protected-content.md` に詳細をまとめ、他は参照を追加した構成を評価。既存説明で十分な場合の現行維持、部分採用・不採用、保護領域と既存未検証事項／新たな退行の区別は過剰編集を抑える。新しい判断基準で主張を置き換える必要はない。

## 改善候補（ブロッカーなし）

1. Medium: `.claude/workflows/note-thesis-review-loop.js:303` の新規文言は Loop5 guidance のみ。既定値3（L51）、slice（L317）、共通プロンプト（L366–385）から、既定3周へのこの文言の直接注入は行われない。従来から Humanize 相当は Loop5 という設計なので、今回はその拡張だけなら整合する。標準note反復への到達も保証する意図なら共通レビュー文に参照を置き、5周条件を変えず実行プロンプトを確認する。共通方針への参照は既存のAGENTS・著者確認経由に残るため、完全未適用とは断定しない。
2. Medium: `scripts/check-article-humanizer.js:97–104,255–265` は契約の存在をファイル全文の文字一致で確認する。実ファイルをメモリ上で複製し `protected-content.md:31` のSeed未検証・一次資料・捏造と断定しない一文を除いて `validate()` したところエラー0（既存段落にも「未検証」がある）。新規テスト11件の合格は、文字列単体を削除した fixture を検出していることまで。実際のフェーズ到達・意味の保持は証明しない（明記済み）。Seed未検証のガードは一意な短い文言、または対象節内の複数要素で確認すると、実際の削除退行に対して強くなる。現時点の文面は適切で、意味のテスト・過剰な文言固定への拡大は不要。
3. Low: `.claude/workflows/article-review-improve-loop.js:244` はファイルのbasenameのみで Read 指示する。前後で共通の参照先は存在するが、単独のレビュアーへの指示であれば既存 Humanize のように正確な相対パスを使う方が安定。L245 の「根拠を示せなければpriorityはhigh以上にしない」と、protected-content.md:L29 の「意味の再解釈・未確認の再集計はhighとして分離」は risk（変更の危険度）と priority（公開指摘の重大度）の区別を維持すること。既存の自動修正禁止・未検証＝誤りではない方針に従えば重大な矛盾はない。

## 独立再実行

- `npm run test:article-humanizer`: PASS（旧13、新11 negative cases、language density）。
- `npm run check:article-humanizer-contract`: PASS。
- `node scripts/check-note-thesis-review-loop.js` と `--self-test`: PASS。
- `node scripts/check-note-thesis-snapshot.js --self-test`: PASS。
- `node scripts/check-note-finalize.js --self-test`: PASS。
- `node scripts/test-article-author-intent.js`: PASS（共有証拠、静的参照・停止条件、fixture、Claude adapter mock、独立通読 mock）。
- 上記は収録ファイルでの静的契約・fixture・mock。ホストによる実際のClaude/Codexの意味理解、LLMレビューの品質効果、記事公開可否、第三者・著者の意向は未検証。作業コピーはgit checkoutではないためgit実状態の検証は対象外。npmの既存http-proxy非推奨警告はテスト失敗ではない。

## 対応（実装担当追記）

- noteの点検を既定3周でも通る共通レビューpromptへ移動。既存のLoop5を必須化しない。誤配置を検出する1件追加（新12 negative）。
- Seed未検証の弱い単語マッチを一意な契約句へ変更。ZennのReadは正確な相対パスへ変更。Humanize riskと公開指摘priorityの違いを明記。
- 対応後の契約・self-test・既存noteテスト・著者意図テストの再実行は下記の実行結果で確認する。静的・mockの限界は維持。
