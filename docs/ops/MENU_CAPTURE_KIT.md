# メニューの撮影キット（Minecraft 1.21.11）

> 1.21.11 のメニューを撮って、一致度チェックの**基準**にするための手順です。
> 所要 15 分（撮影 10 分・置く 3 分・確認 2 分）。**6 枚**撮れば第 1 段は終わります。
> 画像は Git に入れません（`research-assets/` は Git 管理外。再配布もしない）。数値だけをリポジトリに残します。
> 何に使うかは [`../planning/MENU_FIDELITY_PLAN.md`](../planning/MENU_FIDELITY_PLAN.md) §10.2〜§10.4、
> 撮ったあとの数値化は [`../arch/annotations/README.md`](../arch/annotations/README.md)。

## 1. 準備（3 分）

### 1.1 Minecraft 側

| 設定 | 値 | なぜ |
| :--- | :--- | :--- |
| 版 | **1.21.11**（Java Edition） | 基準はこの版だけ。1.21.10 以前は使わない |
| GUI Scale | **1**（`Options...` → `Video Settings...` → `Display` → `GUI Scale`。スライダーは 1 で止める） | 画像の 1px = 1vp にする |
| ウィンドウ | **1280×720**（ドラッグで合わせる） | 基準の大きさ。1920×1080 も可（16:9） |
| 全画面 | **使わない**（F11 を押さない） | 全画面はスケールが変わり、戻すと解像度も変わる |
| 言語 | **English (US)** | アノテーションの `text` は `lang/en_us.json` の値で書くため |
| リソースパック | **バニラのみ**（全部外す） | 見た目が変わると基準にならない |
| Mod | **入れない**（OptiFine・Sodium なども） | 同上。1.17 の OptiFine 画像を基準にしかけた失敗を繰り返さない |
| ワールド | シングルプレイで 1 つ作る（クリエイティブ・平らでよい） | ポーズ画面を出すのに要る |

- **`Ctrl` + ホイールで GUI Scale が変わる**（1.21.11 の仕様）。スライダーの上でスクロールしない。
- 撮る前に `Options...` → `Video Settings...` を開いて、`GUI Scale` が **1** になっていることを目で確認する。

### 1.2 OS 側

- **表示スケーリングを 100%** にする（Windows の「125%」などは、スクショが 1600×900 などになる）。
- 撮影後に `research-assets/1.21.11/_meta.json` へ `device_pixel_ratio: 1` と書く。`bun run fidelity:shots` が 1 以外を見つけたら知らせる。

### 1.3 vanilla で撮るか、Fabric で撮るか

**基準（アノテーション）に使うのは vanilla の絵だけ**です。Fabric を使ってよいですが、**`mods/` を空**にしてください。

| 用途 | インスタンス | 置き場所 | 扱い |
| :--- | :--- | :--- | :--- |
| **基準**（6 枚） | **vanilla 1.21.11**（または Fabric で `mods/` が空） | `research-assets/1.21.11/` | `evidence: direct`。アノテーションに使う |
| **Mod の参考**（任意） | **Fabric + Mod Menu + Sodium など**（別プロファイル） | `research-assets/fabric-reference/` | `evidence: reference`。**アノテーションには使わない** |

- **Fabric の loader 自体はメニューの絵を変えません**（バージョン表記に出るだけ）。変えるのは **Mod** です。とくに次の 2 つは画面を変えます。
  - **Mod Menu**: タイトル画面とポーズ画面に **`Mods` ボタン**が増える。
  - **Sodium**: `Video Settings` を自前の画面に置き換える（`Display`・`Quality` などの区切りが消える）。
- 空の `mods/` でも、**入れた覚えのある Mod が残っていないか**を撮る前に確かめてください。判定は `bun run fidelity:shots` が `_meta.json` の `mods` を見て知らせます。
- **混ぜない**: 基準の 6 枚と同じフォルダに参考の画像を置かないでください（`bun run fidelity:shots` が「未登録の画面」として拾います）。

#### Mod の参考ショット（任意・あとで ADR-0011 の判断材料にする）

Fabric の**別プロファイル**で、次の画面を撮ると「Mod が UI をどう変えるか」の実例になります。**アノテーションには使わず**、Mod API の設計（`ui.custom` で画面ごと差し替える・`widget.register` で部品を変える）の裏取りにします。

| 撮るもの | 何が分かるか |
| :--- | :--- |
| タイトル画面（Mod Menu 入り） | `Mods` ボタンが**どこに、どの順で**増えるか |
| ポーズ画面（Mod Menu 入り） | 既存のボタンとの位置関係（列が増えるか、下に伸びるか） |
| `Mods` の一覧画面 | データ画面（一覧＋詳細）の作り。ADR-0011 の `kind: "list"` の参考 |
| `Video Settings`（Sodium 入り） | 画面まるごとの差し替え（タブ・検索・スクロール）の実例 |

`research-assets/fabric-reference/_meta.json` には `"instance": "fabric"` と `"mods": ["modmenu-…", "sodium-…"]` を書きます（`evidence` は `reference`）。

## 2. 撮る（10 分）

Minecraft の **F2** で撮ります（画面全体ではなく、ゲームの描画結果がそのまま保存されます）。
保存先は `.minecraft/screenshots/`（Windows は `%APPDATA%\.minecraft\screenshots`、macOS は `~/Library/Application Support/minecraft/screenshots`）。

| # | 画面 | 出し方 | ファイル名 | 状態 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | タイトル | 起動直後 | `title@gu1-1280x720.png` | そのまま |
| 2 | タイトル（ホバー） | `Singleplayer` にマウスを載せ、**1 秒待つ** | `title@gu1-1280x720-hover.png` | ボタンの枠が白くなる |
| 3 | ポーズ | ワールドに入り **Esc** | `pause@gu1-1280x720.png` | そのまま |
| 4 | ポーズ（ホバー） | `Back to Game` に載せ、**1 秒待つ** | `pause@gu1-1280x720-hover.png` | 同上 |
| 5 | 設定 | Esc → **`Options...`** | `options@gu1-1280x720.png` | そのまま |
| 6 | 映像設定 | `Options...` → **`Video Settings...`** | `options_video@gu1-1280x720.png` | そのまま |

**この 6 枚で分かること**

| 枚 | L1（構造） | L2（配置） | L3（見た目） |
| :--- | :--- | :--- | :--- |
| 1・3・5・6 | 部品の集合・並び順・文字 | 全ボタンの矩形 | ボタンの塗り・枠・暗幕 |
| 2・4 | `state: hover` の要素 | ホバーで大きさが変わらないこと | ホバーの枠 `#ffffff`・塗り `#757575`・影 `#5c5c5c` |

**撮らないもの**（写り込むと基準が濁る）

- F3（デバッグ画面）、チャット、看板の編集、レシピ帳などの別画面
- マウスカーソルは F2 に写りません。ホバーは**ボタンの見た目の変化**で判断します（`bun run fidelity:shots` もカーソルは見ません）。
- 画面遷移のアニメーション途中（ホバーは**1 秒待ってから**）。

## 3. 置く（3 分）

```
research-assets/
  1.21.11/                          ← Git 管理外
    title@gu1-1280x720.png
    title@gu1-1280x720-hover.png
    pause@gu1-1280x720.png
    pause@gu1-1280x720-hover.png
    options@gu1-1280x720.png
    options_video@gu1-1280x720.png
    _meta.json                      ← メタデータ（同じく Git 外）
```

- ファイル名は `<画面ID>@gu<GUI Scale>-<幅>x<高さ>[-<状態>].png`。**画面 ID は [`../arch/screens.yml`](../arch/screens.yml) と同じ**にします。
- 状態は `hover` / `focus` / `disabled` / `selected` / `scroll-<番号>` / `key-wait` / `dialog-<名前>`。状態が無ければ `normal`。
- `_meta.json` は配列（`{ "shots": [ ... ] }` でも可）。1 枚につき 1 件:

```json
[
  {
    "file": "pause@gu1-1280x720.png",
    "screen": "pause",
    "game_version": "1.21.11",
    "instance": "vanilla",
    "mods": [],
    "evidence": "direct",
    "gui_scale": 1,
    "viewport": [1280, 720],
    "device_pixel_ratio": 1,
    "source": { "kind": "user-screenshot", "url": null, "captured_at": "2026-12-06" },
    "notes": "平らなワールド。F3 は閉じている"
  }
]
```

- `research-assets/` は丸ごと Git 管理外なので、`_meta.json` もコミットされません。版と撮影日は、アノテーションの `source_ref` と `docs/arch/annotations/README.md` の表に転記して残します。
- `instance` は `vanilla`（または Fabric で `mods` が空）。`mods` に 1 つでも入っていたら、その画像は**基準に使えません**（`bun run fidelity:shots` が知らせます）。
- `evidence` は **`direct`**（1.21.11 の実画面）。版が違う画像を使うなら `indirect` にして、`notes` に理由を書きます（`indirect` は合格に数えません）。
- 撮り足したら同じ配列に追記します（1 枚だけの JSON を分けて置かない）。

## 4. 確かめる（2 分）

```sh
bun run fidelity:shots
```

出力の読み方:

- `見つかった画像: N 枚` … 認識した枚数と、画面・状態・GUI Scale。
- `足りない撮影: N 枚` … 何を撮ればよいか（出し方つき）。**足りないだけでは失敗しません**（これから撮るため）。
- `NG:` … 撮り直しが要るもの。終了コード 1。直すのは次の 3 つだけです。
  1. 名前が規約どおりでない（`title@gu1-1280x720.png` の形にする）
  2. 名前の大きさと画像の大きさが違う（ウィンドウを 1280×720 に戻して撮り直す）
  3. `_meta.json` の `viewport` / `gui_scale` が名前と違う（書いた値を直す）
- `注意:` … 失敗ではないが直したほうがよいもの（GUI Scale 2・DPR 2・版が違う・`_meta.json` に項目が無い・未登録の画面）。

`--json` を付けると機械向けの JSON になります（`--dir <フォルダ>` で別の場所も見られます）。

全部そろうと `OK: 第 1 段の撮影がそろいました。` と出ます。**画像はここで初めて手元に揃い、Git には入りません。**

## 5. つまずきやすいところ

| 症状 | 原因 | 直し方 |
| :--- | :--- | :--- |
| 画像が 2560×1440 になる | OS の表示スケーリング 200% | 100% にして撮り直す |
| 画像が 1600×900 になる | ウィンドウが 125% 拡大で作られている | ウィンドウを 1280×720 に作り直す |
| ボタンが半分の大きさで写る | GUI Scale が 2（Auto の既定） | `Video Settings...` → `Display` → `GUI Scale` を 1 に |
| 画面が 1920×1080 で写る | F11（全画面）を使った | F11 を押さず、ウィンドウで撮る |
| 文字が日本語になる | 言語が日本語 | English (US) にして撮り直す（`text` の照合に使う） |
| ホバーの色が取れない | マウスがボタンから外れている | ボタンの中央に載せ、1 秒待つ |
| ポーズの暗幕の色が画面ごとに違う | 暗幕が半透明で、後ろのワールドに左右される | **暗幕の上では色を測らない**（測るのは不透明なボタン・スライダー） |

## 6. 撮ったあと（この先の流れ）

1. **矩形の候補を出す**: `bun run fidelity:annotate -- research-assets/1.21.11/pause@gu1-1280x720.png --screen pause --draft docs/arch/annotations/1.21.11/pause.json`
   （200×20・150×20・120×20・20×20 の部品を、黒か白の枠で探します。書き方と限界は [`../arch/annotations/README.md`](../arch/annotations/README.md) §3.3）。
2. **アノテーションを仕上げる**（Agent が画像を見て直す）: `id` を [`../arch/screens.yml`](../arch/screens.yml) の id に、`text` を `lang/en_us.json` の値に、`role` を意味に合わせる。見出し・区切り・暗幕・スクロールバーは目で見て足す。`source_ref` は撮ったファイル名のまま。
3. **L1 から回す**: `bun run fidelity:check`（形式と構造。画像なしで CI でも回る）。
4. **こちらの実測（L2・L3 の入力）**: アプリを同じ 1280×720（CSS 1px = 1vp）で開き、`bun run fidelity:actuals --snippet` のコードを開発者ツールで走らせ、出た JSON を
   `bun run fidelity:actuals -- <json> --png <スクショ>` に渡すと `research-assets/actuals/<画面ID>.json` と `.png` がそろう（取り決めは [`../arch/annotations/README.md`](../arch/annotations/README.md) §4）。そのあと `bun run fidelity` でレポート。
   - L3（ピクセル）は**アノテーションの矩形の内側だけ**を比べます。ワールドやパノラマの背景は再現できないためで、背景の違いを「見た目の誤り」に混ぜません。文字はマスクします。
5. **足りない画面を足す**: 上の 6 枚のあとは `options_sounds`・`options_controls`・`options_mouse`・`options_language`・`options_chat`・`options_accessibility`・`world_select` など。`bun run fidelity:shots` の `注意: 未登録の画面` は、その画面を `scripts/fidelity/shots.ts` の `LATER` に足してから撮ります。

## 7. 版とライセンス

- 画像は **1.21.11 の実画面のみ**を `direct` として使います。1.21.10 以前・OptiFine・Sodium の画像は**色の裏取りだけ**に使い、矩形には使いません（[`../research/menu-1.21.11-sources_RESEARCH.md`](../research/menu-1.21.11-sources_RESEARCH.md) §4.1 の失敗）。
- スクリーンショットは**再配布しません**（`license: reference-only`）。Git に入れず、レポートには数値だけを残します。
- 撮影日と版を `_meta.json` に残すと、あとで「どの版の基準か」が分かります。
