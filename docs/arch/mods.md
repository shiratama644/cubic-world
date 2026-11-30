# Mod の仕様（コアも Mod と同じ仕組みで動く）

> 判断の理由は [ADR-0007](../adr/0007-mod-ready-core.md)。この文書は**作り方の約束**を書きます。
> アプリ本体はまだ無い（[architecture.md](./architecture.md) §4）ため、ここに書いた型と名前が実装の正本になります。

## 1. 何を目指すか

Minecraft (Fabric) と同じ**考え方**で、画面・設定・キー・翻訳・ウィジェットを Mod から足したり
差し替えたりできるようにします。目標は「Fabric と同じことができること」ではなく、
**利用者が並び順や項目を自分で変えられ、Mod がそれを壊さずに拡張できること**です。

利用者が入れる Mod は**信頼済み**として扱い（第 1 層）、配布された未信頼のパックを安全に動かす層（第 2 層）は
後から足します。層の分け方は [ADR-0012](../adr/0012-two-tier-mod-trust.md)。

| 目標 | この仕様での実現 |
| :--- | :--- |
| 設定項目を足す | `settings` レジストリに `SettingDefinition` を登録する |
| 画面を足す | `screens` レジストリに `ScreenSpec` を登録する（データ画面） |
| **独自の UI を作る** | `screens.register(id, { kind: "custom", widget })` でコンポーネントを登録する（Sodium 型。§7.5） |
| 既存の画面を置き換える | `screens.replace("cubicworld:options_video", spec)`（`screen.replace` の承認が要る） |
| 並びを変える | `LayoutOverride`（利用者の操作・Mod の既定値の両方） |
| 見た目を変える | `widgets` レジストリの型を差し替える／変換器で要素を加工する |
| キーを足す | `keybinds` レジストリに登録する（競合は自動で印を付ける） |
| 翻訳を足す | `i18n` レジストリに言語表を登録する |
| 動きを足す | イベントを購読する（`world:tick` など） |

## 2. ID と名前空間

- ID は **`namespace:path`**。例: `cubicworld:graphics.fov`、`example_mod:my_setting`。
- `namespace` は `[a-z0-9_-]{2,32}`。`path` は `[a-z0-9_./-]{1,64}`。
- コアの名前空間は **`cubicworld` で固定**。既存の `screens.yml` の `graphics.fov` は
  `cubicworld:graphics.fov` を指す（名前空間を省略した ID は `cubicworld:` とみなす）。
- ID は**一度公開したら変えない**。名前を変えたいときは新しい ID を足し、古い ID を別名として残す。

## 3. パックと Mod

| 種類 | 中身 | 例 |
| :--- | :--- | :--- |
| **パック** | データだけ（画面・設定・翻訳・レイアウト）。コードを実行しない | 画面の並びを変える、設定の区切りを足す |
| **Mod** | パック＋エントリポイント（コード） | 設定を足して、その値をゲームに効かせる |

コアの [`content/`](./content/pack.json) は**内蔵パック**として同じ経路で読みます（コア専用の近道を作らない）。索引は [`screens.yml`](./screens.yml)。

### 3.1 `pack.json` / `mod.json`

```jsonc
{
  "schema_version": 1,               // manifest 自身の形式
  "id": "example_mod",               // 名前空間と同じ
  "name": "Example Mod",
  "version": "1.2.0",                // semver
  "mod_type": "hybrid",              // data / script / hybrid
  "entry": "index.js",               // script と hybrid で必須。data では書かない
  "game_compatibility": { "min": "0.1.0", "max_exclusive": "1.0.0" },  // ゲーム本体の版
  "api_compatibility": "^1.0.0",     // Mod API の版（こちらの `api: 1` と同じ意味）
  "depends": { "cubicworld": "*" },  // 依存（バージョン範囲は semver）
  "optional": ["other_mod"],
  "load_after": [],                  // 版に依存しない順序の制約
  "permissions": ["settings.define", "storage", "widget.register"],
  "assets": ["icon.png"]
}
```

- **ゲームの版と API の版は別々に判定する**（`game_compatibility` と `api_compatibility`）。片方だけ合っていても読み込まない。
- `depends` を満たせない Mod は**読み込まずに理由を出す**（他の Mod は動かす）。
- `load_after` は依存ではない順序の指定。同順位は ID の辞書順で決める（起動順が毎回同じになる）。
- 知らないフィールドは**拒否**する（書いたつもりの設定が黙って無視されない）。
- `permissions` は初回に一覧で承認を取る。**既定は拒否**（§10）。
### 3.2 パッケージの受け取り（安全な展開）

フォルダ（`File System Access API`）と ZIP の両方を受けるので、**ZIP の攻撃面を塞いでから**読みます
（受領仕様 GAME-MOD-SPEC-001 §5.5 から採用。評価は [`../research/modding-spec-review_RESEARCH.md`](../research/modding-spec-review_RESEARCH.md)）。

- 絶対パス・`..`・ドライブ文字・UNC パス・NUL・正規化後の重複パスを拒否する。
- シンボリックリンク・特殊ファイル・暗号化 ZIP を拒否する。
- 展開後のファイル数・1 ファイルのサイズ・合計・圧縮率に上限を設ける（初期値は下の表）。
- Manifest は読み込む前にサイズを検査する（不正な巨大 JSON で固まらないように）。
- 拡張子や MIME だけで安全と判断しない（中身の形式を見る）。
- SHA-256 は**破損検出**に使い、発行者の真正性の保証とは書かない。

| 項目 | 初期上限 | 出所 |
| :--- | :--- | :--- |
| Manifest | 64 KiB | 受領仕様 §5.5 |
| パッケージ（圧縮後） | 100 MiB | 同上 |
| 展開後合計 | 250 MiB | 同上 |
| ファイル数 | 2,000 | 同上 |
| 1 つの JSON | 2 MiB | 同上 |
| スクリプトのバンドル | 2 MiB | 同上 |

数値は実機で測って調整します（受領仕様も「実機試験で調整する」と書いている）。

## 4. 読み込みの順序とライフサイクル

```
スキャン → manifest 検証 → 依存グラフの解決 → ステージング登録 → コミット → ready
              │                  │                    │
              │                  └ 循環・不足は無効化    └ 失敗した Mod の登録だけ捨てる
              └ 依存なし・ID 重複は無効化
```

外から見える**状態**も持ちます（受領仕様 §6.1 の考え方を採用。段階はこちらの 4 つ）。

| 状態 | 意味 |
| :--- | :--- |
| `discovered` / `validating` / `validated` | 見つけた・検査中・検査済み |
| `waiting_permissions` | 権限の承認待ち |
| `enabled` | 動いている |
| `disabled` | 利用者が無効にした（登録は取り消し済み） |
| `failed` | 読み込みに失敗した（理由を Mod 画面に出す） |
| `quarantined` | 実行中に繰り返し失敗した（そのセッションでは再起動しない） |

| 段階 | 何ができるか |
| :--- | :--- |
| `load` | 状態を持たない準備。レジストリには触れない |
| `preInit` | **登録だけ**（設定・画面・キー・翻訳・ウィジェット） |
| `init` | 他の Mod の登録を読める。配線とイベント購読 |
| `ready` | アプリの起動後。ワールドや画面に触れる |

順序は `depends` のトポロジカルソート、同着は ID 順。**同じ入力なら毎回同じ順序**にします。

## 5. レジストリ

```ts
interface Registry<T> {
  register(id: string, value: T): Disposable; // 失敗した Mod の分はまとめて破棄される
  get(id: string): T | undefined;
  list(): ReadonlyArray<{ id: string; value: T; owner: string }>;
  replace(id: string, value: T): void;        // 差し替え（所有者の記録は残す）
  remove(id: string): void;
  tag(id: string, ...tags: string[]): void;   // "video", "accessibility" など
}
```

| レジストリ | 型 | 主な用途 |
| :--- | :--- | :--- |
| `settings` | `SettingDefinition` | 設定項目。画面の行はここから自動で作る |
| `screens` | `ScreenSpec` | 画面。要素の並び・スロット・開く先 |
| `widgets` | `WidgetFactory` | 行の部品（スライダー・トグル・選択肢・キー入力・ボタン。`role: "row"`）と、**画面まるごとの部品**（`role: "screen"`。§7.5） |
| `keybinds` | `KeybindDefinition` | キーの割り当てと競合の検出 |
| `i18n` | `TranslationTable` | 言語ごとの文言。共通文言は `cubicworld:common.*`、インラインのラベルは自動でキーになる（[`i18n.md`](./i18n.md)） |

## 6. イベント

| イベント | 種類 | 引数 | 使いどころ |
| :--- | :--- | :--- | :--- |
| `app:boot` | 発火 | — | 起動直後 |
| `app:ready` | 発火 | — | 画面を出せる状態になった |
| `screen:open` / `screen:close` | 発火 | `screenId` | 画面の出入り |
| `screen:layout` | 変換 | `ScreenSpec` → `ScreenSpec` | 要素の追加・並び替え・非表示 |
| `settings:define` | 変換 | `SettingDefinition` → `SettingDefinition` | 既定値や説明の調整 |
| `settings:changed` | 発火 | `{ id, value, previous }` | 値の反映 |
| `settings:render-row` | 変換 | `RowSpec` → `RowSpec` | 行の見た目だけ変える |
| `world:tick` | 発火 | `{ deltaMs }` | ゲームの更新（購読者がいなければ即 return） |
| `input:key` / `input:pointer` | 変換 | `InputEvent` → `InputEvent` | 入力の横取り・加工 |
| `storage:migrate` | 変換 | `{ from, to, data }` | 保存形式の移行 |

- **発火型**は戻り値を使わない（並列に呼ぶ。1 つ失敗しても他は動かす）。
- **変換型**は優先度の高い順に 1 本の鎖で呼ぶ。途中で例外が出たら**その Mod を無効化**し、
  鎖は**その手前の値**で続行する。

## 7. 画面のデータ形式（パックの YAML → `ScreenSpec` へコンパイル）

判断の理由は [ADR-0008](../adr/0008-pack-format-compiles-to-screen-spec.md)。**人が書く形式と実行時の形を分けます。**

画面の作り方は 3 つあり、どれも `screens` レジストリの同じ ID 空間に載ります
（[ADR-0011](../adr/0011-mods-provide-own-ui.md)）。

| 種類 | 何で作るか | 並び替えの対象 | 例 |
| :--- | :--- | :--- | :--- |
| **データ画面**（`kind: "data"`） | パックの YAML（この節） | なる（`LayoutOverride`） | コアの Options・映像設定 |
| **独自画面**（`kind: "custom"`） | Mod のコンポーネント（§7.5） | ならない | Sodium 型のレンダラ設定 |
| **差し替え** | 既存 ID の実体を `replace` する | 差し替え先の種類に従う | コアの映像設定を自前画面にする |

| 層 | 形式 | 誰が書くか | 実行時に使うか |
| :--- | :--- | :--- | :--- |
| **パック形式（正本）** | YAML（`content/screens/*.yml`） | コアも Mod も**これだけ**を書く | — |
| **実行時モデル** | `ScreenSpec`（下記） | 書かない（`compileScreen` が作る） | 使う |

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
      - { id: done, label: { en: "Done", ja: "完了" }, slot: footer, status: 実装 }
```

| キー | 値 | 既定 | 意味 |
| :--- | :--- | :--- | :--- |
| `id` / `name` / `when` | — | 必須 | 画面の ID・名前・入り方 |
| `columns` | `1` / `2` | `1` | 列数 |
| `fill` | `row` / `column` | `row` | 2 列の詰める向き（Options は `row`、タイトル画面は `column`） |
| `slot`（行・ボタン） | `top` / `main` / `footer` / `overlay-left` / `overlay-right` | `main` | 置き場所。`footer` は全幅・縦積み、`overlay-*` は角に浮くアイコン |
| `span`（行・ボタン） | `1`〜`columns` | `1` | 横に何列ぶん使うか（全幅は `span: 2`） |
| `sections[]` | `{ id, name, rows }` | — | 区切り（映像設定）。`section:<id>` スロット＝縦 1 列になり、`columns` を持てない |
| `layout` / `notes` / `verify` / `source` | — | — | **仕様メモと出典**。描画には使わない |

- 同じスロットの中は **`rows` が先、`buttons` が後**。
- 列の計算には **`status: 対象外` の要素も含める**（1 つ消しても他の要素がずれない）。
- **知らないキーはエラー**。書いたつもりの項目が黙って無視されないようにする。

### 7.2 実行時モデル（`compileScreen` が作る形）

```ts
interface ScreenSpec {
  id: string;                       // "cubicworld:options_video"
  kind: "buttons" | "list" | "custom";
  titleKey: string;                 // 翻訳キー
  slots: Record<string, SlotSpec>;  // "top", "main", "footer" …
  elements: ElementSpec[];          // 並び順が画面の順序
  widget?: string;                  // kind: "custom" のときの型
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
| `screens[].name` | `kind` | 既定は `"buttons"`。`sections` があれば `"list"` |
| `columns` / `fill` / `slot` / `span` | `slots` と `elements[].column` / `span` | 並び順と `fill` から列を**決定的に**計算する |
| `rows[]`（文字列） | `elements[]` | 設定 ID から `type` を引く。`slot: "main"` |
| `rows[]`（`{ id, slot }`） | `elements[]` | 指定したスロットに入れる |
| `sections[].rows` | `elements[]` | `slot: "section:<id>"`、1 列 |
| `buttons[]` | `elements[]` | `type: "button"`。`label` は `ElementSpec` の翻訳、`opens` は遷移先 |
| `layout` / `notes` / `verify` / `source` | — | 捨てる（開発用に `ScreenSpec.meta` へ写すだけ。描画には使わない） |

**不変条件**（変換器のテストで確かめる）:

1. 同じ入力からは毎回同じ `ScreenSpec` が出る（乱数・時刻・Map の反復順に依存しない）。
2. ID は保存される。`elements[].id` は重複しない。
3. `elements` の順はパックの並び（`rows` → `buttons`）と同じ相対順を保つ。
4. `column` は `0 <= column < columns`、`column + span <= columns`。
5. 知らないキーがあれば変換しない（例外）。半分だけ作った `ScreenSpec` を登録しない。

### 7.4 並びの上書き（データ画面の補助機能）

**データ画面の行を利用者が並べ替えるための機能**です。Mod の主な拡張手段ではありません
（Mod が画面を作るなら §7.5 の独自画面。独自画面には適用しません）。

- 利用者の並べ替えは `cubicworld:layout` に `LayoutOverride` として保存し（形は §9）、
  内蔵パックの既定より**利用者の設定を優先**する（Mod が既定を変えても利用者の変更は消さない）。
- 上書きは **`ScreenSpec` ではなくパック形式の並び**に対して行う（人が読める差分になる）。
- 画面の `spec` は 1 画面 1 ファイル（内蔵パックは `content/screens/*.yml` に分割して同梱している）。
- 配置の計算（`columns` / `fill` / `span`）はパック形式の情報だけで決まるので、上書きも同じ規則で再計算できる。

### 7.5 独自画面（`kind: "custom"`）— Sodium 型の UI

データ画面が「設定を並べる画面」の近道なのに対し、**独自画面は Mod が画面をまるごと作ります**
（[ADR-0011](../adr/0011-mods-provide-own-ui.md)）。

```js
export default function (ctx) {
  // 画面まるごとの部品を登録する（role: "screen"）
  ctx.registries.widgets.register("example_mod:renderer_settings", {
    role: "screen",
    mount: (props) => props.react.createElement(RendererSettings, props),
  })

  // 画面として登録する。入口は Options のボタンなどから opens で指す
  ctx.registries.screens.register("example_mod:renderer_settings", {
    kind: "custom",
    widget: "example_mod:renderer_settings",
    titleKey: "example_mod:screen.renderer_settings.title",
  })
}
```

- **既存の入口を壊さずに置き換える**: `ctx.registries.screens.replace("cubicworld:options_video", spec)`。
  Options の「Video Settings...」はそのままの ID を指し、実体だけが差し替わる。Mod を無効にすれば元の画面に戻る。
- **渡されるもの**（`ScreenProps`）: `id` / `params` / `close()` / `open()` / `t()` / `settings`（`get` `set` `watch` `batch`）/
  `storage(name)` / `ui`（共通部品。任意） / `react`（ホストの React） / `theme` / `log`。
  コアの内部モジュールは渡さない（[ADR-0007](../adr/0007-mod-ready-core.md) 決定 6）。
- **React はホストのもの**（`props.react`）を使う。Mod が自前で bundle するとフックの文脈が分かれて壊れる。
- **確定前の変更**は `settings.batch(fn)` で作る（Apply / Undo 用）。`batch` の外での `set` は即時に反映・保存される。
- **見た目の隔離**: `[data-mod="<modid>"]` の下に描き、CSS はその配下に限定する。テーマ（CSS 変数）は継承するが上書きはできない。
- **失敗しても落とさない**: 描画中の例外はエラーバウンダリが受け止め、「この画面は表示できません（Mod 名）」と戻るボタンを出す。
  同時にその Mod を無効化し、ログに残す（§11）。
- **権限**: 独自画面の登録は `ui.custom`、既存画面の差し替えは `screen.replace`（**既定は拒否**）、
  コアの設定の書き換えは `settings.write`（§10）。

## 8. 設定の定義

```ts
interface SettingDefinition {
  id: string;                       // "cubicworld:graphics.fov"
  label: { en: string; ja: string }; // 翻訳キーでもよい
  type: "bool" | "int" | "float" | "enum" | "keys";
  default: unknown;
  min?: number; max?: number; step?: number;
  values?: ReadonlyArray<string>;   // type: "enum"
  unit?: string;
  section?: string;                 // 画面の区切り（"display" など）
  status: "実装" | "保留" | "対象外";
  apply?: string;                   // ゲームへの効かせ方（説明）
  modifiableBy?: "user" | "mod" | "both"; // Mod が既定値を変えられるか
}
```

- `content/settings/*.yml` の全項目はこの型に**そのまま写せる**（実装時に変換する）。
- `status` が `保留` の行は無効表示にし、理由を添える（ADR-0006）。
- Mod が既定値を変えるには `settings.override` の権限と利用者の承認が要る。

## 9. 保存

- キーは `<namespace>:<ストア>`（[ADR-0009](../adr/0009-storage-keys-and-versioning.md)）。コアは `cubicworld:settings`（設定）と
  `cubicworld:layout`（並びの上書き）の 2 つ。Mod は自分のデータを分けたいときだけ `<modid>:<ストア>` を持つ。
- **版はキー名に入れない**。JSON の `version`（整数）で持ち、上げるときは `storage:migrate` で移す。
- **知らない ID も保存時に残す**（Mod を外して入れ直しても値が戻る）。
- 読めない ID は既定値で埋め、`settings:unknown` として 1 回だけ警告する。
- 保存できない環境（プライベートモード・容量超過）ではメモリで動かし、画面に 1 回だけ知らせる。

## 10. 権限と信頼

**既定はすべて拒否**（受領仕様 §8.1 の考え方を採用）。`mod.json` の `permissions` は**要求**であり、
利用者が承認したものだけが有効になります。未知の権限名は拒否して警告します。ワイルドカードはありません。

| 権限 | いつ要るか | 既定 |
| :--- | :--- | :--- |
| `settings.define` | 設定項目を足す | 拒否（承認画面で許可） |
| `settings.override` | 既存の既定値を変える | 拒否（承認画面で許可） |
| `widget.register` | 行の見た目を足す | 拒否（承認画面で許可） |
| `ui.custom` | 独自画面（`kind: "custom"`）を登録する | 拒否（承認画面で許可） |
| `screen.replace` | 既存の画面 ID を差し替える | 拒否（承認画面で許可） |
| `settings.write` | コアの設定値を書き換える | 拒否（承認画面で許可） |
| `storage` | 自分のストアを持つ | 拒否（承認画面で許可） |
| `network` | 外部と通信する | 拒否（許可の口を作らない） |
| `files` | ファイルを読む・書く | 拒否（許可の口を作らない） |

同一オリジンで、利用者が**明示的に入れた** Mod だけを動かします（[ADR-0007](../adr/0007-mod-ready-core.md) 決定 9）。
つまり権限は**防御ではなく事故防止**です。権限画面では「何ができるか」を利用者向けの言葉で書き、
「安全になる」と誤解させない文言にします（[ADR-0012](../adr/0012-two-tier-mod-trust.md) の Risks）。

## 11. 失敗したとき

- manifest が壊れている / 依存が無い / ID が重複 → **その Mod だけ無効**、理由を一覧に出す。
- `preInit` で例外 → **その Mod の登録を全部捨てる**（半端な状態を残さない）。
- 実行中に例外 → その Mod を無効化し、画面は**その Mod を除いた状態**で組み直す。
- **独自画面の描画中に例外** → エラーバウンダリが受け止め、その画面をマウント解除して
  「この画面は表示できません（Mod 名）」と元の画面へ戻るボタンを出す（アプリは落とさない）。
- どの場合も**アプリは落とさない**。エラーは Mod 画面とコンソールに出す。
- 失敗の理由は**決まった語彙**で出す（受領仕様 §9.2 から採用）。
  `PERMISSION_DENIED` / `INVALID_ARGUMENT` / `NOT_FOUND` / `CONFLICT` / `DEPENDENCY_MISSING` /
  `API_VERSION_MISMATCH` / `RATE_LIMITED` / `REQUEST_TIMEOUT` / `MOD_UNLOADED` / `RUNTIME_TERMINATED` / `INTERNAL_ERROR`。
  エラー文に内部パスや秘密情報を入れない（開発モードでは追加の診断を出してよい）。

## 12. API のバージョン

- `api: 1` から始める。追加は後方互換（フィールドの追加・イベントの追加）。
- 壊す変更は `api: 2` を**並置**し、`1` を 1 世代サポートする（両方の `ModContext` を出す）。
- Mod 側は `"api": 1` を宣言し、`2` しか無いときは「対応していない」と一覧に出す。

## 13. 開発の流れ

1. フォルダ（`pack.json` か `mod.json` ＋ データ／`index.js`）を作る。
2. アプリの「Mod」画面から**フォルダを選んで読み込む**（`File System Access API`。使えない環境では ZIP）。
3. 開発モードでは**保存のたびに再読み込み**し、変更を即座に反映する。
4. エラーは Mod 画面の「ログ」に出す。スタックトレースには**どの Mod が原因か**を必ず付ける。

リポジトリを調べるときは `/tmp` にクローンして中身を確認する（利用者の指示・2026-11-30）。

## 14. 例

### 14.1 設定を 1 つ足す（Mod）

```js
export default function (ctx) {
  ctx.registries.settings.register("example_mod:gamma_boost", {
    label: { en: "Gamma Boost", ja: "ガンマの補正" },
    type: "float", min: 0, max: 2, step: 0.05, default: 1,
    section: "display", status: "実装",
  });
  ctx.events.on("settings:changed", ({ id, value }) => {
    if (id === "example_mod:gamma_boost") ctx.log.info("gamma", value);
  });
}
```

### 14.2 並びを変える（パックだけ）

```jsonc
// pack.json
{ "id": "example_pack", "name": "Video tweaks", "version": "1.0.0", "api": 1 }
```

```jsonc
// layout/video.json — 変換器ではなく「既定の上書き」として置く
{ "screen": "cubicworld:options_video",
  "move": { "from": "cubicworld:graphics.chunkFade", "to": "cubicworld:graphics.attackIndicator", "position": "after" } }
```

### 14.3 行の見た目を変える（変換器）

```js
ctx.events.transform("settings:render-row", (row) => {
  if (row.id !== "cubicworld:graphics.fov") return row;
  return { ...row, help: "視野角（度）" };
}, { priority: 10 });
```

## 15. やらないこと（今回の範囲外）

- レンダラ（Babylon.js の描画パイプライン）の差し替え
- 専用サーバー・マルチプレイの同期
- 未信頼パックのサンドボックス実行（Worker + QuickJS WASM）。**v1 では作らない**が、
  第 2 層として T20 で扱う（設計の出発点は受領仕様 GAME-MOD-SPEC-001。[ADR-0012](../adr/0012-two-tier-mod-trust.md)）
- バイトコードや関数の書き換え（Mixin 相当）— 変換器・データ・**レジストリの `replace`** で代替する
  （Sodium は Mixin で「Video Settings」の遷移先を差し替えているが、本設計では `screens.replace` で同じことをする）

必要になった時点で新しい ADR を足します（[ADR-0007](../adr/0007-mod-ready-core.md) 決定 10）。

## 16. コアを書く人のチェックリスト

- [ ] データ画面を**直接 JSX で書いていない**（パックの YAML に書き、`compileScreen` に `ScreenSpec` を作らせている。
  画面まるごとの独自 UI は `kind: "custom"` として登録する）
- [ ] 画面の配置を**変換器の特例で解決していない**（`columns` / `fill` / `slot` / `span` で表している）
- [ ] 設定を**画面のコードに直書きしていない**（`SettingDefinition` から作っている）
- [ ] コア専用の分岐（`if (id === "cubicworld:...")`）を**画面側に書いていない**
- [ ] ID は名前空間付きで、**公開した ID を変えていない**
- [ ] 新しい拡張点を足したら、**この文書と API のバージョン**を同じ変更で更新した
- [ ] 文言を**コードに直書きしていない**（パックのインラインか `i18n` のキー。[`i18n.md`](./i18n.md)）
- [ ] 独自画面（`kind: "custom"`）で **`props.react` を使い**、自前の React を持ち込んでいない
- [ ] 独自画面を**エラーバウンダリで包んでいる**（描画中の例外でアプリを落とさない）
- [ ] 保存は名前空間付きで、**知らない ID を捨てていない**

## 17. 受領仕様（GAME-MOD-SPEC-001）との関係

利用者が作成した Mod システム仕様（`docs/uploads/threejs_modding_spec.md`）と突き合わせた結果です。
判断は [ADR-0012](../adr/0012-two-tier-mod-trust.md)、詳細な採否は [`../research/modding-spec-review_RESEARCH.md`](../research/modding-spec-review_RESEARCH.md)。

| 論点 | 受領仕様 | こちら |
| :--- | :--- | :--- |
| 3D | Three.js | **Babylon.js**（方針だけ採用） |
| 信頼モデル | すべて未信頼（Worker + QuickJS） | **2 層**。v1 は信頼済み Mod（第 1 層）、未信頼パックは第 2 層（T20） |
| Mod の UI | 宣言型のみ（DOM・CSS 禁止） | **独自 UI を許可**（第 1 層。[ADR-0011](../adr/0011-mods-provide-own-ui.md)） |
| 既存画面の差し替え | 禁止（Override API 待ち） | `screen.replace`（既定拒否・承認制）で許可 |
| Manifest の互換性 | `schema_version` / `game_compatibility` / `api_compatibility` / `load_after` | **採用**（§3.1） |
| パッケージの安全性 | ZIP のパス検査・上限 | **採用**（§3.2） |
| 権限 | 既定拒否・ワイルドカードなし | **採用**（§10） |
| 状態と隔離 | 13 状態・`quarantined` | **採用**（§4・§11） |
| レート制限 | 数値の初期値 | **採用**（第 2 層の実装時。第 1 層は目安） |
| 保存 | IndexedDB | `localStorage`（[ADR-0009](../adr/0009-storage-keys-and-versioning.md)）。増えたら移す |
| SDK / CLI | `@game/mod-sdk` / `@game/mod-cli` | 保留（第 2 層と同じ時期） |
