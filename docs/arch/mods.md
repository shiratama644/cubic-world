# Mod の仕様（コアも Mod と同じ仕組みで動く）

> **正本**: このファイル（**v1.1** の Mod API と規約）。判断の理由は
> [ADR-0007](../adr/0007-mod-ready-core.md)・[ADR-0008](../adr/0008-pack-format-compiles-to-screen-spec.md)・
> [ADR-0011](../adr/0011-mods-provide-own-ui.md)・[ADR-0012](../adr/0012-two-tier-mod-trust.md)・
> [ADR-0013](../adr/0013-mod-api-v1.md)（v1 の確定）・[ADR-0014](../adr/0014-official-mod-catalog.md)（配布）・
> [ADR-0015](../adr/0015-storage-in-indexeddb.md)（保存先）・[ADR-0017](../adr/0017-library-mods-and-dependency-resolution.md)（v1.1: ライブラリ Mod・`provides`・`breaks`・版の文法）。
> v1.1 の根拠は [`../research/mod-spec-parity_RESEARCH.md`](../research/mod-spec-parity_RESEARCH.md)（本家 Fabric との突き合わせ）。
> 依存解決と公開 API の**詳細（文法・評価・決定手順・受入テストベクタ）**は [`mods-dependency.md`](./mods-dependency.md)（この文書の概要を実装できる粒度に落としたもの）。
> アプリ本体はまだ無い（[architecture.md](./architecture.md) §4）ため、ここに書いた型と名前が実装の正本になります。

## 1. 何を目指すか

Minecraft (Fabric) と同じ**考え方**で、画面・設定・キー・翻訳・ウィジェットを Mod から足したり
差し替えたりできるようにします。目標は「Fabric と同じことができること」ではなく、
**利用者が項目を自分で変えられ、Mod が独自の UI を持ち、コアがそれを壊さないこと**です。

**配布は公式だけ**です（[ADR-0014](../adr/0014-official-mod-catalog.md)）。利用者は Mod 画面の一覧
（カタログ）で「何が足されるか」「何を要求するか」を見てから入れます。第三者が配る経路が無いので、
届く Mod はすべて運営が用意したものになり、**v1 の層は 1 つ**です（未信頼のパックを隔離する第 2 層は、
利用者投稿の配布を受けると決めたときに作ります。§15・T20）。配布の手順とカタログの中身は §18。

| 目標 | この仕様での実現 |
| :--- | :--- |
| 設定項目を足す | `settings` レジストリに `SettingDefinition` を登録する |
| 画面を足す | `screens` レジストリに `ScreenSpec` を登録する（データ画面） |
| **独自の UI を作る** | `screens.register(id, { kind: "custom", widget })` でコンポーネントを登録する（Sodium 型。§7.5） |
| 既存の画面を置き換える | `screens.replace("cubicworld:options_video", spec)`（`screen.replace` の承認が要る） |
| 既存の画面に入口を足す | `screens.extend(id, element)`（`screen.extend` の承認が要る。§7.6） |
| 並びを変える | `LayoutOverride`（利用者の操作。§7.4） |
| 見た目を変える | `widgets` レジストリの型を差し替える／変換器で要素を加工する |
| キーを足す | `keybinds` レジストリに登録する（競合は自動で印を付ける） |
| 翻訳を足す | `i18n` レジストリに言語表を登録する（自分の名前空間のみ） |
| 動きを足す | イベントを購読する（`app:ready` `world:tick` など） |

## 2. ID と名前空間

ID は **`namespace:path`**。例: `cubicworld:graphics.fov`、`example_mod:my_setting`。

| 部分 | 規則 | 例 |
| :--- | :--- | :--- |
| `namespace` | 英小文字で始まり、英小文字・数字・`_`・`-`・`.` からなる 2〜32 文字。`.` の連続と末尾の `.` は禁止 | `example_mod`、`studio.robot` |
| `path` | 英小文字・数字・`_` を `_` で区切り、`/` `.` `-` で階層を表す 1〜64 文字。空の区切りと先頭・末尾の `/` は禁止。`.` `..` は使わない | `graphics.fov`、`settings/gamma` |
| 予約 | `cubicworld` はコア専用。`core`・`minecraft`・`vanilla` は誰も使えない | — |

- 名前空間を省略した ID は `cubicworld:` とみなします（パックの YAML で `graphics.fov` と書ける理由）。
- **大文字は使いません**（URL・ファイル名・保存キーで扱いが揺れるため）。
- ID は**一度公開したら変えない**。名前を変えたいときは新しい ID を足し、古い ID を別名として残します。
- 他人の名前空間の ID は登録できません（`cubicworld:*` への登録はコアだけ）。

## 3. パックと Mod

| 種類 | `mod_type` | 中身 | 例 |
| :--- | :--- | :--- | :--- |
| **パック** | `data` | データだけ（画面・設定・翻訳・レイアウト）。コードを実行しない | 画面の並びを変える、設定の区切りを足す |
| **Mod** | `script` | データ＋コード | 設定を足して、その値をゲームに効かせる |
| **Mod** | `hybrid` | データ＋コード（同じパッケージ） | 画面とアセットとコードをまとめて配る |

コアの [`content/`](./content/pack.json) は**内蔵パック**として同じ経路で読みます（コア専用の近道を作らない）。索引は [`screens.yml`](./screens.yml)。

### 3.1 `pack.json` / `mod.json`（Manifest）

```jsonc
{
  "schema_version": 1,               // manifest 自身の形式（今は 1）
  "id": "example_mod",               // 名前空間と同じ（§2）
  "name": "Example Mod",
  "version": "1.2.0",                // semver
  "authors": ["Example Developer"],  // 任意（文字列でも可。旧 `author` も受ける）
  "description": "Adds gamma control.",  // 任意
  "license": "MIT",                  // 任意
  "contact": { "homepage": "https://example.invalid" },  // 任意（カタログのリンク）
  "mod_type": "hybrid",              // data / script / hybrid
  "entrypoints": { "main": ["index.js"] },  // 入口。キー → モジュールの配列（Fabric と同じ形）
  "environment": "*",                // * / client / server（既定は *。§4 の手順 2）
  "game_compatibility": { "min": "0.1.0", "max_exclusive": "1.0.0" },  // ゲーム本体の版
  "api_compatibility": "^1.0.0",     // Mod API の版（§12）
  "provides": ["example_api"],        // 自分が名乗る別名の id（§3.4）
  "depends": { "other_mod": "^2.0.0" },   // 必須の依存（版の範囲つき）
  "recommends": { "other_mod": "^2.0.0" },  // 任意の依存（無くても動く。無いと警告）
  "suggests": { "other_addon": "*" },      // さらに弱い任意（無くても警告しない。Fabric と同じで無視）
  "breaks": { "other_impl": "*" },    // 同時に入れると壊れる組み合わせ（§4）
  "load_after": ["other_mod"],       // 版に依存しない順序の制約
  "intercepts": ["screen:layout"],   // 変換器を使うイベント（§6。宣言が無いイベントは拒否）
  "permissions": ["settings.define", "storage", "events.subscribe"],
  "assets": ["icon.png"]
}
```

- **必須**: `schema_version` `id` `name` `version` `mod_type` `api_compatibility`。`script` と `hybrid` は
  `entrypoints`（`main` か `client` に 1 本以上）も必須。`data` では書かない。
- `depends`・`recommends`・`suggests`・`breaks` は**同じ形**（id → 版の述語）。述語の文法は §12.1（Fabric と同じ範囲）。
- `recommends` が満たされないと**警告**、`suggests` は**無視**（Fabric と同じ挙動）。`conflicts` は**非推奨**で
  受理するが解決では無視する（警告を 1 行出す。Fabric と同じ扱い）。
- `environment` は `*` / `client` / `server`（既定は `*`）。このゲームはクライアントだけなので、`server` 宣言の
  Mod は**読み込まない**（§4 の手順 2。失敗にも警告にもしない。Fabric と同じ）
- 各フィールドの型・制約・違反時のコードは [`mods-dependency.md`](./mods-dependency.md) §3 の表が正本（この節は概要）。
- `provides` は**自分が名乗る別名の id**。名乗った id は依存解決で「そこに居る」ものとして扱う（§3.4）。
- `custom` は**名前空間つきの拡張**（例: `"custom": { "cubicworld:catalog": { ... } }`）。知らない名前空間は無視する。
- **ゲームの版と API の版は別々に判定**します。片方だけ合っていても読み込みません。
- **知らないフィールドは拒否**します（書いたつもりの設定が黙って無視されない）。
- `permissions` は**要求**であり、付与ではありません。**既定は拒否**（§10）。
- `manifest` のサイズ上限は 64 KiB。`id` は package のフォルダ名と一致している必要はありませんが、一致を推奨します。

### 3.2 パッケージの受け取り（安全な展開）

フォルダ（`File System Access API`）と ZIP の両方を受けるので、**ZIP の攻撃面を塞いでから**読みます
（受領仕様 GAME-MOD-SPEC-001 §5.5 から採用。[評価](../research/modding-spec-review_RESEARCH.md)）。

- 絶対パス・`..`・ドライブ文字・UNC パス・NUL・正規化後の重複パスを拒否する。
- シンボリックリンク・特殊ファイル・暗号化 ZIP を拒否する。
- 展開後のファイル数・1 ファイルのサイズ・合計・圧縮率に上限を設ける。
- 拡張子や MIME だけで安全と判断しない（中身の形式を見る）。
- SHA-256 は**破損検出**に使い、発行者の真正性の保証とは書きません。

| 項目 | 上限（初期値） |
| :--- | ---: |
| Manifest | 64 KiB |
| パッケージ（圧縮後） | 100 MiB |
| 展開後合計 | 250 MiB |
| ファイル数 | 2,000 |
| 1 つの JSON | 2 MiB |
| スクリプトのバンドル | 2 MiB |

数値は実機で測って調整します。

### 3.3 内蔵パック（コア）

```jsonc
{
  "schema_version": 1,
  "id": "cubicworld",
  "name": "Core content (Minecraft 1.21.11 + Essential)",
  "version": "1.0.0",
  "mod_type": "data",
  "api_compatibility": "^1.0.0",
  "files": ["meta.yml", "settings/graphics.yml", "..."],
  "pending_screens": ["world_select", "server_list", "friends_list"]
}
```

`files` は**読む順**（[ADR-0008](../adr/0008-pack-format-compiles-to-screen-spec.md)）。`pending_screens` は
`opens` から参照されているが本文がまだ無い画面（ゲートの例外。詳しくは [`screens.yml`](./screens.yml)）。

### 3.4 ライブラリ Mod（他の Mod が依存する Mod）

**ライブラリ Mod** は、画面や設定を持たず、**API だけを配る Mod** です（Fabric の Fabric API・Cloth Config に相当）。
この仕様では、次の 4 点で成立します（[ADR-0017](../adr/0017-library-mods-and-dependency-resolution.md)）。

1. **名乗る**: `provides` に別名の id を書く。利用側は `depends` にその id と版の範囲を書く。
   ```jsonc
   // ライブラリ側
   { "id": "example_lib", "version": "1.4.0", "mod_type": "script", "entrypoints": { "main": ["index.js"] },
     "provides": ["example_api"] }
   ```
   ```jsonc
   // 利用側
   { "id": "example_mod", "depends": { "example_api": ">=1.4.0 <2.0.0" } }
   ```
2. **配る**: `onLoad` で `api` レジストリに**名前と版**をつけて公開し、利用側は `onEnable` で取り出す。
   ```ts
   // ライブラリ側（onLoad）
   ctx.api.register("example_api.render", "1.4.0", { drawPanel, drawButton })
   // 利用側（onEnable）
   const render = ctx.deps.require("example_api.render", "^1.4.0")
   ```
   - 公開できるのは**自分の名前空間だけ**（他人の API を横取りできない）。
   - `deps.require` は、**宣言していない依存**なら例外にする（`depends` / `recommends` に無い名前は掴めない。
     `suggests` に書いても掴めるようにはならない — Fabric と同じく解決に影響しないため）。
   - `recommends` の依存は `ctx.deps.peek(name)` で「あれば使う」ができる。
3. **壊さない**: 版は semver。破壊的変更は**メジャー**を上げ、旧メジャーは**別名 id**（`example_api_v2` を足す形）で併存させ、
   メジャー 1 つ分は残す。公開済みの名前は消さず、非推奨の印を付ける（`api.register(name, version, value, { deprecated: true })`）。
4. **順序を言える**: 依存ではないが先に読み込みたいときは `load_after` を使う（§4）。

- ライブラリ Mod は**権限を要求しない**のが普通です（`settings.define` も `ui.custom` も使わない）。
  使う場合は普通の Mod と同じく `permissions` に書きます。
- カタログ（§18）は「この Mod が提供する id」と「要求する依存」を一覧に出します。
- `api` / `deps` の名前の文法・所有・ライフサイクル・失敗時のコードは
  [`mods-dependency.md`](./mods-dependency.md) §5・§6 が正本。

## 4. 読み込みの順序とライフサイクル

```
検証 → 登録（ステージング）→ 確定 → 接続 → 稼働
  │        │                    │      │
  │        │                    │      └ onEnable（購読・配線）
  │        │                    └ 失敗した Mod の登録だけ捨てる
  │        └ onLoad（登録だけ。他の Mod の登録は見えない）
  └ manifest・互換性・依存・権限・パッケージ
```

| 段階 | 何が起きるか | Mod が見るフック |
| :--- | :--- | :--- |
| 1 検証 | manifest・版・依存・権限・パッケージの検査 | — |
| 2 登録 | レジストリへの登録を**ステージング**する（まだ見えない） | `onLoad(ctx)` |
| 3 確定 | 成功した Mod の登録をまとめてコミットする | — |
| 4 接続 | 他の Mod の登録が見える。イベント購読と配線 | `onEnable(ctx)` |
| 5 稼働 | 画面・ワールドが動く | — |

- 各フックは **1 Mod につき 1 回だけ**登録できます。二重登録はエラーです。
- 依存は `depends` と `load_after` を合わせた有向グラフでトポロジカルソートし、同着は ID の辞書順で決めます
  （**同じ入力なら毎回同じ順序**）。
- 依存の解決は**次の順**で行います（Fabric の SAT 方式ではなく、こちらの決めた順序。詳細は
  [`mods-dependency.md`](./mods-dependency.md) §4）。
  1. 全部の manifest を検証する（`schema_version`・必須・未知フィールド・権限）。
  2. `environment` で除外する（`server` 宣言は解決の**外**へ出す。`failed` にしない。一覧にも出さない）。
  3. `provides` を展開し、**id → 提供元**の表を作る（同じ id を 2 つが名乗ったら**衝突**）。
  4. `depends` を満たす（版の範囲は §12.1）。満たせない Mod は**候補から外す**。
  5. `breaks` を見て、**宣言した側**（`breaks` を書いた Mod）を**無効化**する（Fabric と同じ向き。相互なら両方）。
     無効化で依存が崩れたら 3〜5 をやり直す。
  6. `depends` + `load_after` でトポロジカルソートする（同着は ID の辞書順。同じ入力なら毎回同じ順序）。
  7. `recommends` が無いのは**警告だけ**で続行する（使う側は `deps.peek` で存在を確かめる）。
     `suggests` は無視（警告も出さない。Fabric と同じ）。`conflicts` は無視（非推奨の警告を 1 行）。
- 循環・必須依存の不足・版の不一致はその Mod だけ無効にし、理由を出します。
- **`breaks` も同じ扱い**です（全体を止めない）。止めるのは「コアの版が合わない」など、Mod 1 つで解決できない場合だけです。
- 停止は `onDisable(ctx)`（購読解除・タスク停止）→ 登録の解除 → `onUnload(ctx)`（アンインストール時のみ）。
- `onDisable` が 1 秒以内に終わらない場合は打ち切り、ホスト側のリソースを片付けます。

外から見える**状態**:

| 状態 | 意味 |
| :--- | :--- |
| `discovered` / `validating` / `validated` | 見つけた・検査中・検査済み |
| `waiting_permissions` | 権限の承認待ち |
| `enabled` | 動いている |
| `disabled` | 利用者が無効にした（登録は取り消し済み） |
| `failed` | 読み込みに失敗した（理由を Mod 画面に出す） |
| `quarantined` | 実行中に繰り返し失敗した（そのセッションでは再起動しない） |

## 5. レジストリ

```ts
interface Registry<T> {
  register(id: string, value: T): Disposable   // 失敗した Mod の分はまとめて破棄される
  get(id: string): T | undefined
  list(): ReadonlyArray<{ id: string; value: T; owner: string }>
  replace(id: string, value: T): void          // 差し替え（所有者の記録は残す。権限が要る）
  remove(id: string): void
  tag(id: string, ...tags: string[]): void     // "video", "accessibility" など
  ownedBy(owner: string): string[]             // その Mod が登録した ID（無効化でまとめて消すため）
}
```

| レジストリ | 型 | 主な用途 |
| :--- | :--- | :--- |
| `settings` | `SettingDefinition` | 設定項目。画面の行はここから自動で作る |
| `screens` | `ScreenSpec` | 画面。データ画面・独自画面・差し替え（§7） |
| `widgets` | `WidgetFactory` | 行の部品（`role: "row"`）と画面まるごとの部品（`role: "screen"`） |
| `keybinds` | `KeybindDefinition` | キーの割り当てと競合の検出 |
| `i18n` | `TranslationTable` | 言語ごとの文言（[`i18n.md`](./i18n.md)） |
| `api` | `{ version: string; value: unknown; deprecated?: boolean }` | ライブラリ Mod が配る公開 API（§3.4） |

- `register` は**自分の名前空間の ID だけ**受け付けます。
- 同じ ID の重複登録はエラー（`replace` は明示的な権限と承認が要る）。
- レジストリは**登録順を保つ**（同じビルドなら同じ並び）。

## 6. イベント

| 種類 | 戻り値 | 呼び方 | 権限 |
| :--- | :--- | :--- | :--- |
| **通知** | 使わない（並列に呼ぶ。1 つ失敗しても他は動く） | `ctx.events.on(name, fn)` | `events.subscribe` |
| **変換** | 値を受けて返す（優先度の高い順に 1 本の鎖） | `ctx.events.transform(name, fn, { priority })` | `events.intercept` ＋ manifest の `intercepts` に宣言 |

| イベント | 種類 | 引数 | 使いどころ |
| :--- | :--- | :--- | :--- |
| `app:ready` | 通知 | — | 起動が終わった |
| `screen:open` / `screen:close` | 通知 | `screenId` | 画面の出入り |
| `settings:changed` | 通知 | `{ id, value, previous }` | 値の反映 |
| `world:tick` | 通知 | `{ deltaMs }` | ゲームの更新（購読者がいなければ即 return） |
| `mod:enabled` / `mod:disabled` | 通知 | `{ id }` | 他の Mod の状態 |
| `screen:layout` | 変換 | `ScreenSpec` → `ScreenSpec` | 要素の追加・並び替え・非表示 |
| `settings:define` | 変換 | `SettingDefinition` → `SettingDefinition` | 既定値や説明の調整 |
| `settings:render-row` | 変換 | `RowSpec` → `RowSpec` | 行の見た目だけ変える |
| `input:key` / `input:pointer` | 変換 | `InputEvent` → `InputEvent` | 入力の横取り・加工 |
| `storage:migrate` | 変換 | `{ from, to, data }` | 保存形式の移行（§9） |

- 変換器で例外が出たら**その Mod を無効化**し、鎖は**その手前の値**で続行します。
- 1 イベントあたりの目安は **4 ms**、超えたら警告、**50 ms** で打ち切り（第 1 層は計測のみ。§10 の表を参照）。
- 変換器は**描画フレーム・毎フレームの入力処理には使えません**（低頻度のイベントだけ）。

## 7. 画面のデータ形式（パックの YAML → `ScreenSpec` へコンパイル）

判断の理由は [ADR-0008](../adr/0008-pack-format-compiles-to-screen-spec.md)。**人が書く形式と実行時の形を分けます。**

画面の作り方は 3 つあり、どれも `screens` レジストリの同じ ID 空間に載ります
（[ADR-0011](../adr/0011-mods-provide-own-ui.md)）。

| 種類 | 何で作るか | 並び替えの対象 | 例 |
| :--- | :--- | :--- | :--- |
| **データ画面**（`kind: "data"`） | パックの YAML（この節） | なる（`LayoutOverride`） | コアの Options・映像設定 |
| **独自画面**（`kind: "custom"`） | Mod のコンポーネント（§7.5） | ならない | Sodium 型のレンダラ設定 |
| **差し替え** | 既存 ID の実体を `replace` する | 差し替え先の種類に従う | コアの映像設定を自前画面にする |

### 7.1 パック形式（作者が書く形）

```yaml
screens:
  - id: options
    name: { en: "Options", ja: "オプション" }
    when: "タイトル画面またはポーズ画面の Options..."   # 画面に入る経路（説明）
    columns: 2                     # 1 か 2（既定 1）。3 列以上は kind: custom のウィジェットで作る
    fill: row                      # row（行優先。Options）か column（列優先。タイトル画面）
    layout:                        # 仕様メモ。Minecraft との対応を書く。実行時は捨てる
      title: "Options"
      buttons: "2 列 5 行。Skin Customization / Music & Sounds、…"
    rows:                          # 設定の行。id だけでよい
      - { id: graphics.fov, slot: top }
    buttons:
      - { id: done, label: "cubicworld:common.done", slot: footer, status: 実装 }
```

| キー | 値 | 既定 | 意味 |
| :--- | :--- | :--- | :--- |
| `id` / `name` / `when` | — | 必須 | 画面の ID・名前・入り方 |
| `columns` | `1` / `2` | `1` | 列数 |
| `fill` | `row` / `column` | `row` | 2 列の詰める向き |
| `slot`（行・ボタン） | `top` / `main` / `footer` / `overlay-left` / `overlay-right` | `main` | 置き場所 |
| `span`（行・ボタン） | `1`〜`columns` | `1` | 横に何列ぶん使うか |
| `sections[]` | `{ id, name, rows }` | — | 区切り（映像設定）。`section:<id>` スロット＝縦 1 列 |
| `layout` / `notes` / `verify` / `source` | — | — | **仕様メモと出典**。描画には使わない |

- 同じスロットの中は **`rows` が先、`buttons` が後**。
- 列の計算には **`status: 対象外` の要素も含める**（1 つ消しても他の要素がずれない）。
- **知らないキーはエラー**。ゲート（[`scripts/check-content.ts`](../../scripts/check-content.ts)）が先に落とす。

### 7.2 実行時モデル（`compileScreen` が作る形）

```ts
interface ScreenSpec {
  id: string;                       // "cubicworld:options_video"
  kind: "data" | "custom";
  titleKey: string;                 // 翻訳キー
  slots: Record<string, SlotSpec>;  // "top", "main", "footer" …
  elements: ElementSpec[];          // 並び順が画面の順序
  widget?: string;                  // kind: "custom" のときの部品 ID
}

interface ElementSpec {
  id: string;                       // 要素の ID（設定なら SettingDefinition の ID）
  type: string;                     // widgets の型（"slider" "toggle" "button" ...）
  slot: string;                     // どのスロットに入るか
  column?: number;                  // 2 列のどちらか（compileScreen が計算する）
  span?: number;                    // 横に使う列数
  when?: string;                    // 表示条件（"inWorld" など）
}
```

### 7.3 写像（パック形式 → `ScreenSpec`）

| パック形式 | `ScreenSpec` | 決め方 |
| :--- | :--- | :--- |
| `screens[].id` | `id` | 名前空間を補う（`options` → `cubicworld:options`） |
| `screens[].name` | `titleKey` | `cubicworld:screen.<id>.title` を生成し、`name` を既定の翻訳として `i18n` に登録する（[ADR-0010](../adr/0010-i18n-inline-labels-with-registry.md)） |
| `screens[].name` | `kind` | データ画面は `"data"` |
| `columns` / `fill` / `slot` / `span` | `slots` と `elements[].column` / `span` | 並び順と `fill` から列を**決定的に**計算する |
| `rows[]`（文字列） | `elements[]` | 設定 ID から `type` を引く。`slot: "main"` |
| `rows[]`（`{ id, slot }`） | `elements[]` | 指定したスロットに入れる |
| `sections[].rows` | `elements[]` | `slot: "section:<id>"`、1 列 |
| `buttons[]` | `elements[]` | `type: "button"`。`label` は翻訳、`opens` は遷移先 |
| `layout` / `notes` / `verify` / `source` | — | 捨てる（開発用にメタへ写すだけ） |

**不変条件**（変換器のテストで確かめる）:

1. 同じ入力からは毎回同じ `ScreenSpec` が出る。
2. ID は保存される。`elements[].id` は重複しない。
3. `elements` の順はパックの並び（`rows` → `buttons`）と同じ相対順を保つ。
4. `column` は `0 <= column < columns`、`column + span <= columns`。
5. 知らないキーがあれば変換しない（例外）。半分だけ作った `ScreenSpec` を登録しない。

### 7.4 並びの上書き（`LayoutOverride`）

**利用者がデータ画面の行を並べ替えるための機能**です（Mod の主な拡張手段ではありません。独自画面には適用しません）。
保存先は `cubicworld:layout`（[ADR-0009](../adr/0009-storage-keys-and-versioning.md)）。

```jsonc
{
  "version": 1,
  "overrides": {
    "cubicworld:options_video": {
      "slots": {
        "main": ["cubicworld:graphics.preset", "cubicworld:graphics.renderDistance"],
        "section:display": ["cubicworld:graphics.maxFramerate"]
      },
      "hidden": ["cubicworld:graphics.clouds"]
    }
  }
}
```

| 規則 | 内容 |
| :--- | :--- |
| 保存するもの | **結果の並び**（スロットごとの ID の列）と `hidden`。差分（from / to）は保存しない |
| 適用の順 | パック＋Mod の既定 → 変換器（`screen:layout`）→ **利用者の `slots`**（最後） |
| 一覧に無い ID | 既定の位置に残す（Mod が後から足した要素が消えない） |
| 消えた ID | 無視する（列に残っていても害はない。Mod を戻せば復活する） |
| 変えないもの | `slot`・`column`・`span`（並べ替えだけ。列の変更はしない） |
| 戻し方 | 画面ごとに「既定に戻す」（その画面の項目を消す）。全体の初期化は `cubicworld:layout` を消す |

### 7.5 独自画面（`kind: "custom"`）— Sodium 型の UI

データ画面が「設定を並べる画面」の近道なのに対し、**独自画面は Mod が画面をまるごと作ります**
（[ADR-0011](../adr/0011-mods-provide-own-ui.md)）。

```js
export default {
  onLoad(ctx) {
    ctx.registries.widgets.register("example_mod:renderer_settings", {
      role: "screen",
      mount: (props) => props.react.createElement(RendererSettings, props),
    })
    ctx.registries.screens.register("example_mod:renderer_settings", {
      kind: "custom",
      widget: "example_mod:renderer_settings",
      titleKey: "example_mod:screen.renderer_settings.title",
    })
  },
}
```

- **既存の入口を壊さずに置き換える**: `ctx.registries.screens.replace("cubicworld:options_video", spec)`。
  Options の「Video Settings...」はそのままの ID を指し、実体だけが差し替わる。Mod を無効にすれば元に戻る。
- **渡されるもの**（`ScreenProps`）: `id` / `params` / `close()` / `open()` / `t()` /
  `settings`（`get` / `set` / `watch` / `batch`）/ `storage(name)` / `ui`（共通部品。任意） /
  `react`（ホストの React）/ `theme` / `log`。コアの内部モジュールは渡さない。
- **React はホストのもの**（`props.react`）を使う。自前で bundle するとフックの文脈が分かれて壊れる。
- **確定前の変更**は `settings.batch(fn)` で作る（Apply / Undo 用）。`batch` の外での `set` は即時に反映・保存される。
- **見た目の隔離**: `[data-mod="<modid>"]` の下に描き、CSS はその配下に限定する。テーマ（CSS 変数）は継承するが上書きはできない。
- **失敗しても落とさない**: 描画中の例外はエラーバウンダリが受け止め、「この画面は表示できません（Mod 名）」と戻るボタンを出す。
  同時にその Mod を無効化し、ログに残す（§11）。

### 7.6 独自画面の入口

独自画面をどこから開くかは、次の 3 通りです（`screen.extend` / `screen.replace` は承認が要る）。

| 方法 | 何をするか | 権限 |
| :--- | :--- | :--- |
| **自分の画面に `opens` で入る** | 自分のデータ画面・`additions` から `opens: "example_mod:renderer_settings"` で開く | なし |
| **既存の画面にボタンを足す** | `ctx.registries.screens.extend("cubicworld:options", { id, label, opens })` | `screen.extend` |
| **既存の入口を差し替える** | `screens.replace("cubicworld:options_video", spec)`（Sodium 方式） | `screen.replace` |
| **Mod 一覧から開く** | Options の `Mods...` → Mod の詳細 →「設定を開く」（`screens` に自分の画面があれば出す） | なし |

`screen.extend` で足した要素は、コアの要素と同じく `LayoutOverride` の対象になります。

## 8. 設定の定義

```ts
interface SettingDefinition {
  id: string;                       // "cubicworld:graphics.fov"
  label: { en: string; ja: string } | string; // 翻訳キーでもよい（i18n.md）
  type: "bool" | "int" | "float" | "enum" | "keys" | "list";
  default?: unknown;                // list 以外は必須
  min?: number; max?: number; step?: number;
  values?: ReadonlyArray<string>;   // type: "enum"
  unit?: string;
  section?: string;                 // 画面の区切り（"display" など）
  status: "実装" | "保留" | "対象外";
  apply?: string;                   // ゲームへの効かせ方（説明）
  modifiableBy?: "user" | "mod" | "both"; // 既定値の変更を誰ができるか
}
```

- `content/settings/*.yml` の全項目はこの型に**そのまま写せる**（実装時に変換する）。
- `status` が `保留` の行は無効表示にし、理由を添える（[ADR-0006](../adr/0006-minecraft-12111-screens-and-essential-menus.md)）。
- Mod が既定値を変えるには `settings.override` の権限と利用者の承認が要る。

## 9. 保存

- キーは `<namespace>:<ストア>`（[ADR-0009](../adr/0009-storage-keys-and-versioning.md)）。コアは `cubicworld:settings`（設定）と
  `cubicworld:layout`（並びの上書き）の 2 つ。
- Mod のストアは `ctx.storage(name)` で得る。キーは **`<modid>:<name>`**（例 `example_mod:progress`）。
- **知らない ID も保存時に残す**（Mod を外して入れ直しても値が戻る）。
- 読めない ID は既定値で埋め、`settings:unknown` として 1 回だけ警告する。
- 保存できるのは **JSON にできる値だけ**。関数・DOM・循環参照は拒否する。
- Mod のストアの上限は **1 Mod あたり 5 MiB**（超えたら書き込みを拒否し、理由を返す）。
- **版はキー名に入れない**。JSON の `version`（整数）で持ち、`storage:migrate` で移す。
- 保存できない環境（プライベートモード・容量超過）ではメモリで動かし、画面に 1 回だけ知らせる。

**保存先は IndexedDB**（DB `cubicworld`。[ADR-0015](../adr/0015-storage-in-indexeddb.md)）。ストアは 4 つ。

| ストア | キー | 何を置くか |
| :--- | :--- | :--- |
| `kv` | `<namespace>:<ストア>`（コアは `cubicworld:settings` / `cubicworld:layout`） | 設定・並び・Mod のデータ（`{ version, … }`） |
| `mods` | `<modid>` | インストールした Mod の索引（manifest・有効/無効・取得元・版・SHA-256・**権限の同意** `consent`。§18・[`mods-catalog.md`](./mods-catalog.md) §5） |
| `files` | `<modid>:<path>` | パッケージの中身（`Blob`） |
| `catalog` | `official` | 配布一覧の最後に取れた写し（§18） |

- 起動時は**保存を開いてから**レジストリを確定する（非同期。開く前に確定すると既定値に戻る）。
- 書き込みは非同期にまとめる。`watch` の通知は同期のまま（保存の完了を待たせない）。
- 初回起動で `localStorage` の旧キーを `kv` に写し、写し終わってから旧キーを消す（失敗したら残す）。

## 10. 権限と信頼

**既定はすべて拒否**。`mod.json` の `permissions` は**要求**であり、利用者が承認したものだけが有効になります。
未知の権限名は拒否して警告します。ワイルドカードはありません。

| 権限 | 何ができるか |
| :--- | :--- |
| `settings.define` | 設定項目を足す |
| `settings.write` | コアや他 Mod の設定値を書き換える（自分の項目は権限不要） |
| `settings.override` | 既存の既定値を変える |
| `widget.register` | 行の部品を登録する |
| `ui.custom` | 独自画面（`kind: "custom"`）を登録する |
| `screen.extend` | 既存の画面に入口（ボタンなど）を足す |
| `screen.replace` | 既存の画面 ID を差し替える |
| `events.subscribe` | 通知イベントを購読する |
| `events.intercept` | 変換器を使う（manifest の `intercepts` に宣言したイベントのみ） |
| `storage` | 自分のストアを持つ |
| `assets.read` | パッケージ内のアセットを使う |
| `audio.play` | 公開された Audio API で音を鳴らす |
| `i18n.override` | コアや他 Mod の翻訳キーを上書きする（自分の名前空間の追加は権限不要） |
| `network` | 外部と通信する（**許可の口を作らない**。常に拒否） |
| `files` | パッケージ外のファイルを読む・書く（**許可の口を作らない**。常に拒否） |

動くのは**公式に配布された Mod** と、開発者が自分で読み込んだ Mod だけです（[ADR-0014](../adr/0014-official-mod-catalog.md)）。
サンドボックスは無いので、権限は**防御ではなく開示と同意**です。だから権限は
**入れる前**に見せ、同意しなければインストールできないようにします（§18）。入れた後も Mod 画面で
いつでも確認でき、外せば元に戻ります。文言は「安全になる」と誤解させないものにします
（[ADR-0012](../adr/0012-two-tier-mod-trust.md) の Risks）。

### 10.1 第 1 層の制限（目安）

第 1 層はサンドボックスではないので、次の数値は**計測と警告**に使います（拒否はしない）。
第 2 層（T20）では同じ数値を**強制**します。

| 制限 | 値（初期値） | 第 1 層での扱い |
| :--- | ---: | :--- |
| 1 イベントの処理時間 | 4 ms（超えたら警告）/ 50 ms（打ち切り） | 計測・警告・打ち切り |
| API 呼び出し | 120 回/秒 | 警告のみ |
| 未完了の処理 | 32 件 | 警告のみ |
| イベント購読 | 128 件 | 上限で拒否 |
| 変換器 | 16 件 | 上限で拒否 |

## 11. 失敗したとき

- manifest が壊れている / 依存が無い / ID が重複 → **その Mod だけ無効**、理由を一覧に出す。
- `onLoad` で例外 → **その Mod の登録を全部捨てる**（半端な状態を残さない）。
- `onEnable` 以降の例外 → その Mod を無効化し、画面は**その Mod を除いた状態**で組み直す。
- 同じ Mod が 3 回失敗したら `quarantined` にし、そのセッションでは再起動しない。
- **独自画面の描画中に例外** → エラーバウンダリが受け止め、その画面をマウント解除して
  「この画面は表示できません（Mod 名）」と元の画面へ戻るボタンを出す（アプリは落とさない）。
- どの場合も**アプリは落とさない**。エラーは Mod 画面とコンソールに出す。
- 失敗の理由は**決まった語彙**で出す:
  `PERMISSION_DENIED` / `INVALID_ARGUMENT` / `NOT_FOUND` / `CONFLICT` / `DEPENDENCY_MISSING` /
  `API_VERSION_MISMATCH` / `RATE_LIMITED` / `REQUEST_TIMEOUT` / `MOD_UNLOADED` / `RUNTIME_TERMINATED` / `INTERNAL_ERROR`。
  エラー文に内部パスや秘密情報を入れない（開発モードでは追加の診断を出してよい）。

## 12. API のバージョン

- v1 は **`api_compatibility: "^1.0.0"`**。`^1` 系は後方互換（フィールドの追加・イベントの追加）だけを行います。
- 壊す変更は **`api: 2`（`2.0.0`）を並置**し、`1` を 1 世代サポートする（両方の `ModContext` を出す）。
- Mod 側は `api_compatibility` を書き、合わないときは「対応していない」と一覧に出す（読み込まない）。
- **ゲームの版（`game_compatibility`）と API の版（`api_compatibility`）は別**。ゲームが変わっても API が同じなら動く。

### 12.1 版の範囲の文法

`depends`・`recommends`・`suggests`・`breaks`・`api_compatibility`・`deps.require` の範囲は、**同じ文法**で書きます
（Fabric の `VersionPredicateParser` と同じ範囲に限定。[ADR-0017](../adr/0017-library-mods-and-dependency-resolution.md)）。

| 書き方 | 意味 |
| :--- | :--- |
| `*` または空 | どの版でもよい |
| `1.2.3` | その版だけ（`=` と同じ） |
| `>=1.2.0` `>1.2.0` `<=1.2.0` `<1.2.0` | 比較 |
| `>=1.2.0 <2.0.0` | 空白区切りは **AND**（全部満たす） |
| `^1.2.0` | `>=1.2.0 <2.0.0`（メジャーが同じ） |
| `~1.2.0` | `>=1.2.0 <1.3.0`（マイナーが同じ） |
| `1.2.x` | 演算子を書かないときだけ。`~1.2` と同じ（`1.x` は `^1`） |

- OR は書きません（範囲を 2 つに分けたいときは依存を分ける）。
- 版は semver（`major.minor.patch`、`-pre` と `+build` を許す）。**比較は数値**で行い、文字列比較にしない。
- 範囲が壊れている manifest は**その Mod を無効化**し、理由に「どの述語が読めなかったか」を出します。
- `^` は**いつもメジャー境界**（`^0.3.1` は `>=0.3.1 <1.0.0`。npm の 0 の特例は入れない）。`*` は単独でのみ、OR は書かない。
- 文法・比較の順序・受入テストベクタは [`mods-dependency.md`](./mods-dependency.md) §1・§2・§7 が正本。

## 13. 開発の流れ

1. フォルダ（`mod.json` ＋ データ／`index.js`）か、ZIP を作る。
2. アプリの「Mod」画面から**フォルダを選んで読み込む**（`File System Access API`。使えない環境では ZIP）。
3. 開発モードでは**保存のたびに再読み込み**し、変更を即座に反映する（`onDisable` → `onUnload` → 再読み込み）。
4. エラーは Mod 画面の「ログ」に出す。スタックトレースには**どの Mod が原因か**を必ず付ける。
5. 配布するときは**運営に渡す**（§18）。提出・審査の仕組みは v1 では作らないので、ZIP と説明を手で受け渡します。

リポジトリを調べるときは `/tmp` にクローンして中身を確認する（利用者の指示・2026-11-30）。

## 14. 例

### 14.1 設定を 1 つ足す（Mod）

```js
export default {
  onLoad(ctx) {
    ctx.registries.settings.register("example_mod:gamma_boost", {
      label: { en: "Gamma Boost", ja: "ガンマの補正" },
      type: "float", min: 0, max: 2, step: 0.05, default: 1,
      section: "display", status: "実装",
    })
  },
  onEnable(ctx) {
    ctx.events.on("settings:changed", ({ id, value }) => {
      if (id === "example_mod:gamma_boost") ctx.log.info("gamma", value)
    })
  },
}
```

### 14.2 画面の並びを変える（パックだけ）

```jsonc
// pack.json
{ "schema_version": 1, "id": "example_pack", "name": "Video tweaks", "version": "1.0.0",
  "mod_type": "data", "api_compatibility": "^1.0.0" }
```

```jsonc
// screens/video.yml — 既定を変える（利用者の上書きより弱い）
screens:
  - id: options_video
    columns: 1
    rows: [graphics.preset, graphics.renderDistance]
```

利用者の並べ替えは `cubicworld:layout` に保存され、**パックと Mod の既定より優先**されます（§7.4）。

### 14.3 独自画面（Sodium 型）

```js
export default {
  onLoad(ctx) {
    ctx.registries.widgets.register("example_mod:renderer_settings", {
      role: "screen",
      mount: (props) => props.react.createElement(RendererSettings, props),
    })
    ctx.registries.screens.register("example_mod:renderer_settings", {
      kind: "custom",
      widget: "example_mod:renderer_settings",
      titleKey: "example_mod:screen.renderer_settings.title",
    })
    // Options の「Video Settings...」の遷移先を差し替える（screen.replace の承認が要る）
    ctx.registries.screens.replace("cubicworld:options_video", {
      kind: "custom",
      widget: "example_mod:renderer_settings",
      titleKey: "example_mod:screen.renderer_settings.title",
    })
  },
}
```

## 15. やらないこと（今回の範囲外）

- レンダラ（Babylon.js の描画パイプライン）の差し替え
- 専用サーバー・マルチプレイの同期
- 未信頼パックのサンドボックス実行（Worker + QuickJS WASM）。**v1 では作らない**。配布は公式だけなので
  v1 では不要（[ADR-0014](../adr/0014-official-mod-catalog.md)）。**利用者投稿の配布を受けると決めたとき**に
  T20 として再開する（設計の出発点は受領仕様 GAME-MOD-SPEC-001。[ADR-0012](../adr/0012-two-tier-mod-trust.md)）
- バイトコードや関数の書き換え（Mixin 相当）— 変換器・データ・**レジストリの `replace`** で代替する
- Entity / World の API — ワールド仕様が決まるまで**約束しない**（受領仕様 §21 と同じ判断）
- **ネストした Mod**（Fabric の `jars`。Mod の中に別の Mod を同梱する）— ライブラリ Mod の成立には不要。
  配布が公式のみなので、同梱の利点が小さい（[ADR-0017](../adr/0017-library-mods-and-dependency-resolution.md) の代替案）
- **`entrypoints` の任意キーでクラスを配る**（Fabric の API 暴露の仕方）— キー自体は受理するが**警告して無視**する。
  他の Mod に呼ばれる口は `api` レジストリ（§3.4）で作る

必要になった時点で新しい ADR を足します（[ADR-0007](../adr/0007-mod-ready-core.md) 決定 10）。

## 16. コアを書く人のチェックリスト

- [ ] データ画面を**直接 JSX で書いていない**（パックの YAML に書き、`compileScreen` に作らせている）
- [ ] 画面まるごとの独自 UI は `kind: "custom"` として登録している
- [ ] 設定を**画面のコードに直書きしていない**（`SettingDefinition` から作っている）
- [ ] コア専用の分岐（`if (id === "cubicworld:...")`）を**画面側に書いていない**
- [ ] ID は名前空間付きで、**公開した ID を変えていない**
- [ ] 新しい拡張点を足したら、**この文書と API のバージョン**を同じ変更で更新した
- [ ] 文言を**コードに直書きしていない**（パックのインラインか `i18n` のキー。[`i18n.md`](./i18n.md)）
- [ ] 独自画面で **`props.react` を使い**、自前の React を持ち込んでいない
- [ ] 独自画面を**エラーバウンダリで包んでいる**（描画中の例外でアプリを落とさない）
- [ ] 権限は**既定で拒否**になっている（新しい API を足したら権限名も足した）
- [ ] 保存は名前空間付きで、**知らない ID を捨てていない**
- [ ] 配布物はカタログ（§18.4）と ZIP の**両方に SHA-256** を載せ、`permissions` が manifest と一致している
- [ ] 公式以外の導入経路（URL・投稿・受け取ったフォルダの取り込み）を**作っていない**

## 17. 受領仕様（GAME-MOD-SPEC-001）との関係

利用者が作成した Mod システム仕様（`docs/uploads/threejs_modding_spec.md`）と突き合わせた結果です。
判断は [ADR-0012](../adr/0012-two-tier-mod-trust.md)、詳細な採否は [`../research/modding-spec-review_RESEARCH.md`](../research/modding-spec-review_RESEARCH.md)。

| 論点 | 受領仕様 | こちら |
| :--- | :--- | :--- |
| 3D | Three.js | **Babylon.js**（方針だけ採用） |
| 信頼モデル | すべて未信頼（Worker + QuickJS） | **配布は公式のみ**なので層は 1 つ（[ADR-0014](../adr/0014-official-mod-catalog.md)）。第 2 層は利用者投稿を受けるとき（T20） |
| Mod の UI | 宣言型のみ（DOM・CSS 禁止） | **独自 UI を許可**（第 1 層。[ADR-0011](../adr/0011-mods-provide-own-ui.md)） |
| 既存画面の差し替え | 禁止（Override API 待ち） | `screen.replace`（既定拒否・承認制）で許可 |
| Manifest の互換性 | `schema_version` / `game_compatibility` / `api_compatibility` / `load_after` | **採用**（§3.1） |
| パッケージの安全性 | ZIP のパス検査・上限 | **採用**（§3.2） |
| 権限 | 既定拒否・ワイルドカードなし | **採用**（§10） |
| 状態と隔離 | 13 状態・`quarantined` | **採用**（§4・§11） |
| 保存 | IndexedDB | **採用**（[ADR-0015](../adr/0015-storage-in-indexeddb.md)）。キーと版の持ち方は ADR-0009 のまま |
| SDK / CLI | `@game/mod-sdk` / `@game/mod-cli` | 保留（配布を広げるとき。§15） |

## 18. 配布とカタログ（公式のみ）

配布は**公式の 1 経路だけ**です（[ADR-0014](../adr/0014-official-mod-catalog.md)）。
**取得と検証・同意・導入と更新の詳細（手順・失敗時の戻し方・受入テストベクタ）**は
[`mods-catalog.md`](./mods-catalog.md) が正本です（この節は概要）。

第三者が配る経路
（ストアへの投稿・URL からのインストール・受け取ったフォルダの取り込み）は作りません。
**配る Mod は運営が作ります**（第三者の投稿は受けない。[ADR-0016](../adr/0016-self-hosted-deployment.md) 決定 1）。
コアも Mod と同じ仕組みで作るので（[ADR-0007](../adr/0007-mod-ready-core.md)）、Mod API は
**運営が機能を分けて作るための仕組み**でもあります。

### 18.1 どこで見るか

Options > **Mods...** > **「配布されている Mod」タブ**（画面は §7.6 の 4 つ目の入口と同じ `cubicworld:options_mods`）。

| 場所 | 出すもの |
| :--- | :--- |
| 一覧の 1 行 | 名前・作者（[`authors`](./mods-dependency.md) の先頭 1 人と、ほかが居れば「ほか N 人」）・版・対応 API・サイズ・状態（未導入 / 導入済み / **更新あり**） |
| 詳細 | 説明・**提供する別名**（`provides`）・**要求する依存**（`depends`）・足される画面・足される設定の数と主なもの・**要求する権限**・スクリーンショット・更新日・SHA-256 |
| 「インストール」 | 権限の一覧を出して同意を取る（同意しないと押せない） |

- **入れる前に中身が分かること**を、この画面の第一の役割にします。サンドボックスが無いので、
  権限はここで見せて同意を取る以外に守りようがありません（§10）。
- `network` / `files` は**カタログにも出しません**（要求してきた Mod は掲載できない）。
- 「インストール済み」タブは T19 の管理（有効化・無効化・並び替え・ログ・削除）。

### 18.2 インストールの流れ

1. 詳細で**要求権限を見て同意**する（同意は Mod ごと。版が上がって権限が増えたら再確認）。
2. カタログの `download` から ZIP を取る。
3. **§3.2 の検査**（パス・シンボリックリンク・上限・圧縮率）。
4. manifest を **§3.1 の規則**で検証（知らないフィールドは拒否）。
5. `api_compatibility` と `game_compatibility` を判定する。
6. 依存が足りなければ「一緒に入れる」確認を出す（足りない相手はカタログの `depends` から先に出し、
   最終的な判定は ZIP の `depends` で行う。カタログは**写し**）。`recommends` は入れなくても動く。
7. `files` と `mods` に書く（**1 つのトランザクション**。途中で失敗したら何も残さない）。
8. `onLoad` → `onEnable`（§4）。失敗したら 7 を取り消して理由を出す。
9. **カタログの写しと manifest が違えば中止**し、「表示と中身が違う」と警告する。
   比べるのは `id`・`version`・`api_compatibility`・`environment`・`permissions`・`depends`（表示は写し、正は ZIP の中）。

- **自動更新はしない。** 版が上がっていたら「更新あり」を出し、押したときだけ入れ替える。
  更新でも Mod のデータ（`<modid>:*`）は残す。
- 削除は「Mod だけ削除 / データも削除」を選ぶ（T19）。
- カタログに無い Mod（開発用）は、この流れを通りません（18.3）。

### 18.3 開発者向け（配布しない経路）

- 「**開発者向け: フォルダから読み込む**」でローカルのフォルダを読めます。一覧に「開発中」の印を出し、
  カタログには出しません（`mods` ストアの `source: "dev"`）。
- 配布用の ZIP は、この経路で動かしてから運営に渡します。**提出・審査の仕組みは v1 では作りません**
  （配布を受けると決めた時点で、署名と第 2 層をまとめて設計します。§15）。

### 18.4 カタログの JSON

```jsonc
{
  "schema_version": 2,                     // 2 で `authors`・`provides`・`depends` を足した
  "updated_at": "2026-11-30T00:00:00Z",
  "mods": [
    {
      "id": "example_mod",
      "name": "Example Mod",
      "authors": ["Example Developer"],        // 1〜8 人。単数の `author` は受けない
      "version": "1.2.0",
      "api_compatibility": "^1.0.0",
      "environment": "*",                    // * か client。server 宣言の Mod は掲載できない
      "game_compatibility": { "min": "0.1.0", "max_exclusive": "1.0.0" },
      "provides": ["example_api"],             // 名乗る別名（§3.4）。表示専用
      "depends": { "example_lib": "^1.4.0" },   // ZIP 内 manifest の `depends` の写し。表示専用
      "description": { "en": "Adds gamma control.", "ja": "ガンマを調整できるようにします。" },
      "adds": { "screens": ["example_mod:settings"], "settings": 3 },
      "permissions": ["settings.define", "ui.custom", "storage"],
      "icon": "icon.png",
      "size": 40960,
      "download": "https://example.invalid/mods/example_mod-1.2.0.zip",
      "sha256": "…",
      "updated_at": "2026-11-20"
    }
  ]
}
```

| 区分 | キー |
| :--- | :--- |
| 必須 | `id` `name` `authors` `version` `api_compatibility` `description.en` `permissions` `size` `download` `sha256` `updated_at` |
| 任意 | `game_compatibility` `environment` `provides` `depends` `description.ja` `adds` `icon` |

- `authors` は**配列だけ**（manifest の `author` は別名で受けますが、カタログは 1 つの形に揃える）。
- **版の移行**: `schema_version` は **2**。クライアントは 1 と 2 を読み、1 のときは `author`（単数）を
  `authors` 1 件として読む（古い写しを捨てない）。2 で `author` が来たら**その 1 件だけ捨てる**（`authors` が正）。
- アプリとカタログは同じオリジンに一緒に置くので（§18.5）、ずれるのは「カタログだけ先に更新した」ときだけです。
- **載せないもの**: `breaks`（組み合わせの判定は導入時。一覧で脅す形にしない）、`contact`・`custom`（画面に出さない）、
  `network` / `files` の権限（要求する Mod は掲載できない。§18.1）。
- `depends` と `provides` は**表示専用の写し**。判定は必ず ZIP の manifest で行う（§18.2 の 6・9）。
- 上限: `mods` は 500 件、カタログ全体は 1 MiB、`depends` は 64 件、`provides` は 8 件、`description` の各言語 200 文字。
  `environment` は `*` か `client`（`server` 宣言の Mod は掲載できない — このゲームでは動かないため）。
- `sha256` は 64 桁の小文字 16 進。`download` は相対パスか `https`（`http` は拒否）。

- **知らないキーは無視**します（§3.1 の manifest とは逆）。カタログは運営が先に更新するので、
  古いクライアントが読めなくなる方が困ります。ただし**必須キーが欠けた項目は、その 1 件だけ捨てて**
  残りを表示します（1 件の不備で一覧全体を失わない）。
- `sha256` は**破損と取り違えの検出**に使い、発行者の真正性の保証とは書きません（§3.2）。
- カタログは起動時に 1 回取り、`catalog` ストアに写します（[ADR-0015](../adr/0015-storage-in-indexeddb.md)）。
  取り直しは 24 時間経過するか、利用者が「更新」を押したとき。
- 置き場所はアプリと**同じオリジン**（`/mods/catalog.json`・`/mods/<name>-<version>.zip`）。
  自前サーバーで配るので（[ADR-0016](../adr/0016-self-hosted-deployment.md)）、`download` は相対パスで書けます。

### 18.5 オフラインと失敗

- カタログが取れないときは**写し**を使い、「最終取得: 2026-11-30」と出します。
  写しも無ければ「配布一覧を取得できません」と出し、**インストール済みの一覧は普通に見せます**。
- インストールには通信が要ります（ZIP の取得）。オフラインでは「いまはダウンロードできません」と出します。
- 容量が足りないときは、インストール前に `navigator.storage.estimate()` で確かめて理由を出します。
