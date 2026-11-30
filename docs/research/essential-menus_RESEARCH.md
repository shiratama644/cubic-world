# 調査: Essential Mod のメニュー

**調査日**: 2026-11-28
**対象**: Essential Mod（Spark Universe）。Minecraft Java Edition のクライアント用 MOD
**目的**: タイトル画面とポーズ画面に足される導線、および専用画面（ソーシャル・ワードローブ・ピクチャ・ホスト・設定）の構成を写し取る。
**反映先**: [`../arch/screens.yml`](../arch/screens.yml) の `essential` 節と [`../arch/screens.md`](../arch/screens.md)。

## 1. 出典

| 出典 | 内容 | 確かさ |
| :--- | :--- | :--- |
| <https://essential.gg/wiki> | 機能の一覧（World Hosting / Social / Quality of Life / Wardrobe / Settings） | 公式 |
| <https://essential.gg/wiki/key-binds> | 既定のキーバインド 9 個。バニラの `Options > Controls > Key Binds` に並ぶ | 公式 |
| <https://essential.gg/wiki/start-hosting> | ホストの手順（`Host` → ワールド選択 → `Start Hosting` → 友だちを選ぶ → `Add Members`）、同時 8 人 | 公式 |
| Essential の変更履歴「UI improvements」（<https://mintlify.wiki/sparkuniverse/essential-mod/features/ui-improvements>） | タイトル画面・ポーズ画面・設定・ソーシャル・モーダルの構成 | 転載。公式サイトの変更履歴と文面が一致する範囲で採用 |
| <https://essential.gg/wiki/fancymenu> の画像、<https://feed-the-mods.com/essential-mod/> | ポーズ画面・タイトル画面の見た目（`Social` / `Wardrobe` / `Pictures` の縦並び） | 画像から確認 |

## 2. 確認できた構成

### タイトル画面

- Minecraft のボタン列とは**別に、Essential の列**が足される（画像では `Social` / `Wardrobe` / `Pictures`）。
- フレンドのオンライン状況をボタン上に出す。新着があるボタンには NEW の印。
- ホストは `Host` から始める（`essential.gg/wiki/start-hosting`）。

### ポーズ画面

- `Essential` ボタン、`Host World`、`Screenshot Manager`、`Settings` への入口が足される。
- Minecraft のボタン列とは別の列に置かれる（画像では画面の左側）。
- 1.17 以降、Minecraft の「Game Paused」画面に Essential の画面が誤って出る不具合は修正済みと記載されている。

### 専用画面

| 画面 | 構成 |
| :--- | :--- |
| Social | フレンド・グループ・チャット（DM）。アバター・名前・オンライン状態・いま何をしているか。`Add Friend` はモーダル。ミュートの印。フレンドのオンライン通知 |
| Wardrobe | Outfits / Minecraft Skins / Cosmetics / Emotes。右にプレイヤーの姿。持っていない装飾は購入確認。 |
| Pictures | 撮ったスクリーンショットの一覧（`Screenshot Manager` / `Pictures browser`） |
| Host | ワールド選択 → `Start Hosting` → 招く友だち → `Add Members`。ホスト中は Host Settings と参加者一覧 |
| Emotes | ホイール（押している間だけ開き、離した位置で決める） |
| Settings | Essential を無効にする・装飾の表示・スクリーンショット・プライバシー・キーバインド |

### キーバインド（既定）

| 機能 | キー |
| :--- | :--- |
| Zoom | `C` |
| Chat peek | `Z` |
| Emote wheel | `R` |
| Play emote from specific slot | 未割り当て |
| Toggle cosmetics visibility | `O` |
| Invite friends | 未割り当て |
| Wardrobe | `B` |
| Social menu | `H` |
| Pictures browser | `I` |

Minecraft の既定と衝突するものがあります。`O` は 1.21.9 以降の Friends、`C` はクリエイティブのホットバー保存です。
このゲームでは Essential 側のキーを**既定で未割り当て**にし、キーバインド画面で決めてもらいます（[`../arch/screens.yml`](../arch/screens.yml) `essential.keybinds.notes`）。

## 3. 確かめられなかったこと

2026-11-28 の追加調査で、**対応する版は 1.5.2 と確定**しました（`essential.gg/downloads` に Fabric / Forge / NeoForge の 1.21.11 用リンクがある）。あわせて、Essential のソースは公開されているものの、ライセンスが「他のプロジェクトの参考にすることを禁止」していることを確認しました（`essential.gg/wiki/essential-mod-source`）。そのためコードは読まず、公式 Wiki の記述と画面写真だけで構成を判断しています。

- **列の位置と並び順**の正確な仕様（公開画像 1 枚からの推定。左右は決められなかった）。→ `screens.yml` の `essential.meta.verify` は `未確認` のまま。
- ソーシャル画面のタブ名・チャットの入力欄の位置・通知の表示時間などの細部。
- Essential の設定画面の項目の全体（変更履歴に挙がった 5 項目だけを確認）。
- 1.5.2 が 1.21.11 で描く画面が、Wiki の画像（版不明）と同じかどうか。

## 4. このゲームでの扱い

Essential は「サーバーが無くても友だちと遊べる」ための MOD で、中心は**ワールドの公開とソーシャル**です。
このゲームはサーバーもアカウントも持たないため、次の方針にします。

| 機能 | 扱い | 理由 |
| :--- | :--- | :--- |
| 設定（Essential の設定画面） | 実装 | ローカルの設定だけで完結する |
| ピクチャ（スクリーンショット） | 保留 | まず `F2` で保存できるようにし、一覧は後 |
| ソーシャル・ワードローブ・エモート | 保留 | 画面は再現するが、つなぐ先・着せ替える対象がまだ無い |
| ホスト・フレンドの招待 | 保留（無効で表示） | サーバーを持たない。押せないボタンは理由を添えて `disabled` にする |

**見た目は再現し、機能は理由付きで無効にする**のが基本方針です（[ADR-0006](../adr/0006-minecraft-12111-screens-and-essential-menus.md)）。

## 5. ソースコードで確認したこと（2026-11-30）

利用者が Spark Universe（Essential の権利者。リポジトリは `SparkUniverse/Essential-Mod`、main ブランチ）から、
このサイトでの参照許可を得たとのこと（利用者の申告。当方では契約書を確認していない）。許可の理由は
「Java / Kotlin と TypeScript で言語が違うため流用にならない」という説明。
範囲は [ADR-0006](../adr/0006-minecraft-12111-screens-and-essential-menus.md) 決定 7 のとおり
**画面の事実の確認に限り、コードとアセットは写さない**。

読んだファイルは 3 つです。確認できた事実だけを書きます。

### 5.1 右の列（`RightSideBarNew.kt`）

- 列の幅は **104px**、右端から最低 **5px** あける（`PauseMenuDisplay.kt` の `fullRightMenuPixelWidth` と `rightMenuMinPadding`）。
- ボタンは **80×20px**、縦の間隔は **4px**、列は右寄せ。文字は左寄せ、アイコンは右寄せ。
- 並びは上から **Invite / Host（どちらか 1 つ）→ Social → Wardrobe → Pictures → Settings → Account**。
  - Invite と Host は同じ場所に入れ替わる（招待できる相手がいれば Invite、いなければ Host、どちらも無ければ余白）。
  - **Account はタイトル画面だけ**（`menuType == MenuType.MAIN` のときだけ追加）。
  - Social の左に未読メッセージ数、Settings の左に BETA・更新ありの印が付く。
- 画面の幅が足りないとき、または設定が MINIMAL のときは、**20px のアイコンだけに畳む**
  （説明はホバーで左に出す）。

### 5.2 左の列（`LeftSideBar.kt`）

- 左半分（幅 50%）の中央に、**スキンを着たプレイヤーの 3D モデル**（高さ **120px**）。
- その **9px 下**に **Wardrobe ボタン（80×20）**。文字は左寄せ、アイコンは右寄せ。
- Wardrobe の右上に **NEW**（新着の装飾があるとき）、下にセールの案内（セール中だけ）。
- **利用者の記憶にあった「スキンカスタマイズボタン」は、ソースでは Wardrobe ボタン**でした。名前だけが違います。

### 5.3 画面の種類（`PauseMenuDisplay.kt`）

- Essential は画面を 3 種類に分ける（`MenuType`）: **MAIN（タイトル）/ SINGLEPLAYER / SERVER**。
- 左の列と右の列は、タイトル画面とポーズ画面の両方に付く。違いは **Account ボタンの有無**だけ。

### 5.4 この確認で変えたこと

- `screens.yml` の `essential.title` / `essential.pause` のボタンを、Wiki の説明（Host World / Screenshot Manager など）から
  **ソースの実際の名前と並び**に置き換えた。
- 左の 3D プレイヤーと Wardrobe ボタンの寸法・間隔を書き足した。
- タイトル画面の列の左右は「推定」ではなく**確定**（ソースで右と確認）。
