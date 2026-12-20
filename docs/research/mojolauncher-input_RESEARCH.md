# MojoLauncher の入力変換層 調査（ソース全読）

画面コントロールを「キーボード・マウスへの変換」として作るため、MojoLauncher の入力変換層を
**リポジトリを展開してソースを読み**、挙動を数値まで確定させた記録です。
結論は [ADR-0004](../adr/0004-mojolauncher-input-layer-as-reference.md) で採用し、
仕様は [`../arch/input.md`](../arch/input.md) に反映済みです。実装は T12（未着手）。

## 1. 目的

- 現行仕様（Cursor / Direct を利用者が選ぶ）を、実際に動いている実装と突き合わせる
- 変換層の**状態・しきい値・順序**を、推測ではなくソースの値で確定する
- このゲームで再現する範囲と、再現しない範囲を切り分ける

## 2. 調べ方

| 項目 | 内容 |
| :--- | :--- |
| 対象 | `https://github.com/MojoLauncher/MojoLauncher`（既定ブランチ `v3_openjdk`） |
| コミット | `510e12ee6825c77f6db61b8d3025841ef7b6c1e9`（2026-11-27, "Upd[strings]: Update Hindi translations (#419)"） |
| 確認日 | 2026-11-28 |
| 取得方法 | `git clone --depth 1 --filter=blob:none --sparse` → `git sparse-checkout set app_mojo/src/main/java app_mojo/src/main/assets app_mojo/src/main/res/values`（展開後 4.1MB） |
| 読んだ範囲 | `input/` 全 47 ファイル、`game/` 6 ファイル、`CallbackBridge.java`、`prefs/LauncherPreferences.java`、`assets/default.json`、`AGENTS.md` |
| ライセンス | **LGPL-3.0**（リポジトリの `LICENSE` を確認。前回 GPLv3 と書いたのは誤り） |
| 制約 | 同リポジトリの `AGENTS.md` は LLM による push・コードのコントリビュート・ブランディング変更を禁じている。**読むだけ**にした（書き込み・PR なし） |

数値はすべてソース上の定数・既定値です。推測には「推測」と明記します。

## 3. 構成（実ファイル）

`app_mojo/src/main/java/git/artdeell/mojo/` 配下。行数は実測。

| パッケージ | ファイル（行数） | 責務 |
| :--- | :--- | :--- |
| `input/` | `ControlData`(310), `ControlLayout`(716), `CustomControls`(79), `LayoutConverter`(371), `LayoutSanitizer`(53), `LayoutBitmaps`(145), `ControlDrawerData`(81), `ControlJoystickData`(22), `ControlButtonMenuListener`(5), `EditorExitable`(5) | データ・配置・保存・移行 |
| `input/buttons/` | `ControlInterface`(415), `ControlButton`(269), `ControlDrawer`(208), `ControlSubButton`(96), `ControlJoystick`(174), `BackgroundTint`(43) | 画面の部品と入力の発生源 |
| `input/gamepad/` | `Gamepad`(421), `GamepadMap`(190), `GamepadMapperAdapter`(338), `GamepadJoystick`(86), `GamepadMapStore`(60) ほか 5 | 実機コントローラの割り当て |
| `input/handleview/` | `EditControlSideDialog`(582), `ActionRow`(140), `ControlHandleView`(96) ほか 3 | エディタ UI（長押しで編集・ドラッグで移動・吸着） |
| `input/mouse/` | `TapDetector`(129), `AndroidPointerCapture`(171), `GyroControl`(258), `HotbarView`(172), `LeftClickGesture`(64), `RightClickGesture`(51), `PointerTracker`(43), `Scroller`(43), `ValidatorGesture`(74), `DistanceGesture`(35), `DropGesture`(37), `AbstractTouchpad`(39), `CursorContainer`(39) | タッチ → 視点・クリック・スクロール |
| `input/keyboard/` | `TouchCharInput`(177) | ソフトキーボードの文字をゲームへ送る |
| `game/` | `GameView`(384), `InGameEventProcessor`(70), `InGUIEventProcessor`(119), `TouchEventProcessor`(41), `GameActivity`(595), `GameCursorView`(82) | 画面と入力プロセッサの差し替え |

## 4. データモデル

### 4.1 ボタン 1 個（`ControlData`）

| フィールド | 型・既定 | 意味 |
| :--- | :--- | :--- |
| `keycodes` | `int[4]`（不足は `KEYCODE_UNKNOWN=0` で埋める） | 正＝キー、負＝特殊キー。**押下は先頭から、解放も同じ順** |
| `dynamicX` / `dynamicY` | 式の文字列 | 位置。`${screen_width}` などの変数を後から埋める（§7） |
| `width` / `height` | dp（JSON には dp で保存） | 寸法。表示時に `PREF_BUTTONSIZE` を掛ける |
| `isToggle` | false | 押すたび ON/OFF。ON の間はキーを押しっぱなし |
| `isSwipeable` | false | 指が領域に入ったら押下・出たら解放（指を滑らせて複数ボタンを渡れる） |
| `passThruEnabled` | false | MOVE / UP / CANCEL を**ゲーム画面にも渡す**（視点操作と同時押し） |
| `displayInGame` / `displayInMenu` | true / true | grab 状態による表示切替 |
| `bitmapTag` | null | 背景画像のキー（画像は別ストア。§8） |
| `opacity` / `bgColor` / `strokeColor` / `strokeWidth`(dp) / `cornerRadius`(0–100%) | 1 / `0x4D000000` / `0xFFFFFFFF` / 0 / 0 | 見た目 |
| `name` | — | 表示文字 |

`cornerRadius` は **短辺の半分に対する %**（100% で円）。`strokeWidth` は dp。

### 4.2 特殊キー（負の値）

| 値 | 名前 | 動作 |
| ---: | :--- | :--- |
| -1 | `SPECIALBTN_KEYBOARD` | ソフトキーボードを開閉 |
| -2 | `SPECIALBTN_TOGGLECTRL` | コントロール全体の表示切替（GUI トグル） |
| -3 | `SPECIALBTN_MOUSEPRI` | 左ボタン（押下・解放） |
| -4 | `SPECIALBTN_MOUSESEC` | 右ボタン |
| -5 | `SPECIALBTN_VIRTUALMOUSE` | 仮想マウス（タッチパッド）の ON/OFF。**grab 中は無効** |
| -6 | `SPECIALBTN_MOUSEMID` | 中ボタン |
| -7 | `SPECIALBTN_SCROLLUP` | ホイール上（**離した瞬間に 1 段**） |
| -8 | `SPECIALBTN_SCROLLDOWN` | ホイール下（同上） |
| -9 | `SPECIALBTN_MENU` | アプリのメニュー |
| -10 | `SPECIALBTN_KEYBOARDPAN` | キーボードを開き、画面を押し上げる |

`isHideable` は「GUI トグルで隠してよいか」。特殊キー -2 と -5 を持つボタンは自動で `false` になる
（隠すと戻せなくなるため）。

### 4.3 修飾キーは「ボタン」ではなく「状態」

- `CallbackBridge` が `holdingShift` / `holdingCtrl` / `holdingAlt` / `holdingCapslock` / `holdingNumlock` を持つ
- キーを送る前に `setModifiers(keycode, isDown)` でこの状態を更新し、`getCurrentMods()` のビットマスクを
  **すべてのキー・マウスイベントに付ける**
- つまり「Shift を押しながらクリック」は、Shift のボタンを押しっぱなしにすれば自動で成立する
- 物理キーボードの入力も同じ状態を更新する（`setModifiers(KeyEvent)`）

### 4.4 ドロワー（`ControlDrawerData`）

| 項目 | 内容 |
| :--- | :--- |
| 動作 | **タップで開閉するトグル**（`ACTION_UP` で `switchButtonVisibility()`）。押している間だけ開く方式ではない |
| `orientation` | `DOWN` / `LEFT` / `UP` / `RIGHT` / **`FREE`** |
| 子の配置 | `FREE` 以外は親から `width + 2dp` ずつずらして自動整列し、**子の寸法は親と同じ**に強制される。`FREE` のときだけ子が個別の位置・寸法を持つ |
| 子の入力 | 子は普通のボタンとしてキーを送る（ドロワー自体はキーを送らない） |
| エディタ | `FREE` 以外の子はドラッグで動かせない（親に追従） |

### 4.5 ジョイスティック（`ControlJoystickData`）

| 項目 | 内容 |
| :--- | :--- |
| 方向のキー | **W / D / S / A 固定**（`mDirectionForward` 等の定数）。変更不可 |
| 前方ロック | `forwardLock` 有効時のみ、**前方 60dp** のゾーンで `Ctrl`（`KEYCODE_CTRL_LEFT`）を押す |
| デッドゾーン | `setDeadzone(35)`（35%） |
| 量子化 | `(angle + 22.5) / 45 % 8` の 8 方向。斜めは 2 キー同時押し |
| 送信 | 方向が**変わった瞬間だけ**「旧方向を解放 → 新方向を押下」。同じ方向の間は送らない |
| 中心 | `absolute` が true なら触れた点を中心にする（`setFixedCenter`） |
| 復帰 | `setAutoReCenterButton(true)`（指を離すと中心へ戻る） |
| スワイプ | 対象外（`handlePressed` / `handleReleased` は空実装） |

> 注意（再現時の落とし穴）: 斜めに切り替わるたび「旧方向のキーを全部離してから新方向を押す」ため、
> `W` から `W+D` へ移ると **W の keyup → keydown が 1 フレーム発生**する。cubic-world では
> キー単位の差分（変わったキーだけ送る）にして、同じキーの押し直しを避ける（§10.6）。

## 5. 入力の流れ

```mermaid
flowchart TB
  TOUCH["タッチ / 実マウス"] --> VIEW["GameView<br/>grab 状態で処理を差し替え"]
  TOUCH --> LAYOUT["ControlLayout<br/>指ごとに振り分け / swipe / passThru"]
  LAYOUT --> BTN["ControlButton<br/>keycodes[4] / 特殊キー"]
  LAYOUT --> JOY["ControlJoystick<br/>8 方向 → WASD (+ Ctrl)"]
  VIEW -->|grab 中| INGAME["InGameEventProcessor<br/>相対移動 + 長押し"]
  VIEW -->|非 grab| INGUI["InGUIEventProcessor<br/>絶対座標 + タップ/ドラッグ/2 本指"]
  BTN --> BRIDGE["CallbackBridge<br/>修飾キーの状態"]
  JOY --> BRIDGE
  INGAME --> BRIDGE
  INGUI --> BRIDGE
  BRIDGE --> GAME["ゲーム本体<br/>sendKeyEvent / sendMouseButtonEvent / sendScrollEvent"]
```

### 5.1 ボタンを押したとき（`ControlButton`）

- 非トグル: `ACTION_DOWN` で `keycodes` を先頭から押下、`ACTION_UP` / `CANCEL` / `POINTER_UP` で同じ順に解放
- トグル: 押下では何もせず、**離した瞬間**に反転して `keycodes` を押下（ON）／解放（OFF）
- 特殊キーは押下・解放のどちらで動くかが種類ごとに決まっている（マウスボタン＝両方、ホイール＝解放のみ、他＝押下のみ）
- 同じボタンに 4 つまでキーを入れると「4 キー同時押し」になる（コンボは順序付きの同時押しで、時間差は無い）

### 5.2 指の振り分け（`ControlLayout.onTouch`）

- 指（ポインタ ID）ごとに「今どのボタンを押しているか」を `HashMap` で持つ
- `swipeable` のボタンは自分の `onTouchEvent` を一旦止め、レイアウトに委譲する
- レイアウトは指の座標を見て、**`swipeable` なボタンの矩形に入ったら「前のボタンを解放 → 新しいボタンを押下」**
- 指が上がったら、その指が押していたボタンを解放して表から消す
- ボタン以外の場所のタッチは `GameView`（＝ゲーム画面）へ流れる

### 5.3 ゲーム中（grab されている）

| 操作 | 結果 |
| :--- | :--- |
| 動かす | 前イベントとの差分（`PointerTracker.getMotionVector()`）× 感度を**相対移動**で送る |
| 動かさずに長押し | `PREF_LONGPRESS_TRIGGER`（既定 **300ms**）後に、移動が **9dp 以内**なら**左ボタンを押したまま**にする。離すと解放 |
| 長押し成立後、まだ動かさずに離す | さらに **150ms** 以上たっていれば**右クリック**（押してすぐ離す） |
| 長押し成立前に 9dp 以上動く | クリックは出さない（視点移動のみ） |
| 2 本指以上 | 何もしない（1 本目だけ追跡） |

感度は `1.4 × (1080 / 画面の高さpx)` に `PREF_MOUSESPEED` を掛けたもの。

### 5.4 メニュー中（grab されていない）

| 操作 | 結果 |
| :--- | :--- |
| 触れる | **その座標へカーソルを移動**（絶対座標。ゲームのウィンドウ座標へ比率変換して送る） |
| 5dp を超えて動かす | **左ボタンを押したまま移動**（メニュー内のドラッグ＝スライダー等） |
| 300ms 以内・50dp 以内で離す | **左クリック**（down → 33ms 後に up。カーソル位置は元に戻す） |
| 2 本指で動かす | **ホイール**（6dp で 1 段。端数を次のイベントへ持ち越し、指を離すとリセット） |
| 仮想マウス（タッチパッド）が ON | 絶対座標ではなく**相対移動**（1 本指で移動、2 本指でスクロール、しきい値 1px） |

### 5.5 ジェスチャの数値（すべてソースの定数）

| 定数 | 値 | 場所 |
| :--- | ---: | :--- |
| 長押しの待ち時間 | 300ms（設定 `timeLongPressTrigger`） | `LeftClickGesture.getGestureDelay()` |
| 右クリックの追加待ち | 150ms | `RightClickGesture.getGestureDelay()` |
| 長押し中の移動許容 | 9dp | `LeftClickGesture.FINGER_STILL_THRESHOLD` |
| メニューのドラッグ開始 | 5dp | `InGUIEventProcessor.FINGER_STILL_THRESHOLD` |
| タップの上限 | 300ms / 50dp（2500dp²） | `TapDetector` |
| 2 本指スクロール 1 段 | 6dp | `InGUIEventProcessor.FINGER_SCROLL_THRESHOLD` |
| 仮想マウスのスクロール 1 段 | 1px | `AndroidPointerCapture.TOUCHPAD_SCROLL_THRESHOLD` |
| ジョイスティックのデッドゾーン | 35% | `ControlJoystick.init` |
| 前方ロックの距離 | 60dp | `ControlJoystick.setProperties` |
| 吸着の距離 / 部品間の余白 | 6dp / 2dp | `ControlInterface.getSnapDistance` / `getMarginDistance` |

### 5.6 エディタ（入力層と表裏）

- 長押し（8dp 動かさず離す）で**編集ダイアログ**、ドラッグで**移動**（8dp を超えたら長押し扱いをやめる）
- 移動中は近くのボタンへ**吸着**し、`${margin}` などを使った式に**書き換える**
- 選択中は右上にハンドル（大きさ変更）、周囲に操作行（削除・複製・サブボタン追加）
- 位置は「左半分なら `x / 幅 * ${screen_width}`、右半分なら `(x + 幅) / 幅 * ${screen_width} - ${width}`」の形で保存
  （＝画面幅に比例させる or 右端からの距離で固定する、の自動選択）

## 6. 保存形式

- `CustomControls`: `version`（現行 **9**）, `scaledAt`（作った時のボタン倍率）, `mControlDataList`, `mDrawerDataList`, `mJoystickDataList`
- `LayoutConverter`: `version` が無ければ v1、2 なら v2 … と段階的に変換。古い `keycodes` は **GLFW のコード**で、
  Android のキーコードへ変換してから読む（v8 以下）
- `LayoutSanitizer`: 幅か高さが 0、または式に `Infinity` / `NaN` を含む要素を**黙って削除**
- `LayoutBitmaps`: 保存ファイルは **ZIP**（中の 1 エントリが JSON、他が画像）。`bitmapTag` はその画像のキー
- 画像は「別ストア」だが、書き出しは 1 ファイルにまとまる

## 7. 動的座標

- 式は exp4j で評価。変数は `top`(=0), `left`(=0), `right`(= `w - width`), `bottom`(= `h - height`),
  `width`, `height`, `screen_width`, `screen_height`, `margin`(2dp), `preferred_scale`(= ボタン倍率)
- 関数は `dp()` / `px()`（実装は px→dp / dp→px で、名前と逆になっている。**推測**: 歴史的な取り違え）
- 既定レイアウト（`assets/default.json`）は全ボタンが式。例: 上端の `Keyboard` は `${margin} * 3 + ${width} * 2`

## 8. 現行仕様との差分（MojoLauncher を正とする）

| 項目 | MojoLauncher | cubic-world 現行 | 扱い |
| :--- | :--- | :--- | :--- |
| ポインタのモード | **grab 状態で自動**（ゲーム中＝相対、メニュー中＝絶対） | 利用者が Cursor / Direct を選ぶ | **置き換える**（§10.1） |
| ゲーム中の長押し | 静止 300ms で**左ボタン押しっぱなし**（破壊） | 静止 400ms で**右クリック** | **置き換える**（§10.2） |
| メニュー中の指 | 触れた座標へカーソル、5dp でドラッグ、タップは 300ms/50dp | 10px 動いたら移動（クリックしない） | **置き換える**（§10.3） |
| 2 本指スクロール | あり（6dp/段・端数持ち越し） | 未決 | **採用**（§10.4） |
| 特殊ボタン | 10 種類（キーボード・GUI・マウス 3 種・ホイール 2 種・仮想マウス・メニュー・パン） | マウス 3 種とホイールのみ | **マウスとホイールだけ揃える**（§10.5） |
| ドロワー | タップで開閉するトグル。子は自動整列・親と同寸 | 押している間だけ開き、離した位置で確定 | **置き換える**（§10.7） |
| 修飾キー | プロセス全体の状態。押しっぱなしの Shift が全入力に効く | コンボの中で順に押す | **採用**（§10.8） |
| ボタンのキー | 4 個固定のうち、押した順ではなく配列順に押す | コンボ（4 個以上可・優先度順） | **現行を維持**（優れている） |
| ジョイスティックのキー | W/A/S/D 固定 | 方向ごとに自由割り当て | **現行を維持**（ADR-0003） |
| ジョイスティックの前方ロック | Ctrl を自動で押す | 前後だけに制限 | **採用**（キーは設定で選ぶ） |
| ジョイスティックの方向送信 | 旧方向を全部離してから新方向を押す | キー単位の差分 | **現行を維持**（同じキーの押し直しを避ける） |
| 配置 | 式（`${screen_width}` 等） | 絶対 px | **アンカー方式で近似**（§10.9） |
| 背景画像 | ZIP に同梱（`bitmapTag`） | JSON に data URI | **現行を維持**（自己完結。P2 で再検討） |
| 検証 | 壊れた要素を削除 | 既定値へ寄せる | **現行を維持**（データを失わない） |
| ゲームパッド | 専用マップ（メニュー用・ゲーム中用の 2 枚） | 無し | **今回は対象外**（§11） |

## 9. ブラウザへの対応づけ

| Android | ブラウザ | 備考 |
| :--- | :--- | :--- |
| `KeyEvent` のキーコード | `KeyboardEvent.code` | 文字（`key`）ではなく物理キーで揃える。JIS 配列は `code` で吸収 |
| 修飾キーの状態 | `MouseEvent.shiftKey` 等ではなく**自前の状態** | 画面ボタンで押した Shift を反映するため |
| grab 状態（`Platform.isGrabbing()`） | `document.pointerLockElement` | ロック中＝ゲーム中。デモでは「Switch to menus / game」の切り替えが同じ役割 |
| `sendCursorPosition`（絶対座標） | `mousemove` の絶対座標 | ゲーム側は絶対座標を受けてカーソルを描く |
| 相対移動 | `movementX` / `movementY` 相当を自前で計算 | Pointer Lock 中の `mousemove` |
| ホイール | `wheel` イベント | 2 本指スクロールの端数はレイヤー側で持ち越す |
| dp | CSS px（1dp ≈ 1px） | しきい値は 5 / 6 / 9 / 50px |
| `PREF_MOUSESPEED` | 感度（0.2–3.0） | ゲーム全体の設定 |
| ソフトキーボード | `keydown` をそのまま拾う | 専用の入力欄は作らない |

## 10. 再現方針（仕様変更の内容）

### 10.1 ポインタは grab 状態で決める（設定を廃止）

- **ゲーム中（ポインタロック中）**: 指の移動は相対移動（視点）。カーソルは描かない（ゲームが中央に固定）
- **メニュー中（ロックなし）**: 触れた座標がそのままカーソル位置（絶対）。カーソルを描く
- 利用者の設定から Cursor / Direct の 2 択を**外す**。代わりに**ゲーム全体の設定「カーソルを表示する」**（ON / OFF）を置く
  - ON（表示する）: メニュー中は指を滑らせると相対的にカーソルが動く（トラックパッド）
  - OFF（表示しない・既定）: 触れた座標がそのまま位置
- Mojo の `SPECIALBTN_VIRTUALMOUSE` はマップのボタンだが、cubic-world では**設定画面のトグル**にする
  （カーソル設定はマップではなくゲーム全体、という既存の決定に合わせる）

### 10.2 ゲーム中の長押しは「左ボタン押しっぱなし」

- 静止 300ms（範囲 150–1000ms）で左ボタンを押し、離すまで保持 → **ブロックの破壊が指を止めるだけでできる**
- 長押し成立後、150ms 以上たってから離すと**右クリック**も出る（設置は長押しで可能）
- 長押しの前に 9px 動いたらクリックは出さない
- 「破壊用のボタンを必ず置く」必要がなくなる（ADR-0002 の負の側面を解消）

### 10.3 メニュー中は「タップ＝クリック、ドラッグ＝押しっぱなし移動」

- 触れた座標へカーソルを移動（絶対）
- 5px 動いたら左ボタンを押したまま移動（スライダー・範囲選択ができる）
- 300ms・50px 以内で離したら左クリック
- 2 本指はホイール（6px で 1 段、端数は持ち越し）

### 10.4 2 本指スクロールを採用

メニュー中のみ。ゲーム中は 1 本目だけを見る（視点操作を邪魔しない）。
未決だった「2 本指スクロール・3 本指中クリック」のうち、2 本指だけ決着（3 本指は保留のまま）。

### 10.5 特殊ボタンはマウス 3 種とホイール 2 種だけ

MojoLauncher は 10 種類ですが、cubic-world では次の理由で **マウス 3 種とホイール 2 種の 5 種類**に絞ります。
Minecraft の既定操作の分類は [`minecraft-controls_RESEARCH.md`](./minecraft-controls_RESEARCH.md) §5〜§6 にあります。

| MojoLauncher の特殊ボタン | cubic-world での扱い |
| :--- | :--- |
| `Mouse pri` / `sec` / `mid` | **採用**（キーでは表現できない） |
| `Scroll up` / `down` | **採用**（同上。離した瞬間に 1 段） |
| `GUI`（コントロール表示の切替） | **不採用**: Minecraft の `F1` は HUD を隠すキーで、画面コントロールを隠す操作ではない。表示の切替は設定画面から行う |
| `Keyboard` | **不採用**: チャットは Minecraft と同じく `T` を送ればよい。ソフトキーボードは、ゲームが入力欄にフォーカスしたときにブラウザが出す |
| `Keyboard pan` | **不採用**: 上と同じ理由。画面の押し上げはページ側（`visualViewport`）で扱う |
| `Virtual mouse` | **不採用**: カーソルの動かし方は**ゲーム全体の設定のトグル「カーソルを表示する」**に置く（§10.1） |
| `Menu` | **不採用**: ゲームのメニューは `Esc` キーで開く |

### 10.6 前方ロックはスプリントキーを押す

`forwardLock` が有効で前方向のゾーン（60px）にいる間、**設定で選んだスプリントキー**（既定 `ControlLeft`）を
方向キーに加えて押す。方向キーの自由割り当て（ADR-0003）は維持する。

### 10.7 ドロワーはタップで開閉する

- タップするたびに子ボタンの表示が切り替わる（押している間だけ開く方式をやめる）
- 子は `orientation` に従って自動整列（間隔 2px）、寸法は親と同じ。`FREE` のときだけ個別配置
- 子を押すとキーが押され、離すと解放される（今と同じ）

### 10.8 修飾キーは「押しっぱなしの状態」として持つ

画面の Shift ボタンを押している間は、以降のクリック・キーに Shift が付く。
コンボ（1 ボタンで Ctrl→Shift→A）は現行のまま残す（Mojo より表現力が高い）。

### 10.9 配置はアンカーで近似する

式言語は入れない。代わりに各要素へ**アンカー**（`左上` / `右上` / `左下` / `右下` / `中央` と相対比率）を持たせ、
画面サイズの変化に追従させる（Mojo の「左半分は比例・右半分は右端固定」と同じ発想）。

### 10.10 変えないもの

- キーの参照カウント（入力元ごと）— Mojo には無いが、物理キーと画面ボタンの共存に必要
- コンボ表現（4 個上限を外す）と優先度順の押下・解放
- ジョイスティックの方向ごとのキー割り当て
- 背景画像の data URI 埋め込み
- 壊れた値を既定値へ寄せる正規化（削除しない）

## 11. 対象外・未確認

- **ゲームパッド**: `input/gamepad/` は読んだが、ブラウザの Gamepad API 対応は今回の範囲外（将来の課題）
- **ジャイロ**: `GyroControl` は斜め読み。モバイルの `deviceorientation` で再現可能だが対象外
- **`Platform` / JNI 側**: Android キーコード → GLFW キーコードの変換はネイティブ側で行われるため未読
- **`JoystickView`（外部ライブラリ）**: デッドゾーンの解釈（0–100 の % か）は 35 という値からの推測
- **ソフトキーボード**: Android の IME 特有の処理（`TouchCharInput`）は、ブラウザでは `keydown` を直接扱うため対象外
- **ライセンス**: LGPL-3.0。**コードは移植しない**。ここに書いたのは挙動・数値・設計の考え方で、実装は書き直す
