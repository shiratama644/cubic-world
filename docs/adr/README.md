# 設計判断（ADR）

ここには利用者のプロジェクトで新たに採用した判断を記録します。テンプレート本体の開発判断は引き継ぎません。

- 書式と承認手順は [architecture-decision-records](../../.agent/skills/architecture-decision-records/SKILL.md) を参照します。
- 1 判断 1 ファイルとし、`NNNN-<kebab-case-title>.md` で番号を付けます（最初は `0001`）。
- 既存の判断を変えるときは古い ADR を改変せず、新しい ADR に置き換え理由を記録します。
- 状態は `accepted`（有効）と `superseded by ADR-XXXX`（新しい判断に置き換え済み）の 2 つです。
  置き換えた ADR も**削除しません**（なぜその判断をやめたかの記録になるため）。

## 判断の一覧

| ID | 判断 | 状態 | 日付 |
| :--- | :--- | :--- | :--- |
| [ADR-0001](./0001-touch-controls-as-input-mapping.md) | 画面コントロールはキーボード・マウスへの変換層にする | accepted | 2026-11-28 |
| [ADR-0002](./0002-pointer-modes-and-click-rules.md) | ポインタは Cursor と Direct の 2 モードとし、タップ・長押し・ドラッグで判定する | superseded by [ADR-0004](./0004-mojolauncher-input-layer-as-reference.md) | 2026-11-28 |
| [ADR-0003](./0003-joystick-emits-direction-keys.md) | ジョイスティックは方向ごとのキーを出力する | accepted | 2026-11-28 |
| [ADR-0004](./0004-mojolauncher-input-layer-as-reference.md) | 入力層は MojoLauncher の挙動を正とし、ポインタの意味を grab 状態で切り替える | accepted | 2026-11-28 |
| [ADR-0005](./0005-settings-and-menu-before-game.md) | 設定ストアと Esc メニューをゲームより先に作り、ゲームは設定を読む | accepted | 2026-11-28 |
| [ADR-0006](./0006-minecraft-12111-screens-and-essential-menus.md) | 設定画面は Minecraft 1.21.11 と同じ構成にし、Essential のメニューを取り入れる | accepted（ADR-0005 の決定 5 を置き換え） | 2026-11-28 |
| [ADR-0007](./0007-mod-ready-core.md) | コアを Mod と同じ仕組みで組み、最初から Mod で差し替えられるようにする | accepted | 2026-11-30 |
| [ADR-0008](./0008-pack-format-compiles-to-screen-spec.md) | 画面の正本はパックの YAML とし、実行時の `ScreenSpec` へコンパイルする | accepted | 2026-11-30 |
| [ADR-0009](./0009-storage-keys-and-versioning.md) | 保存は `cubicworld:settings` と `cubicworld:layout` に分け、版はキー名ではなく中身で持つ | superseded by [ADR-0015](./0015-storage-in-indexeddb.md)（保存先のみ。キー名と版は有効） | 2026-11-30 |
| [ADR-0010](./0010-i18n-inline-labels-with-registry.md) | 文言はインライン既定と i18n レジストリの併用（ハイブリッド）にする | accepted | 2026-11-30 |
| [ADR-0011](./0011-mods-provide-own-ui.md) | Mod は独自の UI（画面まるごと）を登録・差し替えできるようにする | accepted | 2026-11-30 |
| [ADR-0012](./0012-two-tier-mod-trust.md) | Mod を 2 層（信頼済み Mod / サンドボックスパック）に分け、受領仕様は第 2 層の設計図にする | superseded by [ADR-0014](./0014-official-mod-catalog.md)（決定 1・6。決定 2〜5 は有効） | 2026-11-30 |
| [ADR-0013](./0013-mod-api-v1.md) | Mod API v1 を固める（Manifest・ID・ライフサイクル・権限・画面・保存） | accepted | 2026-11-30 |
| [ADR-0014](./0014-official-mod-catalog.md) | Mod の配布は公式カタログに限り、中身を見せてから入れる | accepted | 2026-11-30 |
| [ADR-0015](./0015-storage-in-indexeddb.md) | 保存は IndexedDB に一本化する（v1 はサーバーを持たない） | accepted | 2026-11-30 |
| [ADR-0016](./0016-self-hosted-deployment.md) | 配信は自前のミニ PC（Docker）で行い、カタログも同じオリジンに置く | accepted | 2026-11-30 |
| [ADR-0017](./0017-library-mods-and-dependency-resolution.md) | Mod v1.1: ライブラリ Mod（`provides`・公開 API・版の約束）と依存の文法（`breaks`・範囲）を入れる | accepted（[ADR-0013](./0013-mod-api-v1.md) を拡張。意図的な差異は維持） | 2026-12-06 |
