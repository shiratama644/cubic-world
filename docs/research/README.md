# docs/research — 調査結果

競合・関連技術・手法などの調査結果を置く場所です。調査の結論を仕様へ採用する場合は、`../arch/` へ反映してから作業に入ります。

## 書き方

- ファイル名: `<TOPIC>_RESEARCH.md`（例: `pricing-models_RESEARCH.md`）
- 含めるもの: 調査の目的、調べ方（情報源と日付）、結論、採否の判断、未確認の点
- 情報源には URL と確認日を書く。推測と事実を分けて書く（`AGENTS.md §7.3`）。

## 構成

```
research/
├── README.md          ← 本ファイル（調査一覧）
└── <TOPIC>_RESEARCH.md   # 個別の調査
```

## 調査一覧

| 文書 | 内容 | 状態 |
| :--- | :--- | :--- |
| [`mojolauncher-input_RESEARCH.md`](./mojolauncher-input_RESEARCH.md) | MojoLauncher の入力変換層をソース全読で確定（ボタン・特殊キー・ジョイスティック・タッチのジェスチャ・保存形式）と、再現方針 | 採用（[ADR-0004](../adr/0004-mojolauncher-input-layer-as-reference.md)）。実装は T12 |
| [`minecraft-1.21.11-menus_RESEARCH.md`](./minecraft-1.21.11-menus_RESEARCH.md) | Minecraft Java Edition 1.21.11 のタイトル画面・ポーズ画面・設定画面の構成と既定値、1.21.11 で変わった点（映像設定の 3 区切り・Preset・削除された 4 項目） | 採用（[ADR-0006](../adr/0006-minecraft-12111-screens-and-essential-menus.md) → [`../arch/screens.yml`](../arch/screens.yml)） |
| [`essential-menus_RESEARCH.md`](./essential-menus_RESEARCH.md) | Essential Mod のタイトル画面・ポーズ画面の導線、ソーシャル・ワードローブ・ピクチャ・ホスト・設定の構成、既定のキーバインド 9 個 | 採用（[ADR-0006](../adr/0006-minecraft-12111-screens-and-essential-menus.md)） |
| [`minecraft-controls_RESEARCH.md`](./minecraft-controls_RESEARCH.md) | Minecraft Java Edition の既定操作の一覧と、画面コントロールでの表現（キー／特殊ボタン／ジェスチャ）。特殊ボタンを 5 種に絞る根拠 | 採用（[`../arch/input.md`](../arch/input.md) §4） |
| [`mod-spec-parity_RESEARCH.md`](./mod-spec-parity_RESEARCH.md) | こちらの Mod 仕様 v1 を本家 Fabric の `fabric.mod.json`（schemaVersion 1）と Fabric Loader の解決規則に突き合わせた差分表（14 件）。ライブラリ Mod の成立条件 | 採用（[ADR-0017](../adr/0017-library-mods-and-dependency-resolution.md) → [`../arch/mods.md`](../arch/mods.md) v1.1） |
| [`menu-1.21.11-sources_RESEARCH.md`](./menu-1.21.11-sources_RESEARCH.md) | 1.21.11 のメニューの一次資料（スプライトの実測値・`lang` の実文字列・**未取得のもの**） |
| [`modding-spec-review_RESEARCH.md`](./modding-spec-review_RESEARCH.md) | 受領仕様 [GAME-MOD-SPEC-001](../uploads/threejs_modding_spec.md)（Three.js・未信頼 Mod・QuickJS 隔離）の評価。採用（互換性・パッケージ安全・権限・状態・エラー語彙）と却下（宣言型 UI のみ・上書き禁止・全 Mod のサンドボックス） | 採用（[ADR-0012](../adr/0012-two-tier-mod-trust.md)）。第 2 層は T20 |
