# docs/planning — プロジェクトの計画書

`cubic-world` で決めた作業の目的・範囲・完了条件を記録します。進捗の正本は [`../task-list.md`](../task-list.md) で、計画書はその補助です。

1. [`../task-list.md`](../task-list.md) に新しいタスク ID と完了条件を登録します。
2. [`_TEMPLATE.md`](./_TEMPLATE.md) をコピーし、対象タスクの計画書を作ります。ファイル名は `{TOPIC}_PLAN.md`。まだ計画の承認を得ていない場合、[`project-init`](../../.agent/skills/project-init/SKILL.md) の手順に従います。
3. 検証結果と残事項を `task-list.md` に記録します。

## 計画書一覧

| 文書 | 用途 |
|---|---|
| [`_TEMPLATE.md`](./_TEMPLATE.md) | 新しい計画書の書式 |
| [`INIT_PLAN.md`](./INIT_PLAN.md) | 初期設定の承認済み計画（2026-11-28） |
| [`INIT_STATE.md`](./INIT_STATE.md) | 初期設定の作業記憶（スロット・予算・承認記録） |
| [`MOD_PARITY_PLAN.md`](./MOD_PARITY_PLAN.md) | Mod 仕様を本家 Fabric と突き合わせ、ライブラリ Mod を作れるようにするディープリサーチ（T29〜T31） |
| [`MENU_FIDELITY_PLAN.md`](./MENU_FIDELITY_PLAN.md) | 1.21.11 のメニューを完全に似せるためのディープリサーチと一致度検証の計画（T24〜T28） |

新しい計画は `_TEMPLATE.md` をコピーして作り、[`../task-list.md`](../task-list.md) にタスク ID を登録してから書き始めます。個別機能の計画書は [`MENU_FIDELITY_PLAN.md`](./MENU_FIDELITY_PLAN.md)（メニューの完全再現と一致度検証）が最初です。

