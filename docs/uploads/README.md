# docs/uploads — 受け取った原本

利用者・外部から受け取った文書の**原本**を置きます。**内容は改変しません**（判断と採否は `docs/research/` と `docs/adr/` に書きます）。

| ファイル | 受け取った日 | 出所 | 内容 | 評価 |
| :--- | :--- | :--- | :--- | :--- |
| [`threejs_modding_spec.md`](./threejs_modding_spec.md) | 2026-11-30 | 利用者が作成（文書ID `GAME-MOD-SPEC-001`、版 1.0.0-draft） | Three.js + TypeScript のブラウザゲーム向け Mod システム仕様（未信頼 Mod を QuickJS WASM + Worker で隔離する前提） | [`../research/modding-spec-review_RESEARCH.md`](../research/modding-spec-review_RESEARCH.md) で採否を判定（[ADR-0012](../adr/0012-two-tier-mod-trust.md)） |

## 扱いの約束

- 原本は**そのまま**残す。誤記を見つけても直さず、評価文書に「ここが誤り」と書く。
- 原本を正本にしない。採否を決めた内容だけを [`../arch/`](../arch/README.md) に移す。
- 原本の文書ID・版・日付を評価文書に写して、どの版を読んだかを残す。
