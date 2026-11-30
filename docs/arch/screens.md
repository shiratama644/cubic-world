# 画面仕様（Minecraft 1.21.11 と Essential）

> 画面の**正本**は [`screens.yml`](./screens.yml) です。このファイルは読み方と、決めた理由・未確認事項を書きます。
> 設定値の保存と型は同じ YAML の `storage` と `settings` にあり、[`settings.md`](./settings.md) が運用を説明します。
> 判断の理由は [ADR-0006](../adr/0006-minecraft-12111-screens-and-essential-menus.md)。

## 1. 何を作るか

タイトル画面・ポーズ画面（Esc）・設定画面を **Minecraft Java Edition 1.21.11 と同じ構成**にします。
そのうえで **Essential Mod のメニュー**（タイトル画面とポーズ画面に足される列、ソーシャル・ワードローブ・ピクチャ・ホスト）を取り入れます。

キャンバスの外の UI を先に作る理由は [ADR-0005](../adr/0005-settings-and-menu-before-game.md) のとおりです。
この仕様は、その「先に作る UI」の中身を確定させるものです。

## 2. ファイルの役割

| ファイル | 内容 |
| :--- | :--- |
| [`screens.yml`](./screens.yml) | 画面・設定項目・既定値・状態の一覧（機械で読める形） |
| このファイル | 読み方、1.21.11 の要点、未確認事項、実装の順 |
| [`../research/minecraft-1.21.11-menus_RESEARCH.md`](../research/minecraft-1.21.11-menus_RESEARCH.md) | 出典（URL・版・確認日）と、1.21.11 で変わった点 |
| [`../research/essential-menus_RESEARCH.md`](../research/essential-menus_RESEARCH.md) | Essential の画面・キーバインドの出典 |

## 3. 読み方

- `settings` の各項目は `label`（英語名と日本語名）・`type`・`default`・`status`・`verify` を持ちます。
- 画面の `rows` は、その画面に並べる設定を**上から順に** `settings` の id で書いています。Minecraft の並び順をそのまま使います。
- `status` は 3 つです。
  - `実装` — このゲームで作り、値が実際にゲームへ効く
  - `保留` — 画面には出すが、**無効（disabled）にして理由を表示**する
  - `対象外` — 出さない（理由を書く。Minecraft 固有の機能）
- `verify` は出典の確かさです。`確認済み` / `未確認` / `後発`（1.21.11 より後に追加された項目）。
- **`保留` と `未確認` を勝手に埋めない**こと。実機で確かめたら `verify` を `確認済み` に変え、証拠を task-list に書きます。

## 4. 1.21.11 で変わった点（この仕様に効くもの）

Minecraft 1.21.11（2025-12-09 リリース）で、設定画面は次のように変わりました。

1. **映像設定が 3 つの区切りになった** — Display / Quality & Performance / Preferences（当初 Interface、25w44a で改名）。
2. **Graphics の 3 択が Preset スライダーになった** — Fast / Fancy / Fabulous! / Custom。Quality & Performance の多くの項目をまとめて動かし、1 つでも手で変えると Custom になる。既定は Fancy。
3. **映像設定から 4 項目が外れた** — View Bobbing・Glint Speed・Glint Strength・FOV Effects。アクセシビリティ設定へ一本化。
4. **スライダーの操作が変わった** — 離すと最寄りの値に吸着。キーボードの左右は次の値へ動く。`Ctrl` + ホイールで GUI Scale。
5. **Music Toast が 3 状態になった** — Never / Pause Menu / Pause Menu and Toast（旧 Show Music Toast）。
6. **検索欄の追加** — 言語の一覧（25w44a）と単一バイオームの設定。警告画面のフェードイン時間は映像設定から変える。

このうち 1〜4 は**この仕様にそのまま反映**しています（`screens.yml` の `options_video` と `notes`）。

## 5. 画面の全体像

```
タイトル画面 ─┬─ シングルプレイ（ワールド選択）
              ├─ オプション ─┬─ 映像設定（表示 / 画質と性能 / 表示の好み）
              │              ├─ 操作 ─┬─ マウス設定
              │              │        └─ キーバインド
              │              ├─ 言語 / チャット / アクセシビリティ
              │              └─ カスタマイズ（このゲームの追加）
              ├─ Essential の列（ホスト / ソーシャル / ワードローブ / ピクチャ）
              └─ 終了

ポーズ画面 ─┬─ ゲームに戻る / 統計 / オプション / 保存してタイトルへ
            └─ Essential の列（Essential / ワールドを公開 / スクリーンショット / 設定）
```

## 6. 実装の順

1. **設定ストア（型と既定値）** — `settings` の全項目を型にする。画面はまだ作らない。
2. **ポーズ画面と Options の骨格＋映像設定** — 区切り 3 つ。`実装` の項目だけ効かせる。
3. **操作・マウス設定・キーバインド** — キーは `KeyboardEvent.code` で保存する。
4. **タイトル画面・言語・アクセシビリティ** — ハイコントラスト、揺れ、スプラッシュ。
5. **Essential の列** — 押せるのは設定だけ。他は理由付きで無効。
6. **カスタマイズ（カーソルとコントロールマップ）** — 画面コントロールの統合（T13）と同時。

## 7. 未確認事項

2026-11-28 に `minecraft.wiki` のバージョン履歴（1.21.11 → 26.4）を 1 項目ずつ読み直し、下の表の**7 件のうち 5 件を確定**させました（詳細は [`../research/minecraft-1.21.11-menus_RESEARCH.md`](../research/minecraft-1.21.11-menus_RESEARCH.md) §7）。`screens.yml` の `verify` は、確定したものを `確認済み`、26.x の後発と分かったものを `後発`（＝画面から外す）に更新しています。

### 7.1 確定したこと

| 論点 | 結論 | 根拠 |
| :--- | :--- | :--- |
| ポーズ画面の Server Links | **1.21.11 に無い**（1.21 で追加 → 1.21.6 でダイアログに置換） | `Game_Menu` §History |
| ポーズ画面の Friends | **1.21.11 に無い**（26.2 で追加） | 同上 |
| ポーズ画面の World Options／Online | **1.21.11 に無い**（26.1／26.3） | `Game_Menu`・`Options` |
| ポーズ画面の Open to LAN・難易度 | **1.21.11 にある**（26.1・26.3 で World Options に置換） | 同上 |
| ポーズ画面の見出し | **「Game Menu」がある**（16w39a） | 同上 |
| ポーズ画面の並び | **2 列**（全幅 2 つ＋2 列 3 組） | 画面写真 |
| タイトル画面のフレンドアイコン | **26.2 の後発**（`対象外`） | `Friends_List`・`Game_Menu` |
| 映像設定の Texture Filtering | **1.21.11-pre1 で追加＝ある** | `Options` §History |
| Cloud Distance・Anisotropic Filtering・Chunk Fade | **1.21.11 にある**（1.21.6／25w44a） | 同上 |
| Improved Transparency・Improve Fog・Graphics API | **26.x の後発** | 同上 |
| Essential の対応版 | **1.5.2**（Fabric / Forge / NeoForge） | `essential.gg/downloads` |
| Essential のソース | **ライセンス上、参考にできない**（監査のみ可） | `essential.gg/wiki/essential-mod-source` |

### 7.2 残っている未確認

| 未確認 | いま分かっていること | 確かめ方 |
| :--- | :--- | :--- |
| FOV の位置 | 現行版と 2024-02 版の**両方**が「Options 直下」と書いている。映像設定側の写真が無い | 1.21.11 の実機で Options を開く |
| See-Through Leaves・Weather Effect Radius | 25w41a の「独立させた」記述から存在は読めるが、項目名との対応が取れていない | 同上（映像設定の並びを見る） |
| ポーズ画面の難易度ボタンの位置 | 存在は確定。並びの中の位置だけ不明 | 同上 |
| Essential の列の位置 | 左か右か。公開画像では判断できなかった | 1.21.11 + Essential 1.5.2 で起動 |
| 既定値の細部 | GUI Scale・描画距離の上限は環境依存 | 同上 |

推測で埋めない方針（ADR-0006 ⑥）は変えていません。**分かったものは `確認済み`、26.x の後発は `後発`、分からないものは `未確認` のまま**にしています。

## 8. Minecraft との違い（意図して変えるところ）

| 違い | 理由 |
| :--- | :--- |
| オンライン・Realms・テレメトリ・リソースパックを出さない | サーバーもアカウントも持たない（押せないボタンを並べない） |
| 「カスタマイズ」を Options に足す | カーソルを表示する・コントロールマップの置き場所が Minecraft に無い（[`input.md`](./input.md) §5） |
| Essential のホスト・ソーシャルは無効で置く | 画面は再現するが、つなぐ先が無い。理由を添えて `disabled` にする |
