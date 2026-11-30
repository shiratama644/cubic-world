# 設定（設定ストア）

> ゲーム全体の設定の**正本**です。項目・型・既定値・効かせ方をここに書き、実装はこの表に従います。
> なぜこの順序で作るのかは [ADR-0005](../adr/0005-settings-and-menu-before-game.md)、
> 進捗は [`../task-list.md`](../task-list.md)（T1〜T3）に置きます。
> 状態は `未着手` / `有効`（効き目を確認済み）/ `暫定`（効くが本実装で置き換える）/ `未対応`（UI に出すが無効）です。

## 1. 位置づけ

設定は**1 つのストア**に集約します。書くのは Esc メニューだけ、読むのはゲームループと変換層です。

```
Esc メニュー ──書く──▶ 設定ストア ──読む──▶ ゲーム（カメラ・プレイヤー・霧）
                              └────読む──▶ 変換層（カーソル・キーバインド）※T13
```

- 設定値をコードに直書きしない（[ADR-0005](../adr/0005-settings-and-menu-before-game.md) 決定 2）。
- エンジンの値へ変換するのは**1 か所だけ**（例: 視野の度数 → `camera.fov` のラジアン）。
- 画面コントロール（`sandbox/controlmap.html`）のマップは、このストアとは別の持ち物です（T13 で接続）。

## 2. 保存

| 項目 | 内容 |
| :--- | :--- |
| 保存先 | ブラウザの `localStorage`。キーは `cubic-world.settings.v1` |
| 形式 | JSON 1 個。トップレベルに `version` を持つ |
| 欠けた項目 | **既定値で埋める**（項目を足しても古い保存が壊れない） |
| 範囲外の値 | **範囲に丸める**（`fov: 500` は 110 として読み込む） |
| 未知の `version` | 読み込まずに既定値を使い、保存は上書きしない（新しい版のデータを壊さない） |
| 壊れた JSON | 既定値を使い、壊れた値は破棄する。エラーはコンソールに 1 行だけ出す |
| 保存の契機 | 値が変わった時点（スライダーは離したとき・確定したとき） |

## 3. 型

```ts
type SettingsVersion = 1;

type Settings = {
  version: SettingsVersion;
  graphics: GraphicsSettings;
  controls: ControlsSettings;
};

type GraphicsSettings = {
  fov: number;            // 30〜110（度）。既定 70
  renderDistance: number; // 4〜16（チャンク相当）。既定 8
};

type ControlsSettings = {
  sensitivity: number;    // 0〜200（%）。既定 100
  invertY: boolean;       // 既定 false
  showCursor: boolean;    // 既定 false（メニュー中のカーソルの動かし方）
  keybinds: Record<ActionId, string[]>;
};

type ActionId =
  | "forward" | "back" | "left" | "right"
  | "jump" | "sneak" | "sprint"
  | "inventory" | "chat" | "menu" | "hud";

type StoredKey = string; // KeyboardEvent.code（"KeyW" / "ShiftLeft"）または MOUSE_LEFT など
```

- キーは**`KeyboardEvent.code`** で持ちます（配列に依存しない）。左右の修飾キーは別の値です
  （`ShiftLeft` と `ShiftRight`）。表示名への変換は UI 側で 1 回だけ行います。
- マウス・ホイールの語彙は [`input.md`](./input.md) §4 と同じ `MOUSE_LEFT` / `MOUSE_RIGHT` /
  `MOUSE_MIDDLE` / `WHEEL_UP` / `WHEEL_DOWN` を使います。
- 1 アクション = 1 キーの配列（多くても数個）。画面コントロールの**コンボ**は変換層側の持ち物で、
  T13 でアクションへ読み替えます（Minecraft も 1 アクション 1 キー）。

## 4. 項目（タブごと）

### 4.1 描画タブ（T2）

| 項目 | 型 | 既定 | 範囲 | 効く先 | 状態 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 視野 | `number`（度） | 70 | 30〜110 | `camera.fov`（`fov * Math.PI / 180`） | 有効 |
| 描画距離 | `number` | 8 | 4〜16 | スタブでは地面グリッドの半径と霧の距離。本実装ではチャンクの読み込み半径 | 暫定 |

### 4.2 操作タブ（T2）

| 項目 | 型 | 既定 | 範囲 | 効く先 | 状態 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| マウス感度 | `number`（%） | 100 | 0〜200 | ポインタの移動量 → カメラ回転の係数（`値 / 100`） | 有効 |
| 視点の上下反転 | `boolean` | false | — | カメラ回転の縦方向の符号 | 有効 |
| カーソルを表示する | `boolean` | false | — | メニュー中のカーソルの動かし方（[`input.md`](./input.md) §5） | 未対応（T13） |

### 4.3 カスタマイズタブ（T3）

Minecraft Java Edition の既定操作（[調査](../research/minecraft-controls_RESEARCH.md)）に合わせます。

| アクション | 表示名 | 既定 | 変更 | 状態 |
| :--- | :--- | :--- | :--- | :--- |
| `forward` | 前進 | `KeyW` | 可 | 未着手 |
| `back` | 後退 | `KeyS` | 可 | 未着手 |
| `left` | 左移動 | `KeyA` | 可 | 未着手 |
| `right` | 右移動 | `KeyD` | 可 | 未着手 |
| `jump` | ジャンプ | `Space` | 可 | 未着手 |
| `sneak` | スニーク | `ShiftLeft` | 可 | 未着手 |
| `sprint` | スプリント | `ControlLeft` | 可 | 未着手 |
| `inventory` | インベントリ | `KeyE` | 可 | 未着手 |
| `chat` | チャット | `KeyT` | 可 | 未着手 |
| `hud` | HUD の表示切替 | `KeyF1` | 可 | 未着手 |
| `menu` | メニュー | `Escape` | **不可** | 未着手 |

- 攻撃・使用・ブロック選択（左・右・中クリック）は Minecraft でも変更できません。
  キーバインドではなく、変換層の特殊ボタンとして [`input.md`](./input.md) §4 に従います。
- `menu`（`Esc`）はメニューを閉じる役割を兼ねるため変更不可にします。
- 同じキーを 2 つのアクションに割り当てられません（重複は拒否して元の値に戻す）。

## 5. テスト

| 対象 | 方法 | 確かめること |
| :--- | :--- | :--- |
| ストア | happy-dom（canvas 不要） | 既定値・保存と読込・欠けた項目の補完・範囲の丸め・壊れた JSON・未知の `version` |
| Esc メニュー | happy-dom | 開閉、タブの切替、スライダーの変更がストアに届く、未対応項目が無効になっている |
| 効き目 | happy-dom と Chromium のスクリーンショット | 視野・描画距離・感度・上下反転を変えると、スタブシーンの見え方が変わる |

「押せるのに何も起きない」状態を作らないため、**未対応の項目は `disabled` にし、理由を添えて表示**します。

## 6. 未確定

- メニューの開き方（`pointerlockchange` を主経路にできるか）は T2 の実機確認で決めます。
- 描画距離の単位（チャンク相当か、霧の距離か）はワールド生成の実装時に確定します。
- キーバインドのコンボ（変換層）との接続方法は T13 で決めます。
