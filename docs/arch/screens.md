# 画面仕様（Minecraft 1.21.11 と Essential）

> 画面の**正本**は [`screens.yml`](./screens.yml)（索引）とその中身 [`content/`](./content/pack.json) です。このファイルは読み方と、決めた理由・未確認事項を書きます。
> 設定値の保存と型は同じ YAML の `storage` と `settings` にあり、[`settings.md`](./settings.md) が運用を説明します。
> 判断の理由は [ADR-0006](../adr/0006-minecraft-12111-screens-and-essential-menus.md)。
>
> **注意**: 参照した実行画面（2026-11-30 に利用者から提供）は **Minecraft 1.21.10** です。1.21.11 で変わった点（映像設定の 3 区切り・Preset・アクセシビリティへの移動・追加された 5 項目）は wiki の履歴で上書きし、それ以外の骨格は画面どおりに採っています（[`../research/minecraft-1.21.11-menus_RESEARCH.md`](../research/minecraft-1.21.11-menus_RESEARCH.md) §9）。

## 1. 何を作るか

タイトル画面・ポーズ画面（Esc）・設定画面を **Minecraft Java Edition 1.21.11 と同じ構成**にします。
そのうえで **Essential Mod のメニュー**（タイトル画面とポーズ画面に足される列、ソーシャル・ワードローブ・ピクチャ・ホスト）を取り入れます。

キャンバスの外の UI を先に作る理由は [ADR-0005](../adr/0005-settings-and-menu-before-game.md) のとおりです。
この仕様は、その「先に作る UI」の中身を確定させるものです。

## 2. ファイルの役割

| ファイル | 内容 |
| :--- | :--- |
| [`screens.yml`](./screens.yml) | 内蔵パックの索引（読み込み順と探し方） |
| [`content/`](./content/pack.json) | 画面・設定項目・既定値・状態の実体（設定 8・画面 9 ほか全 22 ファイル） |
| このファイル | 読み方、1.21.11 の要点、未確認事項、実装の順 |
| [`../research/minecraft-1.21.11-menus_RESEARCH.md`](../research/minecraft-1.21.11-menus_RESEARCH.md) | 出典（URL・版・確認日）と、1.21.11 で変わった点 |
| [`../research/essential-menus_RESEARCH.md`](../research/essential-menus_RESEARCH.md) | Essential の画面・キーバインドの出典 |

## 3. 読み方

- `settings` の各項目は `label`（英語名と日本語名）・`type`・`default`・`status`・`verify` を持ちます。`label` はインラインの既定で、
  共通文言はキーで参照します（解決の順序は [`i18n.md`](./i18n.md)）。
- 画面の `rows` は、その画面に並べる設定を**上から順に** `settings` の id で書いています。Minecraft の並び順をそのまま使います。
- **画面の配置はデータで書きます**。`columns`（1 か 2）・`fill`（行優先か列優先）・要素の `slot`（`top` / `main` / `footer` / `overlay-left` / `overlay-right`）・`span`（全幅は 2）です。
  `layout` は Minecraft との対応を書いた**仕様メモ**で、実行時には捨てます。ローダーがこの YAML を `ScreenSpec` へ**コンパイル**します
  （[ADR-0008](../adr/0008-pack-format-compiles-to-screen-spec.md)、写像表は [`mods.md`](./mods.md) §7）。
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

ポーズ画面 ─┬─ 見出し「Game Menu」
            ├─ ゲームに戻る（全幅）
            ├─ 進捗 / 統計、フィードバック / バグを報告、オプション / LAN に公開
            ├─ 保存してタイトルへ（全幅）
            ├─ 右側に Essential の列（Essential / ワールドを公開 / スクリーンショット / 設定）
            └─ 左側に回転するプレイヤーの 3D モデルとカスタマイズのボタン
```

## 6. 実装の順

0. **レジストリとローダー** — 5 つのレジストリと、内蔵パック＋Mod を読むローダー（T18）。画面はまだ作らない。
1. **設定ストア（型と既定値）** — `settings` の全項目を型にする。画面はまだ作らない。
2. **ポーズ画面と Options の骨格＋映像設定** — 区切り 3 つ。`実装` の項目だけ効かせる。
3. **操作・マウス設定・キーバインド** — キーは `KeyboardEvent.code` で保存する。
4. **タイトル画面・言語・アクセシビリティ** — ハイコントラスト、揺れ、スプラッシュ。
5. **Essential の列** — 押せるのは設定だけ。他は理由付きで無効。
6. **カスタマイズ（カーソルとコントロールマップ）** — 画面コントロールの統合（T13）と同時。

## 7. 未確認事項

2026-11-28 に `minecraft.wiki` のバージョン履歴（1.21.11 → 26.4）を読み、**2026-11-30 に利用者から 1.21.11 の実行画面（ポーズ画面と Options）の提供を受けて**、当初 7 件あった未確認を **3 件**まで減らしました。詳細は [`../research/minecraft-1.21.11-menus_RESEARCH.md`](../research/minecraft-1.21.11-menus_RESEARCH.md) §7・§8。

`screens.yml` の `verify` は、確定したものを `確認済み`、26.x の後発と分かったものを `後発`（＝画面から外す）に更新しています。

### 7.1 確定したこと

| 論点 | 結論 | 根拠 |
| :--- | :--- | :--- |
| ポーズ画面の Server Links | **1.21.11 に無い**（1.21 で追加 → 1.21.6 でダイアログに置換） | `Game_Menu` §History |
| ポーズ画面の Friends | **1.21.11 に無い**（26.2 で追加） | 同上 |
| ポーズ画面の World Options | **1.21.11 に無い**（26.1／26.3） | `Game_Menu`・`Options` |
| ポーズ画面の Open to LAN | **1.21.11 にある**（26.3 で World Options に置換） | 同上 |
| ポーズ画面の見出し・並び | **「Game Menu」＋ 2 列**（全幅 2 つ＋2 列 3 組、Give Feedback が左・Report Bugs が右） | 履歴＋**利用者の画面** |
| **難易度のボタンの場所** | **ポーズ画面ではなく、Options 画面の右上**（FOV の右。右端に鍵のアイコン） | **利用者の画面** |
| **FOV の位置** | **Options 画面の最上部（左）。映像設定には無い** | **利用者の画面** |
| **Options の並び** | 2 列 5 行（スキン／サウンド、映像／操作、言語／チャット、リソースパック／アクセシビリティ、テレメトリ／クレジット）＋ Done 全幅 | **利用者の画面** |
| **Online... の入口** | **タイトル画面の Options の右上**。ワールド内では同じ場所が Difficulty になる | **利用者の画面**（12 画面の突き合わせ） |
| **マウス設定の行** | Sensitivity / Touchscreen Mode / Scroll Sensitivity / Discrete Scrolling / Invert X / Invert Y / Allow Cursor Changes / Raw Input | **利用者の画面** |
| **アクセシビリティの行** | Narrator の右に Controls...、その下に Closed Captions / High Contrast 以下 23 行 | **利用者の画面** |
| **See-Through Leaves・Weather Effect Radius** | **1.21.11 の映像設定に実在する**。区切りは **Quality & Performance**（Cloud Distance の後） | **利用者の画面**／wiki の表 |
| **映像設定の 3 区切りの中身** | Display = 解像度・最大 fps・VSync・Reduce FPS when・GUI Scale・全画面・明るさ／Preferences = 自動保存・周辺減光・攻撃インジケーター・**Chunk Fade** | wiki の表 |
| タイトル画面のフレンドアイコン | **26.2 の後発**（`対象外`） | `Friends_List`・`Game_Menu` |
| 映像設定の Texture Filtering | **1.21.11-pre1 で追加＝ある** | `Options` §History |
| Cloud Distance・Anisotropic Filtering・Chunk Fade | **1.21.11 にある**（1.21.6／25w44a） | 同上 |
| Improved Transparency・Improve Fog・Graphics API | **26.x の後発** | 同上 |
| **Essential の列** | **右側に幅 104px の縦列**（タイトル・ポーズ共通）。並びは Host / Invite・Social・Wardrobe・Pictures・Settings（タイトルだけ Account） | ソース |
| **Essential の左側** | スキンを着たプレイヤーの **3D モデル（高さ 120px）** と、その **9px 下の Wardrobe ボタン** | ソース |
| Essential の対応版 | **1.5.2**（Fabric / Forge / NeoForge） | `essential.gg/downloads` |
| Essential のソース | **ライセンス上、参考にできない**（監査のみ可） | `essential.gg/wiki/essential-mod-source` |

### 7.2 残っている未確認

**項目レベルの未確認は 0 件**になりました。画面そのものには `verify: 未確認` が 1 件だけ残っています
（`title` — フレンドのアイコンが入った正確な版。`status: 対象外` なので 1.21.11 の画面には出しません）。
次の 2 つは「間接証拠で固めた」状態です。

| 状態 | 内容 | 補い方 |
| :--- | :--- | :--- |
| 間接証拠 | **1.21.11 の実画面そのものは未取得**。1.21.10 の画面＋wiki のバージョン履歴＋Essential のソースで固めている | 1.21.11 で起動できたら、映像設定とタイトル画面だけ撮って差し替える |
| 優先度低 | 並び順の細部 | 将来 Mod で並びを変えられるようにするため、厳密一致は追わない（ADR-0006 決定 8） |

既定値の細部（GUI Scale・描画距離の上限）は画面サイズで変わるため、未確認ではなく**環境依存**として扱い、実装時に画面から決めます。

### 7.3 見た目の一致をどう確かめるか

「並びが同じ」までは決まっていますが、**余白・行の高さ・色・枠・フォント**はまだ数値になっていません。
これを画像から数値にして、実装と自動で比べる計画を [`../planning/MENU_FIDELITY_PLAN.md`](../planning/MENU_FIDELITY_PLAN.md)
（T24〜T28）に書きました。要点だけ:

- 1.21.11 の画面画像を集め、**要素の矩形・色・文字を JSON（アノテーション）にする**。
- 実装は**テーマトークン**に集約し、既定テーマをアノテーションから作る（色や寸法を画面コードに直書きしない）。
  トークンの名前と既定値は [`theme.md`](./theme.md)・[`theme.default.json`](./theme.default.json) にあります（ボタン 200×20・枠 1px `#000000`・明るい縁 `#aaaaaa` などは 1.21.11 のスプライト実測値）。
- `bun run fidelity` が **L1 構造 / L2 配置（±2vp）/ L3 ピクセル（5% 以下・文字マスク）** で比べ、レポートを出す。
- **画像は Git に入れない**（`research-assets/` は管理外）。比べるのは数値と、手元にある画像。
- 実装するときは、測る要素に **`data-cw-id`**（と `data-cw-role`・`data-cw-text` など）を付ける。`bun run fidelity:actuals` がそれを読んで実測を書き出す（[`annotations/README.md`](./annotations/README.md) §4）。
- Mod がテーマやウィジェットを差し替えた画面は「対象外」として比較をスキップする（[ADR-0011](../adr/0011-mods-provide-own-ui.md)）。

## 8. Minecraft との違い（意図して変えるところ）

| 違い | 理由 |
| :--- | :--- |
| オンライン・Realms・テレメトリ・リソースパックを出さない | サーバーもアカウントも持たない（押せないボタンを並べない） |
| **`Mods...` を足す**（Minecraft には無い） | 入れた Mod の一覧・権限・ログ・並び替えと、**公式に配布されている Mod の一覧**（入れる前に中身と権限が見える）の入口（[mods.md](./mods.md) §18） |
| 「カスタマイズ」を Options に足す | カーソルを表示する・コントロールマップの置き場所が Minecraft に無い（[`input.md`](./input.md) §5） |
| Essential のホスト・ソーシャルは無効で置く | 画面は再現するが、つなぐ先が無い。理由を添えて `disabled` にする |
