# ドキュメント索引

`cubic-world` の仕様・計画・進捗・判断・運用を記録する場所です。概要は [README.md](../README.md)、作業規約は [AGENTS.md](../AGENTS.md) を参照してください。

| 場所 | 内容 |
| :--- | :--- |
| [`task-list.md`](./task-list.md) | 進捗の唯一の正本。タスク・状態・証拠 |
| [`arch/`](./arch/README.md) | 何を作るか（[product.md](./arch/product.md)）、操作系（[input.md](./arch/input.md)）、どう作るか（[architecture.md](./arch/architecture.md)） |
| [`adr/`](./adr/README.md) | 設計判断を番号順に記録 |
| [`planning/`](./planning/README.md) | 計画書の作り方と [`_TEMPLATE.md`](./planning/_TEMPLATE.md)。初期設定の記録は [`planning/INIT_PLAN.md`](./planning/INIT_PLAN.md) |
| [`research/`](./research/README.md) | 調査結果と採否の記録 |
| [`audit/`](./audit/index.md) | 発見した問題・差分・品質の記録 |
| [`ops/`](./ops/index.md) | 品質ゲート・CI・Dependabot・Git フックの運用手順 |
| [`ops/CLOUDFLARE_PAGES.md`](./ops/CLOUDFLARE_PAGES.md) | Cloudflare Pages へのデプロイ手順（2 経路） |
| [`ops/GITHUB_SETTINGS.md`](./ops/GITHUB_SETTINGS.md) | GitHub 側の設定を画面から行う手順と、`main` の ruleset 雛形 [`main-ruleset.json`](./ops/main-ruleset.json) |

## 運用

1. 新しいタスクは [`task-list.md`](./task-list.md) に登録し、証拠（検証結果・コミット SHA・成果物）で完了を判定します。
2. 文書を追加・削除・移動したら、この索引を同じ変更で更新します。
3. 未確認の検証は PASS とせず、理由を task-list の証拠欄に残します。
4. 仕様と実物がずれたら、実物に合わせて [`arch/`](./arch/README.md) を直すか、直せない理由を ADR に残します。
