---
seed_id: seed-20261206-ai-expanded-2026-reflection
title: "AIに任せるほど、「確かめ方」を作り直した2026年"
date: 2026-12-06
status: seed
topics:
  - ai-driven-development
  - decision-making
  - experience
  - verification
  - knowledge-sharing
source: experience
source_url: https://note.com/mine_unilabo/n/n5fe2e97b9600
source_ref: https://github.com/s977043/my-blog/issues/1085
evidence_status: observed
promoted_to:
  - articles_note/new/ai-expanded-2026-reflection.md
article_type_candidates:
  - experience
  - insight
---

# AIに任せるほど、「確かめ方」を作り直した2026年

## 観測事実

著者本人への8問のインタビュー（2026-12-06まで）と個人活動の公開記録。

- [Q1・Q2](https://github.com/s977043/my-blog/issues/1085#issuecomment-7444527034): 実現方法や検証方法を考える段階で止まっていた構想を、実現可能性の確認、実装、検証へ進めやすくなったという本人の実感。他者の主体性を尊重して一歩引くこともあった従来と比べ、自身の意図を「よりわがままに」主張できる。AIのより良い提案は採用する。能力・リソース制約の変化とトークン管理。
- [Q3・Q4](https://github.com/s977043/my-blog/issues/1085#issuecomment-7444592788): 年初はモデルへの期待が高く、実行していない作業の完了報告、確認して初めて分かる作業漏れを経験。EMとして仕事を任せて相手の特性を知り、任せ方を学んできたことと同様に、AIへ委譲しながら手順、スキル、ワークフローを改善してきた。モデル更新による解決もあったという実感。テストで成果を確かめる考え。
- [Q5・Q6](https://github.com/s977043/my-blog/issues/1085#issuecomment-7444693084): 知識・経験を横断的に利用し、OSSを通じて他者へ還元して自身も学ぶ。PlanGateは設計思考・複数の考えを統合する進め方、River Reviewは設計・コード・品質管理のレビュー観点を整理するために開発。実現したいことを前へ進めるための仕組みを重視。
- [Q6補足・Q7・Q8](https://github.com/s977043/my-blog/issues/1085#issuecomment-7444783025): PdM・PMの経験から何を実現したいのか、そのために何を作るのかを明確にする。必要なら堅牢に、検証が目的なら素早く試す。Geminiにはインターネット上の情報収集を依頼することが多いという本人の経験。別のエージェント・モデルによるレビューから気付きを得る。2027年は開発以外のプロダクト活動にも委譲を広げ、検証と知識共有の方法を考えたい。

## 自分の解釈

AIで実現可能性が広がっても、目的を決める主体性の重要性が下がるわけではない。委譲は実行の手段であり、適切な任せ方を学ぶ実践でもある。仕組みや検証は目的に従属し、仕組みそのものも検証対象になる。これは編集上の構成仮説で、定量的な因果効果の証明ではない。

## 違和感 / Reader Problem

AIに任せられる場面が増えた読者が、何を任せ、何を自分で決め、どう確かめればよいか判断できない。実体験から目的と確認方法を選ぶ視点を届ける。

## 今の仮説

PdM・PM・EMの経験にAIが加わることで、個人でも構想を試し、判断を問い直し、経験を次へ残せる機会が広がる。改善の実効性は別途確かめる必要がある。

## 既存知識との接続

- [5月のnote記事](https://note.com/mine_unilabo/n/n5fe2e97b9600)と[Zenn技術版](https://zenn.dev/minewo/articles/multi-ai-discussion-roadmap-rewrite)は同一事例。
- [5/14 Gemini外部知見照合](https://github.com/s977043/PlanGate/blob/e8d977fd5a496134af6a79d20ec76544f791c8fd/docs/working/discussions/2026-05-14-self-evolution-gemini.md)、[5/14反証](https://github.com/s977043/PlanGate/blob/e8d977fd5a496134af6a79d20ec76544f791c8fd/docs/working/discussions/2026-05-14-devils-advocate-codex.md)、[5/17 Gemini検証](https://github.com/s977043/PlanGate/blob/e8d977fd5a496134af6a79d20ec76544f791c8fd/docs/working/TASK-0070/direction-codex-gemini.md)。
- [AIが安全に間違えられる仕組み](https://note.com/mine_unilabo/n/nb5d70c30380b)、[3重レビューで残った見落とし](https://note.com/mine_unilabo/n/nf4a30bdbb91d)、[DAT観測記録の欠損](https://github.com/s977043/my-blog/blob/42664293a9586618eb988a5a8d18e822bf3df554/articles/dat-observation-gaps.md)。
- [12月のGemini再分析との照合](https://github.com/s977043/my-blog/issues/1085#issuecomment-7437262323): 初回のURL取得不可、資料添付後も本文読み取り不可、公開情報を調査した旨の回答、未取得だった5/17ログとの照合で評価を修正。個人開発の振り返りを題材とし、記事制作基盤の紹介にしない。

## 記事化の角度

- Experience: 実現可能性を確かめ、実際に任せて任せ方を学んできた体験。
- Insight: 自分の主体性、目的、検証、学習をつなげる判断基準。

## 次に試すこと

- [ ] 既存noteレビュー・主題保持型3ループ・公開前品質チェック。
- [ ] 本文の本人語りと一次情報を照合。
- [ ] note-finalize、著者承認、公開、応募を別工程で実施。

## 追記ログ

### 2026-12-06

- 8問の本人回答をIssue #1085に記録した。
- Article Plan v0.3の方向性に著者が「良いね！進めて」と回答。中心主張と対象範囲を固定し、原稿作成へ進む。公開・マージ承認ではない。
- Androidの具体事例、DAT個別の動機、クラゲ水槽の新規記事への転用、会社・非公開リポジトリの情報は範囲に含めず、推測で補わない。

## Approved Article Plan: note/ai-expanded-2026-reflection

- approved_at: 2026-12-06
- channel: note
- slug: ai-expanded-2026-reflection
- article_type: experience
- reader_problem: AIに任せられる範囲が広がったとき、何を自分で決めてどう確かめ、経験を次の挑戦につなげればよいか迷う読者に、自分の判断基準を持つための体験を伝える。
- central_claim: AIによって考えたことを実現・検証できる機会が広がったからこそ、何を実現するかという自分の主体性と、何を任せ、どう確かめ、何を学びとして残すかという判断がより重要になったと感じている。
- out_of_scope: OSS機能の網羅、モデル性能順位、定量的な生産性・品質改善の未検証主張、外部利用者への効果、会社の事例や非公開情報、公開可否未確認のAndroid・クラゲ水槽の具体事例、my-blogの仕組み・運用、著者未提示の感情・事実。記事公開日を事故発生日と同一視しない。
- claim_boundary: required
- reader_promise: 次にAIへ依頼するとき、何を実現したいか、どの状態なら確かめられたといえるかを先に決める。

### Evidence Boundary

- Observed: 著者本人のインタビューQ1〜Q8（上記Issue #1085の各コメント）。実現可能性・速度・主体性・委譲・学習・OSSの目的についての本人の実感と考え。定量比較や外部への効果は未測定。
- Verified: [5月の公開Zenn原稿](https://github.com/s977043/my-blog/blob/42664293a9586618eb988a5a8d18e822bf3df554/articles/multi-ai-discussion-roadmap-rewrite.md)のRound 3〜5と[5/17の方針決定記録](https://github.com/s977043/PlanGate/blob/e8d977fd5a496134af6a79d20ec76544f791c8fd/docs/working/TASK-0070/direction-codex-gemini.md)を照合。最初の議論では提案を撤回・縮小した。公開Zenn原稿は1件を延期と表現しているが、[議論原記録](https://github.com/s977043/PlanGate/blob/e8d977fd5a496134af6a79d20ec76544f791c8fd/docs/working/discussions/2026-05-14-devils-advocate-codex.md)と[ロードマップ](https://github.com/s977043/PlanGate/blob/e8d977fd5a496134af6a79d20ec76544f791c8fd/docs/ai/harness-improvement-roadmap.md)は弱体化・代替と記録している。別の5/17議論ではGeminiの修正提案を方針に採用した記録がある。実装効果ではない。
- Verified: [Harness記事の公開済みミラー](https://github.com/s977043/my-blog/blob/42664293a9586618eb988a5a8d18e822bf3df554/articles_note/published/nb5d70c30380b.md)、[RR記事の公開済みミラー](https://github.com/s977043/my-blog/blob/42664293a9586618eb988a5a8d18e822bf3df554/articles_note/published/nf4a30bdbb91d.md)、[DAT記事原稿](https://github.com/s977043/my-blog/blob/42664293a9586618eb988a5a8d18e822bf3df554/articles/dat-observation-gaps.md)。公開記事に記録された事象と当時の限界を使用。最新の改善効果の証明とはしない。
- Observed: 12月の振り返りにGeminiを利用し、取得制約を明記した回答、再分析、別の記録との照合を行った。資料を渡すことと読めたことが異なる実例。Geminiの全ソース取得・独立検証の成功は主張しない。
- Hypothesis: OSSを介した経験共有が他者の成果や著者の学習を広げること、さらに広いプロダクト活動への委譲。本人の期待・展望として扱う。

### Outline

1. 導入：考えていたことを試せるようになった。
2. AIと働くようになって、私は少しわがままになった。
3. 何を実現するのか。PdM・PMの経験から目的と必要な品質を選ぶ。
4. 任せてみなければ、任せ方は分からない。過信と委譲・介入・テストを学ぶEM経験。
5. GeminiとCodexに前提を問い直してもらう。5/14〜15と5/17の対比。
6. 確かめるために作った仕組みも間違える。RRの共通入力、DATの検査合格と欠損。
7. 自分の経験を、自分だけのものにしない。目的に従属するOSS、12月の振り返りを短く接続。
8. 結び：2027年の委譲・検証・知識共有。次の依頼で目的と確かめ方を先に言葉にする。

### 構成レビュー（初稿前・同一エージェントの観点切替）

- 経験・独自性: 年末の本人インタビューが核。既存記事は判断の裏付けであり再掲載ではない。
- 結果・限界: 観測した結果と今後の効果を分ける。5月のnote/Zennを別事例として数えない。
- 読後価値: OSS名を知らなくても、目的と確かめ方を決める実践につなげる。
- 編集: 失敗の列挙、モデル比較、機能紹介へ拡散させない。主張を変えず、見出しを必要に応じ統合する。
- 未実施: 独立エージェントの構成レビュー、実機の読者体験確認。公開判断は後続。
