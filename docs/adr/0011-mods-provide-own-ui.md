# ADR-0011: Mod は独自の UI（画面まるごと）を登録・差し替えできるようにする

**Date**: 2026-11-30
**Status**: accepted
**Deciders**: 利用者・Agent
**Related**: [ADR-0007](./0007-mod-ready-core.md)（決定 3・6）、[ADR-0008](./0008-pack-format-compiles-to-screen-spec.md)（データ駆動の画面）、[ADR-0010](./0010-i18n-inline-labels-with-registry.md)（文言）

## Context

利用者から、Mod に求めるものの**中心が違っていた**という指摘がありました。

> そもそも、Mod は行を並び替えたりするとかじゃなくて Sodium のように独自の UI も提供できるようにしたいということ。

[ADR-0007](./0007-mod-ready-core.md) と [`mods.md`](../arch/mods.md) は、Mod の画面拡張を
**「データ（`ScreenSpec`）の要素を足す・並べ替える」**という形で書いていました。並べ替え（`LayoutOverride`）を
中心に据えていたのは**的外れ**で、本当に欲しいのは **Mod が自分で画面を作れること**です。

参考として Sodium（`CaffeineMC/sodium`、2026-11-30 にソースを確認）を見ると、やっていることは次のとおりです。

| Sodium がしていること | 実装 |
| :--- | :--- |
| **バニラの「Video Settings」の遷移先を差し替える** | `OptionsScreen` に Mixin し、ボタンの戻り値を自前の `VideoSettingsScreen` にする |
| **画面まるごとを自前で描く** | `Screen` を継承した独自画面（`VideoSettingsScreen`）。見出しは "Sodium Renderer Settings" |
| **独自のウィジェット群を持つ** | ページ一覧・検索欄・オプション一覧・スクロールバー・ボタン・リセット・ツールチップ・確認ダイアログ |
| **独自の設定モデルを持つ** | 自前の `Option` / `OptionPage` / `Page` 構造。バニラの行の型は使っていない |
| **確定前の変更を持つ** | Apply / Undo / Close（保留中の変更があるかを自分で持つ） |

つまり Mod に必要なのは、**ホストの行の型に従うことではなく、画面を自由に作り、既存の入口から開けること**です。
この設計がないと、あとから「Sodium のような Mod」を載せる時点でコアの画面機構を作り直すことになります。

## Decision

1. **画面には 3 つの作り方がある。** どれも `screens` レジストリに載り、同じ `id` 空間を共有する。

   | 種類 | 何で作るか | 並び替え（`LayoutOverride`） | 例 |
   | :--- | :--- | :--- | :--- |
   | **データ画面**（`kind: "data"`） | パックの YAML → `compileScreen`（[ADR-0008](./0008-pack-format-compiles-to-screen-spec.md)） | **できる**（行の並べ替え・非表示） | コアの Options・映像設定 |
   | **独自画面**（`kind: "custom"`） | Mod が**コンポーネント**を登録する | できない（画面が自分で並べる） | Sodium 型のレンダラ設定画面 |
   | **差し替え**（`replace`） | 既存 ID の実体を差し替える。差し替え先は上のどちらでもよい | 差し替え先の種類に従う | 「Video Settings」を自前画面にする |

2. **独自画面は `screens.register(id, { kind: "custom", widget })` で登録する。**
   `widget` は `widgets` レジストリに登録した**画面コンポーネント**を指す。データ画面の行に使う小さな部品
   （スライダー等）と同じレジストリに置くが、`role: "screen"` と `role: "row"` で区別する。

3. **既存の入口は壊さない。** Sodium は「Video Settings ボタンの遷移先」を変えるだけで、Options の並びは変えない。
   本設計でも入口（`opens` の参照先 ID）はそのままに、**ID の実体だけを差し替える**。
   利用者は Mod 画面で Mod を無効にすれば**元の画面に戻る**（データ画面が残っているため）。

4. **独自画面に渡すもの（`ScreenProps`）。** コアの内部モジュールは渡さない（[ADR-0007](./0007-mod-ready-core.md) 決定 6）。

   ```ts
   interface ScreenProps {
     id: string;                       // "example_mod:renderer_settings"
     params: unknown;                  // open(id, params) で渡された値
     close(result?: unknown): void;    // 1 つ前の画面へ戻る
     open(id: string, params?: unknown): void;
     t(key: string, vars?: Record<string, unknown>): string;   // ADR-0010 の解決器
     settings: {                       // コアの設定（読み書き）
       get(id: string): unknown;
       set(id: string, value: unknown): void;
       watch(id: string, fn: (value: unknown) => void): () => void;
       batch(fn: () => void): { apply(): void; revert(): void };  // 確定前の変更（Apply / Undo）
     };
     storage(name: string): { get<T>(): T | undefined; set<T>(value: T): void };  // <modid>:<name>
     ui: { Button: …, Slider: …, Toggle: …, Select: …, Section: …, List: … };    // 任意で使う共通部品
     react: typeof React;              // ホストの React（二重ロード禁止）
     theme: Theme;                     // CSS 変数（色・余白）を読むための値
     log: Logger;
   }
   ```

5. **React はホストのものを使う。** Mod が自前で React を bundle すると、フックの文脈が分かれて壊れる。
   `ctx.react`（トップレベルでは `screen.react`）を必ず使う。ビルド時は `react` を external にする。

6. **見た目の隔離。** Mod の画面は `[data-mod="<modid>"]` の下に描き、Mod の CSS はその配下に限定する。
   色・余白はホストの CSS 変数（`theme`）を継承し、**Mod がテーマを上書きすることはできない**（コアの見た目が壊れない）。
   Shadow DOM は使わない（テーマ変数とフォーカス管理が分断されるため）。

7. **失敗しても落とさない。** 独自画面が描画中に例外を投げたら、**エラーバウンダリ**が受け止め、
   「この画面は表示できません（Mod 名）」と元の画面へ戻るボタンを出す。同時にその Mod を無効化し、
   原因を Mod 画面のログに残す（[ADR-0007](./0007-mod-ready-core.md) 決定 5・`mods.md` §11）。

8. **権限を分ける。** 独自画面を出すこと自体と、コアの設定を書き換えることを分ける。

   | 権限 | いつ要るか | 既定 |
   | :--- | :--- | :--- |
   | `ui.custom` | 独自画面（`kind: "custom"`）を登録する | 許可（承認画面で確認） |
   | `screen.replace` | 既存の画面 ID を差し替える | **拒否**（明示承認） |
   | `settings.write` | コアの設定値を書き換える（`ctx.settings.set`） | 許可（承認画面で確認） |

9. **並び替え（`LayoutOverride`）は補助機能に位置づけ直す。** データ画面の行を利用者が並べ替えるための
   もので、**Mod の主な拡張手段ではない**。独自画面には適用しない（その画面が自分で並べる）。

## Alternatives Considered

### Alternative 1: データ駆動（行の追加・並べ替え）だけで済ませる

**却下**。Sodium 型の画面（独自のツールバー・検索・ページ・ツリー表示・プレビュー）は
「行のリスト」では表現できない。無理に表現すると `ScreenSpec` が UI フレームワークになり、
データ形式が読めなくなる（[ADR-0008](./0008-pack-format-compiles-to-screen-spec.md) の利点を失う）。

### Alternative 2: iframe / Web Component で Mod の画面を隔離する

**却下（今は）**。`ctx.settings` のようなホストの API を渡すのに `postMessage` の橋が必要になり、
同期の設定読み書き・テーマ・フォーカス管理が複雑になる。Mod は利用者が明示的に入れた信頼済みコード
（[ADR-0007](./0007-mod-ready-core.md) 決定 9）なので、同一オリジンで直接呼ぶ。

### Alternative 3: 画面の差し替えを禁止し、追加だけ許す

**却下**。Sodium の価値は「既存の Video Settings を置き換える」ことにある。追加だけだと、
利用者は 2 つの映像設定画面を持つことになり、どちらが効くのか分からなくなる。

## Consequences

### Positive

- Sodium 型の Mod（独自 UI・独自設定モデル・Apply/Undo）が、コアの作り直しなしに載る。
- 既存の入口（`opens`）を変えないので、無効化すれば元の画面に戻る（利用者が壊れた状態から戻せる）。
- データ画面と独自画面が同じ `id` 空間にあるため、Mod が「自分の設定画面を足す」も「コアの画面を置き換える」も同じ API で書ける。

### Negative

- 画面の描画コードがコアと Mod の両方に存在するため、**見た目の一貫性は Mod の裁量**になる。
  → `ctx.ui` の共通部品とテーマ変数を用意し、使うことを推奨（強制はしない）。
- テストが難しくなる（Mod の画面はコアのテストで描けない）。→ コアは**マウント・差し替え・失敗時の復帰**だけをテストする。

### Risks

- **API が痩せすぎる**: `ctx.settings.batch` のような「確定前の変更」が無いと Apply/Undo が作れない。→ 最初から入れる。
- **Mod 同士の衝突**: 2 つの Mod が同じ ID を差し替える。→ 後から読み込まれたものを優先し、Mod 画面に「どれが勝っているか」を出す。
- **性能**: 独自画面が毎フレーム重い処理をする。→ 描画は画面が開いている間だけ。`world:tick` の購読は画面外でも続く点を `mods.md` に明記する。

## Related

- 仕様: [`../arch/mods.md`](../arch/mods.md) §7.5・§10・§11
- データ画面の形式: [`../arch/mods.md`](../arch/mods.md) §7.1〜7.3、[ADR-0008](./0008-pack-format-compiles-to-screen-spec.md)
- 文言: [`../arch/i18n.md`](../arch/i18n.md)
- タスク: [`../task-list.md`](../task-list.md) の T18・T19
