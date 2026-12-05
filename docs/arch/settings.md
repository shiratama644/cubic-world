# 設定（設定ストア）

> ゲーム全体の設定の**運用の正本**です。項目・型・既定値の一覧は [`content/settings/`](./content/pack.json) に分割してあります（索引は [`screens.yml`](./screens.yml)）
> （画面と項目を 1 か所で管理するため）。このファイルは保存・型の作り方・テスト・未確定を書きます。
> なぜこの順序で作るのかは [ADR-0005](../adr/0005-settings-and-menu-before-game.md)、
> 画面の構成は [ADR-0006](../adr/0006-minecraft-12111-screens-and-essential-menus.md) と [`screens.md`](./screens.md)。
> 進捗は [`../task-list.md`](../task-list.md)（T1〜T3・T15）に置きます。

## 1. 位置づけ

設定は**1 つのストア**に集約します。書くのは Esc メニューだけ、読むのはゲームループと変換層です。

```
Esc メニュー ──書く──▶ 設定ストア ──読む──▶ ゲーム（カメラ・プレイヤー・霧・HUD）
                              └────読む──▶ 変換層（カーソル・キーバインド）※T13
```

- 設定値をコードに直書きしない（[ADR-0005](../adr/0005-settings-and-menu-before-game.md) 決定 2）。
- エンジンの値へ変換するのは**1 か所だけ**（例: 視野の度数 → `camera.fov` のラジアン）。
- 画面コントロール（[`../../sandbox/controlmap.html`](../../sandbox/controlmap.html)）のマップは、このストアとは別の持ち物です（T13 で接続）。
- 項目は Minecraft 1.21.11 の名前・並び・既定値に合わせます（[`screens.md`](./screens.md)）。

## 2. 保存

| 項目 | 内容 |
| :--- | :--- |
| 保存先 | **IndexedDB**（DB `cubicworld` の `kv` ストア）。コアは 2 つのキーを持つ（[ADR-0009](../adr/0009-storage-keys-and-versioning.md)・[ADR-0015](../adr/0015-storage-in-indexeddb.md)） |
| キー（設定） | `cubicworld:settings` — 利用者が明示的に変えた値 |
| キー（並び） | `cubicworld:layout` — 画面の並べ替え・非表示（`LayoutOverride`。[`mods.md`](./mods.md) §7.4） |
| 版 | **キー名に入れない**。JSON の `version`（整数）で持つ。上げるときは `storage:migrate` で移す |
| 形式（設定） | `{ "version": 1, "values": { "cubicworld:graphics.fov": 70 } }`。ID は**フラット**に並べる |
| 形式（並び） | `{ "version": 1, "overrides": { "cubicworld:options": { … } } }` |
| 欠けた項目 | **既定値で埋める**（項目を足しても古い保存が壊れない） |
| 範囲外の値 | **範囲に丸める**（`fov: 500` は 110 として読み込む） |
| 未知の `version` | 読み込まずに既定値を使い、保存は上書きしない（新しい版のデータを壊さない） |
| 壊れた JSON | 既定値を使い、壊れた値は破棄する。エラーはコンソールに 1 行だけ出す |
| 知らない ID | **保存時に残す**（Mod を外して入れ直しても値が戻る） |
| 保存の契機 | 値が変わった時点（スライダーは離したとき） |
| 保存できない環境 | メモリ上のストアで動かし、画面に 1 回だけ知らせる（起動は止めない） |

キーを名前空間付きにした理由と、設定と並びを分けた理由は [ADR-0009](../adr/0009-storage-keys-and-versioning.md) にあります。

## 3. 型の作り方

`content/settings/*.yml` の `settings` を**唯一の入力**として型を起こします。手で書き写しません。

- 型は `type`（`int` / `float` / `bool` / `enum` / `keys` / `list`）から機械的に決まる。
- `enum` は `values` から文字列のユニオンになる。
- `min` / `max` / `step` は `int` と `float` の検証に使う。
- `default` は `DEFAULT_SETTINGS` の唯一の出所になる。
- `apply` はエンジンへの変換の説明。実装では**変換関数 1 つ**に集約する。

例（`screens.yml` の `graphics.fov` から起こる型）:

```ts
type Fov = { kind: "int"; min: 30; max: 110; default: 70 };
// 実装では const fovDeg = settings.graphics.fov;
// camera.fov = (fovDeg * Math.PI) / 180;
```

## 4. 項目の状態

設定項目は**定義（`SettingDefinition`）としてレジストリに登録**し、画面の行はその定義から自動で組みます。コアの項目も Mod の項目も同じ経路です（[mods.md](./mods.md) §8）。

`settings` の各項目は `status` を持ちます。件数は 2026-11-30 時点で **実装 15・保留 85・対象外 19**（全 119）。`verify` は 確認済み 111・後発 6 で、**項目レベルの未確認は 0 件**です（2026-11-30 に利用者の実行画面で最後の 2 件を確定）。後発の 6 件は 1.21.11 より後に Minecraft に入った項目で、画面には出しません。

| status | 画面での扱い | 例 |
| :--- | :--- | :--- |
| `実装` | 操作でき、値がゲームに効く | 視野・描画距離・GUI Scale・感度・上下反転・キーバインド・ハイコントラスト・揺れ・言語・カーソルを表示する |
| `保留` | 表示するが **disabled**。理由を添える | 音量（音をまだ鳴らしていない）・影・雲・描画距離以外のチャンク設定 |
| `対象外` | 出さない | テレメトリ・オンライン・Realms・VSync・音声デバイス・解像度 |

`保留` を `実装` に変えるときは、**効き目を確かめる手段**（テストかスクリーンショット）を同じ変更で用意します。

## 5. テスト

| 対象 | 方法 | 確かめること |
| :--- | :--- | :--- |
| 内蔵パックの整合 | `bun run check` の「内容（YAML）」ゲート（[`scripts/check-content.ts`](../../scripts/check-content.ts)） | 画面が参照する id が全部ある／id の重複が無い／`status` と `verify` が決めた語彙だけ／`default` が範囲内／`opens` の参照先がある |
| ストア | happy-dom（canvas 不要） | 既定値・保存と読込・欠けた項目の補完・範囲の丸め・壊れた JSON・未知の `version` |
| 画面 | happy-dom | 開閉、画面遷移、変更がストアに届く、`保留` と `対象外` が押せない |
| 効き目 | Chromium のスクリーンショット | 視野・描画距離・感度・上下反転・GUI Scale を変えると見え方が変わる |

YAML の整合テストを先に置くと、画面を作る前に**項目の抜けと重複**が見つかります。

## 6. 未確定

- メニューの開き方（`pointerlockchange` を主経路にできるか）は T2 の実機確認で決めます。
- 描画距離の単位（チャンク半径か、霧の距離か）はワールド生成の実装時に確定します。
- キーバインドのコンボ（変換層）との接続方法は T13 で決めます。
- 1.21.11 の細部（FOV の位置、ポーズ画面の項目）は [`screens.md`](./screens.md) §7 の未確認一覧に従います。
