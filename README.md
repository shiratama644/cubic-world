# cubic-world

ブラウザで動く 3D・ボクセル系の Web アプリ。Vite + React + Babylon.js で構成し、静的な成果物を Cloudflare Pages で公開する。

> 現在は**初期設定だけが完了**した状態です。アプリのコードと依存はまだ入っていません。最初の実装タスクは [docs/task-list.md](docs/task-list.md) の T1 にあります。

## 技術構成

| 層 | 採用 | 状態 |
| :--- | :--- | :--- |
| 3D エンジン | [Babylon.js](https://doc.babylonjs.com/) `@babylonjs/core` 9.38.0 | 未導入（T1） |
| UI | React 19.3.1 + Vite 8.4.0（`@vitejs/plugin-react` 6.3.0） | 未導入（T1） |
| スタイル | Tailwind CSS 4.3.5（`@tailwindcss/vite`） | 未導入（T1） |
| 言語 | TypeScript 6.0.3 | 導入済み（検証スクリプト用） |
| パッケージ管理 | Bun 1.4.4（`packageManager` で固定） | 導入済み |
| 検証 | `bun run check`（9 ゲート）と `bun run knip` | 導入済み |
| 公開 | Cloudflare Pages | 手順のみ |

バージョンは 2026-11-28 時点の npm レジストリの `latest` です。追加するときに最新を確認し、`bun.lock` を同じ変更に含めてください。

## セットアップ

Bun 1.4.4 以降が必要です。

```bash
bun install --frozen-lockfile   # postinstall が .githooks を有効化する
bun run check                   # 9 ゲート。commit 前に必須
bun run knip                    # 未使用コード・依存
```

アプリのコードを追加したあとは `bun run dev`（Vite）と `bun run build`（`dist/` を生成）を使います。両スクリプトは T1 で追加します。

## 検証とよく使うコマンド

| コマンド | 内容 |
| :--- | :--- |
| `bun run check` | 内部リンク・Mermaid・日本語/英語・AGENTS.md・入口整合・POSIX sh・関数長・Biome・型検査の 9 ゲート |
| `bun run knip` | 未使用のコードと依存 |
| `bun run links` / `mermaid` / `lang` / `agents` / `index` / `shell` / `length` | 個別ゲート |
| `bun run format` | Biome で整形 |
| `make check` | `bun run check` と同じ入口 |

## デモ: コントロールマップ編集画面

[`upload/controlmap.html`](upload/controlmap.html) は、モバイル対応時に使う**コントロールマップのカスタマイズ画面**を単一 HTML で動かすデモです。ビルド不要で、ブラウザで直接開けば動作します（GSAP と iro.js を CDN から読み込みます）。**画面に出す文言はすべて英語**で統一し、ドキュメント類は日本語のままにしています。

このゲーム本来の操作は**キーボードとマウス**で、画面コントロールはその後ろに付く**変換層**です（ゲーム本体はタッチを知りません）。操作系の仕様は [`docs/arch/input.md`](docs/arch/input.md)、決定の理由は [ADR-0001](docs/adr/0001-touch-controls-as-input-mapping.md) と [ADR-0002](docs/adr/0002-pointer-modes-and-click-rules.md) にあります。

| 操作 | 内容 |
| :--- | :--- |
| Select default controlmap | **次回起動時に読み込むマップを設定するだけ**（現在のマップは切り替えない） |
| Load | 保存済みマップの選択で切り替え、JSON ファイルの読み込み、行ごとの削除 |
| Export controlmap | OS 標準の共有画面（Web Share API）。未対応の環境では `controlmap.json` として保存 |
| Key bindings | フルキーボード＋5 ボタンマウスの図から**複数キーを順に選択**（1 ボタン = 1 コンボ、4 つ以上も可。小さい画面でも全体を縮小表示） |
| Name | 複数行の入力に対応（ボタン上でも改行して表示） |
| Run demo | コントロールマップを**そのまま動かせる**画面。ボタン／ドロワー／ジョイスティックを実機と同じ見た目・挙動で操作でき、押下・解放・発火・スワイプ・トグル・スティック・ホイールをログに記録する。ジョイスティックは倒した方向のキー（Up / Down / Left / Right）を実際に押す |
| Log window | デモ画面にだけ出るフローティング窓。ヘッダーをドラッグで移動、`−`／`+` で折りたたみ、右下のつまみで大きさ変更ができる |
| Pointer（preview） | ゲーム側の設定「カーソルを表示する／しない」を試すための小さなパネル。既定は Direct（触れた所がクリック位置）、Cursor にすると画面にカーソルが出てドラッグで動かせる。長押しの秒数は 150〜1000ms（既定 400ms）。狭い画面では畳んだ状態で始まる |

デモ中も画面は**エディタのまま**で、右上の歯車（設定）ボタンもそのまま使えます。歯車メニューは編集中と共通のコンポーネントで、デモ中だけ項目が "Exit demo" と "Switch to menus / Switch to game"（ゲーム中 / メニュー中の切り替え）に入れ替わります。

デモ画面では、コントロールのプロパティがそのまま反映されます。

- `toggleable` は押すたびに ON/OFF、`mousePassthrough` は押したままマウス移動ができる（ボタンも押される）
- `swipeable` は**別の場所からドラッグしてきても、領域に入った瞬間に押下・出たら解放**になる
- ドロワーは**押している間だけ**開き、`orientation`（左・右・上・下）どおりにサブボタンが展開される。指を離した位置のサブボタンが確定
- ジョイスティックはドラッグで倒せ、`absoluteTracking`（絶対追跡）と `forwardLock`（前進方向のみ）が効く
- 歯車メニューの "Switch to …" で `inGame` / `inMenus` の表示切り替えを確認でき、いまのモードはログ窓のバッジ（"In game" / "In menus"）に出る
- 空白部分の操作は**ポインタ設定**に従う。触れてすぐ離すと**左クリック**、ほぼ動かさず長押しすると**右クリック**（既定 400ms、設定で変更可）、許容範囲（10px）を超えて動かすと**マウス移動**になりクリックは出ない。Cursor モードでは移動がカーソルを動かし、クリックはカーソルの位置で起きる
- ポインタのクリックは**キーボード／マウスと同じ入力**として扱う。`MOUSE_LEFT` / `MOUSE_RIGHT` に割り当てたボタンは、空白部分のタップ／長押しでも発火する
- 表示倍率はエディタと同じ（`min(1, 画面の高さ / 1080)`）で、収まらないときだけ縮小する。デモだけ大きくならない

### アクセシビリティ

- デモ画面は `role="region"`（`aria-label="Demo screen"` + ヘルプ文の `aria-describedby`）。開くと最初のコントロールへフォーカスし、`Esc` で歯車へフォーカスを戻して終了する。歯車メニューは常に到達できる
- 各コントロールは `role="button"` / `tabindex="0"` / `aria-label`（名前・コンボ・状態）を持ち、`Tab` で移動して `Enter` / `Space` で押せる
- ドロワーは `Enter` で開閉し、開いた状態で `Tab` を押すとサブボタンへ移動できる
- ジョイスティックは `role="slider"` で、矢印キーでも倒せる（`aria-valuetext` に方向を出す）
- ログは `role="log"` + `aria-live="polite"`。折りたたみは `aria-expanded` を更新し、リサイズつまみはボタンとして矢印キーでも操作できる
- 編集キャンバスのコントロールも `role="button"` / `Tab` / `Enter` で選択でき、選択状態は `aria-pressed` で示す
- ピンチズームを許可し、`prefers-reduced-motion` ではアニメーションを抑止する

キーバインドは「4 スロットから 1 つずつ選ぶ」方式ではなく、**1 ボタン = 1 コンボ**（例: `Ctrl → Shift → A`）です。設計ルールは次のとおりです。

- 押下は優先順位の昇順（Ctrl < Alt < Shift < Win < マウスボタン < キー < ホイール）、解放は押下順の逆順
- 登録時の選択順は無視し、保存時に固定順へ並べ替える（同じキーの重複は不可）
- トリガーは「キーを押し続けている状態で**最後に押されたキー**」がコンボの最後（Main Key）と一致したとき
- マウスホイールは押下・解放ではなく独立イベントとして扱う

## ドキュメント

| 目的 | 文書 |
| :--- | :--- |
| 作業規約（Agent が必ず守る） | [AGENTS.md](AGENTS.md) |
| プロダクトの目的・非目標・用語 | [docs/arch/product.md](docs/arch/product.md) |
| 構成と責務 | [docs/arch/architecture.md](docs/arch/architecture.md) |
| 進捗の正本 | [docs/task-list.md](docs/task-list.md) |
| 初期設定の記録 | [docs/planning/INIT_PLAN.md](docs/planning/INIT_PLAN.md) |
| デプロイ手順（Cloudflare Pages） | [docs/ops/CLOUDFLARE_PAGES.md](docs/ops/CLOUDFLARE_PAGES.md) |
| 一覧の入口 | [docs/README.md](docs/README.md) |

## デプロイ

Cloudflare Pages のビルドコマンドは `bun run build`、出力ディレクトリは `dist` です。ダッシュボードの Git 連携と GitHub Actions + wrangler の 2 経路を [docs/ops/CLOUDFLARE_PAGES.md](docs/ops/CLOUDFLARE_PAGES.md) にまとめています。

## どのツールで読まれるか

指示ファイルの正本は [AGENTS.md](AGENTS.md)（Linux Foundation の Agentic AI Foundation が管理する公開標準）です。`CLAUDE.md` は `AGENTS.md` への symlink、`.claude/` は `.agent/` への symlink なので、Claude Code からも同じ内容が読まれます。詳しい対応は AGENTS.md §8.2 と [.agent/README.md](.agent/README.md) を参照してください。

## ライセンス

[MIT](LICENSE)
