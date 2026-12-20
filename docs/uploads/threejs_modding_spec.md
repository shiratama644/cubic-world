# Game Modding System Specification

- 文書ID: GAME-MOD-SPEC-001
- 版: 1.0.0-draft
- 状態: 実装基準案（実装開始前にゲーム固有のEntity/Worldモデルとの照合が必要）
- 対象: Three.js + TypeScript / ブラウザ実行ゲーム
- 対象読者: ゲーム本体開発者、Mod SDK開発者、第三者Mod開発者

## 0. 規範表現

本書の「必須」「禁止」「推奨」は実装要件を示す。「必須」は適合実装が必ず満たす。「禁止」は適合実装が許可してはならない。「推奨」は特別な理由がない限り採用する。

## 1. 目的とスコープ

本システムは、第三者がゲーム本体のソースコードや内部オブジェクトを変更せず、公開されたMod APIだけを使ってゲームを拡張できるようにする。

### 1.1 対象とするMod

1. **Data Mod**: JSON定義、モデル、テクスチャ、音声などのアセットを追加・変更する。任意コードは実行しない。
2. **Script Mod**: TypeScript/JavaScriptでイベント購読、登録処理、ゲーム状態の読み取り・変更を行う。ゲーム側が公開したAPIと許可された権限だけを使用する。
3. **Hybrid Mod**: Data ModとScript Modを同一パッケージに含める。

### 1.2 前提

- ゲーム本体はブラウザで動作するThree.js + TypeScriptアプリケーションとする。
- Modは第三者が作成するため、既定で信頼しない。
- 初期リリースはシングルプレイを対象とする。
- Modのインストールはユーザーが選択した`.gmod`ファイルの取り込みを基本とする。
- ゲーム本体、Mod Loader、Mod Runtime、Mod SDKの公開APIを分離する。

### 1.3 初期リリースの対象外

- マルチプレイにおけるサーバー権威・Mod同期・チート対策
- 任意のネイティブコード実行
- Modによる任意HTML/DOM/CSS挿入
- Modによる任意ネットワーク通信、任意ファイルシステムアクセス
- Modによる任意Three.jsオブジェクト、WebGLコンテキスト、レンダーループへの直接アクセス
- 任意シェーダー、任意GPUプログラムの実行

これらは後続版で個別の脅威分析とAPI設計を行う。初期版で暗黙に許可してはならない。

## 2. 設計原則

1. **API境界を唯一の拡張境界にする**: Modはゲーム内部のクラス・Three.jsオブジェクト・グローバル変数にアクセスしない。
2. **能力ベースの権限管理**: APIごとに権限を付与し、既定は拒否する。
3. **データとコードを分離する**: JSONデータは検証後に登録し、Scriptは隔離Runtimeで実行する。
4. **失敗をMod単位に閉じ込める**: 1つのModの例外・タイムアウト・メモリ超過でゲーム全体を停止させない。
5. **API互換性をゲーム本体のバージョンから分離する**。
6. **メインスレッドを保護する**: Modコードをメインスレッドで実行しない。
7. **安定した識別子を使う**: Mod ID、登録コンテンツID、Entity IDは文字列IDで扱う。
8. **外部入力はすべて未信頼データとして検証する**。

## 3. 技術選定

| 領域 | 採用 | 責務・備考 |
|---|---|---|
| 3D | Three.js | ゲーム本体だけがScene、Camera、Object3D、Material等を保持する |
| 言語 | TypeScript | ゲーム本体、Mod SDK、CLI |
| 開発・本体ビルド | Vite | 開発サーバーと本体バンドル |
| 型検査 | TypeScript `tsc --noEmit` | Viteの変換処理とは別にCIで実行 |
| 実行時検証 | Zod | Manifest、Data Mod、RPC引数、戻り値の境界検証 |
| Script Runtime | QuickJS WASM (`quickjs-emscripten`系) | ModのJS実行、割り込み・メモリ・スタック制限 |
| 実行分離 | Dedicated Web Worker + ModごとのQuickJS Runtime | ModコードをUI/レンダースレッドから分離 |
| RPC | `postMessage` + バージョン付きJSONプロトコル | Mod Runtimeとゲーム本体間の通信 |
| Mod配布 | ZIPベースの`.gmod` | パッケージ構造を固定 |
| 3Dアセット | glTF 2.0 / GLB | `GLTFLoader`経由で本体側がロード |
| テクスチャ | KTX2優先、PNG/JPEGを補助 | デバイス対応を確認してトランスコード |
| 保存 | IndexedDB | Mod本体、設定、Mod専用ストレージ |
| Modビルド | esbuildをSDK CLIから利用 | TypeScriptを単一JSバンドルに変換 |

**採用上の注意:** ViteはTypeScriptの型検査を実行しないため、CIでは`tsc --noEmit`を必須にする。Script Modは複数ファイルのES ModuleをRuntimeで動的解決するのではなく、CLIで単一バンドルにする。これによりRuntime側のモジュールローダーを初期版で実装せずに済む。

## 4. 全体アーキテクチャ

```text
┌──────────────────────────────────────────────────────────┐
│ Game Main Thread                                          │
│  Three.js Renderer / Game Core / World / Entity System    │
│  Mod API Host / Permission Check / Content Registry       │
└─────────────────────────────┬────────────────────────────┘
                              │ validated RPC / events
                   ┌──────────┴───────────┐
                   │ Mod Worker Manager   │
                   └──────────┬───────────┘
                              │ Worker.postMessage
              ┌───────────────┼────────────────┐
              ▼               ▼                ▼
        Worker: Mod A   Worker: Mod B    Worker: Mod C
        QuickJS WASM    QuickJS WASM     QuickJS WASM
        Mod A Heap      Mod B Heap       Mod C Heap
        SDK Bridge      SDK Bridge       SDK Bridge
```

### 4.1 責務境界

- **Game Core**: ゲーム状態の唯一の正本（source of truth）。
- **Mod API Host**: 公開APIの実装。権限・引数・レート・状態遷移を検査し、内部サービスへ委譲する。
- **Mod Loader**: パッケージ検出、検証、依存解決、ロード・アンロード。
- **Mod Worker Manager**: Worker生成、停止、再起動、監視、RPC中継。
- **Mod Runtime**: QuickJS WASMとModごとのJavaScriptヒープ。
- **Mod SDK**: Mod開発者向け型定義とRuntimeクライアント。内部実装へのアクセス手段を含めない。
- **Content Registry**: IDの重複・登録順・参照整合性を管理する。
- **Asset Manager**: アセットの読み込み、キャッシュ、所有者、破棄を管理する。

## 5. パッケージ仕様

### 5.1 拡張子と形式

- 配布拡張子: `.gmod`
- 内部形式: ZIP
- 文字コード: UTF-8
- パス区切り: `/`
- 圧縮形式: ZIP Deflateを必須対応。その他の圧縮方式は初期版では拒否してよい。

### 5.2 標準構造

```text
example.gmod
├── mod.json                 # 必須
├── scripts/
│   └── main.js              # Script/Hybrid Modのみ必須
├── data/
│   ├── items.json           # 任意
│   ├── entities.json        # 任意
│   └── ui.json              # 任意
└── assets/
    ├── models/
    ├── textures/
    └── audio/
```

パッケージ内に含まれるファイルだけをModの資産として扱う。Manifestにない外部URLをアセット参照先として受け付けない。

### 5.3 Mod IDとコンテンツID

- `mod.json`の`id`は`[a-z0-9][a-z0-9._-]{2,63}`に適合すること。
- コンテンツIDは`<mod-id>:<path>`形式。例: `studio.robot:energy_sword`。
- `path`は小文字英数字、`_`、`-`、`/`を使用できる。先頭・末尾の`/`、空セグメント、`.`、`..`は禁止。
- 他Modの名前空間を登録・上書きしてはならない。
- 同一IDの重複登録はエラー。上書きは明示的なOverride APIが将来追加されない限り禁止。

### 5.4 Manifest

```json
{
  "schema_version": 1,
  "id": "studio.robot",
  "name": "Robot Pack",
  "version": "1.0.0",
  "author": "Example Developer",
  "description": "Adds a robot entity.",
  "license": "MIT",
  "mod_type": "hybrid",
  "game_compatibility": {
    "min": "1.0.0",
    "max_exclusive": "2.0.0"
  },
  "api_compatibility": "^1.0.0",
  "entry": "scripts/main.js",
  "dependencies": {
    "required": {},
    "optional": {}
  },
  "load_after": [],
  "permissions": [
    "assets.read",
    "content.entities.register",
    "entities.read",
    "entities.spawn",
    "events.subscribe",
    "storage.read",
    "storage.write"
  ]
}
```

ManifestはZod schemaで検証し、未知フィールドは原則拒否する。`mod_type`は`data`、`script`、`hybrid`のいずれか。`entry`は`script`と`hybrid`で必須、`data`では禁止する。

`api_compatibility`はSemVer range。`game_compatibility.max_exclusive`は排他的上限とする。ゲーム互換性とMod API互換性は別々に判定する。

### 5.5 アーカイブ安全性

ZIP展開前・展開中に以下を検証する。

- 絶対パス、`..`、ドライブ文字、UNCパス、NUL、パス正規化後の重複を拒否。
- シンボリックリンク、特殊ファイル、暗号化ZIPを拒否。
- 展開後ファイル数、個別ファイルサイズ、合計展開サイズ、圧縮率に上限を設ける。
- Manifestのサイズ上限を設ける。
- MIMEや拡張子だけで安全と判定しない。内容形式を検査する。
- SHA-256でパッケージと個別ファイルの整合性を記録できるようにする。
- ハッシュは破損検出用であり、発行者の真正性を保証しない。配布サーバー導入時は署名方式を別途設計する。

初期上限値は以下を出発点とし、実機試験で調整する。

| 項目 | 初期上限案 |
|---|---:|
| Manifest | 64 KiB |
| パッケージ圧縮後 | 100 MiB |
| 展開後合計 | 250 MiB |
| ファイル数 | 2,000 |
| 単一JSONファイル | 2 MiB |
| Scriptバンドル | 2 MiB |

## 6. Modロード・ライフサイクル

### 6.1 状態

```ts
type ModState =
  | "discovered"
  | "validating"
  | "validated"
  | "waiting_permissions"
  | "resolving_dependencies"
  | "registering_data"
  | "starting_runtime"
  | "loading"
  | "enabled"
  | "disabling"
  | "disabled"
  | "failed"
  | "unloaded";
```

状態遷移はLoaderだけが管理し、Mod自身が状態を書き換えてはならない。

### 6.2 起動順

1. パッケージ検出
2. ZIP構造検査・安全な展開
3. Manifest検証
4. ゲームバージョン/API互換性検査
5. 依存Modの存在・バージョン・競合検査
6. 必要権限の確認（未承認権限は既定拒否）
7. 依存グラフをトポロジカルソート
8. Data Modのアセット・定義登録
9. Script ModのWorker/QuickJS Runtime起動
10. SDK Bridge注入
11. Modの`onLoad`実行
12. 全登録が成功したModの`onEnable`実行
13. ゲームプレイ可能状態へ移行

データ登録とRuntime初期化の間に失敗した場合、該当Modが登録したID・アセット・イベント購読をトランザクション的にロールバックする。

### 6.3 停止・アンロード

- `onDisable`を呼び出す。
- イベント購読とInterceptorを解除する。
- Schedulerタスクと未完了API Requestをキャンセルする。
- Mod所有のEntity/UI/登録コンテンツをポリシーに従って解除する。
- Asset参照を解放し、不要になったGPUリソースを破棄する。
- QuickJS Runtimeをdisposeし、Workerをterminateする。
- Mod専用Storageはアンインストール時も明示的な削除操作がない限り保持する。

`onDisable`が制限時間内に完了しない場合はWorkerを強制終了し、ホスト側の所有リソースをクリーンアップする。

## 7. Script Runtime仕様

### 7.1 実行環境

- Script Mod 1つにつきDedicated Web Workerを1つ割り当てる。
- Worker内でMod専用QuickJS WASMモジュール/Runtimeを生成する。
- QuickJS RuntimeはMod間で共有しない。
- Workerにはゲーム本体のオブジェクト、DOM、Renderer、Scene、Windowへの参照を渡さない。
- ModコードはSDK CLIで単一JavaScriptファイルにBundleする。
- Runtimeへの動的な外部モジュールImport、Node.js `require`、任意URL Importは初期版で禁止する。
- Worker間で直接通信させない。Mod間連携は公開イベント/APIを介する。

### 7.2 SDK Bridge

QuickJSのグローバル領域には、ホストが提供する最小のBridgeだけを注入する。BridgeはRPC要求の送信、応答の受信、ログ送信などに限定する。Modに`postMessage`やWorkerのグローバルオブジェクトを直接公開しない。

Mod APIの関数はSDK内でPromiseベースのクライアント関数に変換される。実際の処理は必ずMain ThreadのMod API Hostで権限とスキーマを再検証してから実行する。

### 7.3 Promise/RPC

- 各RPCに一意な`requestId`を付ける。
- Workerごとにホスト側で`modId`と`sessionId`を固定し、受信メッセージ内の`modId`を信用しない。
- 1 Modあたりの未完了RPC数に上限を設ける。
- 応答待ちタイムアウト後の遅延応答は破棄する。
- Runtime破棄時に全Promiseを`MOD_UNLOADED`でrejectする。
- RPCの引数・結果はJSON互換のPlain Dataだけを許可する。関数、DOM、Three.jsオブジェクト、循環参照は送らない。

### 7.4 実行制限

初期値は保守的な暫定値とし、プロファイリング後にデバイス別プロファイルを設ける。

| 制限 | 初期値案 | 補足 |
|---|---:|---|
| QuickJS Heap | 32 MiB / Mod | WASM/Worker全体の実メモリとは別 |
| QuickJS Stack | 512 KiB / Mod | RuntimeのAPIで設定 |
| 1イベントのSoft CPU Budget | 4 ms | 割り込みHandlerで監視 |
| 1イベントのHard Timeout | 50 ms | ホスト側WatchdogでWorker終了 |
| API呼び出し | 120回/秒 | バースト上限も別途設定 |
| 未完了RPC | 32件 | 超過時は`RATE_LIMITED` |
| Event Listener | 128件 | Mod単位 |
| Interceptor | 16件 | Mod単位 |
| イベントキュー | 256件 | 超過時は低優先通知を集約/破棄 |
| Mod Tick | 最大20 Hz | 描画フレームごとのコールバックは禁止 |

QuickJSのInterrupt Handlerは実行中コードを定期的に中断するために使用する。ホストWatchdogは別スレッド相当のメインスレッドタイマーからWorkerを停止する。これらは完全なリアルタイム保証ではなく、ブラウザのスケジューリング遅延を考慮する。

## 8. セキュリティと権限

### 8.1 権限モデル

- Manifestの`permissions`は要求権限であり、付与済み権限ではない。
- ユーザーが許可した権限のみ有効にする。
- 未知の権限名は拒否し、警告する。
- API Hostは呼び出しごとに実行Workerに対応するMod ID、付与権限、引数Schemaを検査する。
- 権限は最小単位で付与し、ワイルドカード許可を初期版で設けない。

| 権限 | 用途 |
|---|---|
| `events.subscribe` | 通知イベント購読 |
| `events.intercept.<event>` | 指定されたInterception可能イベントへの介入 |
| `entities.read` | Entity情報取得 |
| `entities.spawn` | 許可されたEntity Typeの生成 |
| `entities.modify` | Entity Transform等の変更 |
| `entities.remove` | Entity削除 |
| `world.read` | 公開されたWorld情報の取得 |
| `world.modify` | 明示的に公開されたWorld操作 |
| `content.items.register` | Item定義登録 |
| `content.entities.register` | Entity Type定義登録 |
| `assets.read` | パッケージ内アセット利用 |
| `ui.register` | 宣言型UI登録 |
| `audio.play` | 公開Audio API経由の再生 |
| `storage.read` | 自Modの保存領域読み取り |
| `storage.write` | 自Modの保存領域書き込み |

### 8.2 初期版で公開しない能力

`fetch`、`XMLHttpRequest`、`WebSocket`、Node.js API、任意ファイルアクセス、DOMアクセス、任意URL読込、任意のWorker生成、ゲーム内部グローバル、Three.js内部オブジェクト、WebGLコンテキストは公開しない。

### 8.3 CSPとWASM

本体のContent Security Policyは可能な限り厳しくする。QuickJS WASMのコンパイルに必要な場合は`wasm-unsafe-eval`の可否を配備環境で検証し、一般的なJavaScript `eval`を許可する`unsafe-eval`へ安易に拡張しない。CSPだけをサンドボックスの代替にしない。

### 8.4 脅威と対策

| 脅威 | 対策 |
|---|---|
| 無限ループ | QuickJS割り込み + Worker Watchdog |
| メモリ枯渇 | QuickJS Heap/Stack制限、ModごとのWorker |
| 権限逸脱 | Main Threadで毎回権限検証 |
| RPC偽装 | Worker参照からMod IDを特定、session/request ID検証 |
| ZIP Slip/Zip Bomb | パス正規化、展開量・圧縮率制限 |
| 不正アセット | 形式/サイズ/寸法/構造検査 |
| Mod間干渉 | Runtime、名前空間、Storageの分離 |
| RPC DoS | Rate Limit、Outstanding数、キュー上限 |
| エラー連鎖 | Mod単位の隔離・Quarantine |

WebAssemblyの隔離はホストAPIを通じたアクセスを制限するための仕組みであり、アプリケーション側の権限検証・リソース制限を不要にするものではない。

## 9. Runtime通信プロトコル

### 9.1 共通Envelope

```ts
interface RpcEnvelope<T> {
  protocolVersion: 1;
  sessionId: string;
  requestId: number;
  type: "API_REQUEST";
  method: string;
  args: T;
}

interface RpcResult<T> {
  protocolVersion: 1;
  sessionId: string;
  requestId: number;
  type: "API_RESULT";
  ok: boolean;
  result?: T;
  error?: {
    code: string;
    message: string;
    retryable: boolean;
  };
}
```

Event通知は`EVENT`、初期化は`INIT`、準備完了は`READY`、停止は`SHUTDOWN`、ログは`LOG`メッセージとする。各メッセージはZodで検証する。

### 9.2 エラーコード

- `PERMISSION_DENIED`
- `INVALID_ARGUMENT`
- `NOT_FOUND`
- `CONFLICT`
- `DEPENDENCY_MISSING`
- `API_VERSION_MISMATCH`
- `RATE_LIMITED`
- `REQUEST_TIMEOUT`
- `MOD_UNLOADED`
- `RUNTIME_TERMINATED`
- `INTERNAL_ERROR`

エラー本文に内部パス、秘密情報、スタック上の機密値を含めない。開発モードでは追加診断情報を表示できる。

## 10. Mod API v1

### 10.1 API設計ルール

- すべてのAPIは`@game/mod-sdk`経由で利用する。
- Modに公開する型はDTO（Plain Object）であり、Three.jsの型を含めない。
- Entityは文字列IDで参照する。内部クラス参照を返さない。
- 変更操作はAPI Hostを通す。読み取り結果もスナップショットとして返す。
- APIは非同期Promiseを基本とする。高頻度操作はBatch APIを用意し、細かいRPC連打を避ける。

### 10.2 ライフサイクルAPI

```ts
interface ModLifecycle {
  onLoad(handler: () => void | Promise<void>): void;
  onEnable(handler: () => void | Promise<void>): void;
  onDisable(handler: () => void | Promise<void>): void;
  onUnload(handler: () => void | Promise<void>): void;
}
```

各Hookは1 Modにつき1回だけ登録できる。`onLoad`は登録処理、`onEnable`はゲームとの接続開始、`onDisable`は購読・タスク停止、`onUnload`は最終クリーンアップに用いる。

### 10.3 ログ・メタデータ・設定・保存

- `mod.info`: ID、名前、バージョン、API互換性など読み取り専用情報。
- `mod.log(level, message, data?)`: ログ出力。巨大データや機密情報は除去する。
- `mod.config.define(schema)`: 設定項目を宣言し、ゲーム本体UIで編集可能にする。
- `mod.storage.get(key)` / `set(key, value)` / `delete(key)`: 自Modの名前空間だけに保存する。
- StorageはJSON互換値のみ。初期上限はModごと5 MiBを目安にし、クォータ超過は明確なエラーを返す。

### 10.4 Event API

```ts
interface EventAPI {
  on<K extends GameEventName>(
    name: K,
    handler: (event: GameEventMap[K]) => void | Promise<void>
  ): Unsubscribe;

  intercept<K extends InterceptableEventName>(
    name: K,
    handler: (event: GameEventMap[K]) => InterceptResult | Promise<InterceptResult>,
    options?: { priority?: number }
  ): Unsubscribe;
}
```

イベントは以下の3種類に分類する。

1. **通知型**: 発生後の事実を通知する。ゲーム処理を待たせない。
2. **Interceptor型**: ゲーム処理の確定前に、許可された値のPatchまたはCancelを返せる。対象イベントだけに限定し、期限付きで逐次実行する。
3. **内部型**: Modには公開しない。

Interceptorの実行順は`priority`降順、同値の場合はModロード順、登録順とする。Interceptorは対象イベントのDTOを受け取り、許可されたPatch Schemaに適合する結果だけを返せる。任意のゲーム状態を書き換えることは禁止する。

初期版のInterceptor候補は、ゲーム仕様に存在する場合の`entity.beforeSpawn`、`entity.beforeRemove`など低頻度の操作に限る。描画フレーム、物理ステップ、毎フレーム入力処理への同期Interceptorは禁止する。Interceptorのタイムアウト時はイベントごとのポリシー（fail-open/fail-closed）を適用し、初期値はゲーム本体側で明示する。

通知イベントの標準候補:

- `game.ready`
- `world.loaded` / `world.unloaded`
- `entity.spawned` / `entity.removed` / `entity.updated`
- `player.joined` / `player.left`（プレイヤー概念がある場合）
- `ui.action`
- `mod.enabled` / `mod.disabled`

イベント名とPayloadはAPIバージョン内で固定し、削除・破壊的変更はMajor更新とする。

### 10.5 Content Registry API

- `mod.content.registerItem(definition)`
- `mod.content.registerEntityType(definition)`
- `mod.content.registerUI(definition)`

登録定義はJSON互換の宣言型オブジェクトとし、Zodで検証する。登録時にはMod ID名前空間を強制し、ID衝突、未知フィールド、参照先不在を拒否する。

Entity Type定義はモデルAsset ID、表示名、許可されたコンポーネント/属性、初期Transformなどに限定する。任意のJS関数を定義データ内に埋め込まない。

### 10.6 Entity API

```ts
interface EntityAPI {
  get(entityId: string): Promise<EntitySnapshot | null>;
  query(filter: EntityQuery): Promise<EntitySnapshot[]>;
  spawn(typeId: ContentId, options: SpawnOptions): Promise<string>;
  setTransform(entityId: string, value: TransformDTO): Promise<void>;
  setVelocity(entityId: string, value: Vector3DTO): Promise<void>;
  remove(entityId: string): Promise<void>;
}
```

`EntitySnapshot`は読み取り専用DTO。`setVelocity`はゲームに物理/速度概念がある場合のみ公開する。すべてのMutationは対象Entityの所有権・存在・操作可能状態を確認する。Modが作成したEntityには所有者Mod IDを記録し、アンロード時の処理を決定できるようにする。

### 10.7 World API

World APIはゲームが実際に提供する概念だけを公開する。v1の基礎APIは`getInfo()`、`queryEntities()`等の読み取り操作と、ゲーム固有の明示的なMutationに限定する。未実装のブロック、チャンク、地形などの概念を汎用APIとして先に約束しない。

### 10.8 Asset API

```ts
interface AssetAPI {
  get<T extends AssetKind>(id: ContentId): Promise<AssetHandle<T>>;
}
```

AssetHandleは不透明なID/メタデータだけを持ち、Three.jsのTexture、Material、Object3Dを返さない。AssetはModパッケージ内のパスにのみ解決する。Asset Managerがキャッシュ、所有権、参照カウント、解放を管理する。

### 10.9 UI API

UIは宣言型Component Treeで登録する。許可コンポーネントはText、Image、Button、Slider、Toggle、List、Panel等のゲーム本体が実装したものに限る。HTML、任意DOM、任意CSS、イベントハンドラ文字列、外部URL埋め込みは禁止する。操作はAction IDとしてSDKへ返し、Game API Hostが対応するModハンドラへ通知する。

### 10.10 Scheduler API

- `mod.scheduler.every(intervalMs, callback)`
- `mod.scheduler.cancel(taskId)`

最小間隔は50msを初期値とする。ゲームの描画FPSとは同期しない。コールバックに渡す`deltaMs`は実測値であり、厳密なリアルタイム保証はしない。停止・アンロード時にタスクをすべて解除する。

### 10.11 Audio API

Audio APIは`assets.read`と`audio.play`権限を要求する。再生対象はパッケージ内のAudio Asset IDに限定し、任意URLを受け取らない。音量、ループ、位置などの制御項目はゲーム本体のAudio実装に合わせて定義する。

## 11. Data Mod仕様

- JSONはUTF-8で、重複キーを拒否する。
- 全JSONファイルをZodで検証してからRegistryに登録する。
- 数値は有限値のみ。NaN、Infinity、負数不可の項目を明示する。
- Asset参照は同一ModのAsset IDまたは明示的に依存関係で許可された他ModのIDに限る。
- 定義同士の循環参照を検出する。
- Script実行前にData Mod登録が完了していなければならない。
- 登録失敗時はそのModの登録をロールバックする。

## 12. 依存関係とロード順

Manifestでは以下をサポートする。

- `dependencies.required`: 必須ModとSemVer range
- `dependencies.optional`: 任意ModとSemVer range
- `load_after`: バージョン依存を伴わないロード順制約

必須依存が欠落または不適合ならModをロードしない。依存グラフに循環があれば循環に含まれるMod群を失敗扱いにする。`load_after`も含めて有向グラフを構築し、安定したトポロジカルソートを行う。同順位のタイブレークはMod IDの辞書順とする。

依存Modのアンロード時は、依存するModを先にDisableする。任意依存は利用可否をModへ通知する。

## 13. Asset Pipeline

- glTF 2.0 / GLBを標準モデル形式とする。
- `GLTFLoader`、必要に応じて`KTX2Loader`等をゲーム本体側だけで管理する。
- 不明なglTF拡張、許可されていない拡張、過大なメッシュ/テクスチャ/アニメーションはポリシーに従って拒否または警告する。
- 外部URI依存を禁止し、パッケージ内相対参照に限定する。
- ImageBitmap、Texture、Geometry、Material等のGPU/メモリリソースをAsset Managerで所有し、アンロード時に適切に破棄する。
- キャッシュキーはパッケージハッシュ + Asset Pathとする。
- ModがAsset Handleを保持していても、Runtime終了後はホスト側で無効化する。

## 14. エラー処理・ログ・隔離

- Script例外、Promise rejection、RPC失敗、Interceptor timeout、メモリ超過をMod単位で捕捉する。
- 繰り返し失敗するModは`failed`または`quarantined`にし、そのセッション中の自動再起動を禁止する。
- 失敗Modが登録したイベント購読、タスク、所有リソースをクリーンアップする。
- ModエラーはMod ManagerにID、段階、エラーコード、短い説明、詳細ログ（開発モード）を表示する。
- ゲーム本体の内部情報や個人情報をModログに自動付与しない。
- 予期しないホストエラーはModエラーと区別して記録する。

## 15. 保存データと更新

- Mod設定とMod専用StorageはIndexedDBに保存する。
- StorageキーはMod IDで名前空間分離する。
- Mod更新時はStorageのスキーマVersionを持たせ、移行処理はMod SDKの制限されたMigration APIで行う。
- Migration失敗時はバックアップへ戻し、Mod更新を中止する。
- Mod削除時は「Modファイルのみ削除」と「Modデータも削除」を選択可能にする。
- ゲームセーブ内にMod由来コンテンツが含まれる場合、Mod IDとバージョンを記録し、Mod欠落時の表示/読み込み方針をゲーム本体側で定める。

## 16. Mod SDK・CLI

### 16.1 パッケージ

- `@game/mod-sdk`: Mod開発者向け型定義とRuntimeクライアント
- `@game/mod-cli`: create / dev / build / validate / package

### 16.2 CLI

```bash
game-mod create my-mod
game-mod dev
game-mod validate
game-mod build
game-mod package
```

- `create`: Manifest、TypeScript設定、サンプルコードを生成。
- `dev`: ローカルModを開発用ゲームへ読み込み、変更時にRuntimeを安全に再起動。
- `validate`: Manifest、データ、ID、Asset参照、依存関係、権限を検査。
- `build`: TypeScriptを単一JSへBundleし、型検査とLintを実行。
- `package`: `.gmod`を生成し、パス・ハッシュ・容量を最終検証。

### 16.3 Mod開発プロジェクト

```text
my-mod/
├── mod.json
├── package.json
├── tsconfig.json
├── src/
│   └── main.ts
├── data/
└── assets/
```

SDKの型定義は公開APIと同じリポジトリまたは生成工程から配布し、手作業で二重管理しない。

## 17. Mod Manager UI

必須画面:

1. インストール済みMod一覧
2. 有効/無効化
3. Mod情報（名前、作者、バージョン、API互換性）
4. 権限要求とユーザー許可状態
5. 依存不足・競合・ロード順エラー
6. Mod別ログと失敗理由
7. Mod設定
8. 削除時のModデータ保持/削除選択

権限画面では、権限IDだけでなく具体的に何ができるかをユーザー向け文言で表示する。

## 18. テスト要件と受け入れ基準

### 18.1 Unit Test

- Manifest/Zod Schema
- ID・パス検証
- ZIPパストラバーサル検査
- Dependency Resolver
- Permission Resolver
- Content Registry衝突検出
- RPC Schema/Request ID/Session ID
- Cleanup/Resource Ownership

### 18.2 Integration Test

- Data Modのみのロード
- Script Modのみのロード
- Hybrid Modのロード
- 依存Mod順序
- 権限未許可APIの拒否
- Modアンロード後の購読・タスク・Entity・Assetの解放
- 1 Modの例外/タイムアウトが他Modとゲーム本体へ波及しないこと
- 破損ZIP・Zip Bomb・不正glTF・不正JSONの拒否

### 18.3 Security Test

- 無限ループ
- 深い再帰
- 大量Promise/RPC
- 巨大イベント購読
- API権限の偽装
- `../`、絶対パス、重複パス
- 未知のManifest権限
- Runtime外のグローバル/DOM/Node APIへアクセスできないこと
- 外部ネットワークへ直接アクセスできないこと

### 18.4 受け入れ基準

- Modは公開API以外でゲーム内部状態にアクセスできない。
- ゲーム本体のScene/Renderer/Object3DをModに渡さない。
- 権限がないAPI操作は必ず拒否される。
- 1 ModのWorker終了で他ModのRuntimeが終了しない。
- Modアンロード後にそのModのイベント購読、Scheduler、所有Resourceが残らない。
- APIバージョン不一致はロード前に検出される。
- Vite Buildに加えてTypeScript型検査がCIで成功する。
- 上記テストを自動化し、リリースごとに実行する。

## 19. 実装フェーズ

### Phase 1: Package & Data Mod

- `.gmod` ZIP reader、安全な展開、Manifest schema
- Mod Registry、ID namespace
- Data Mod schemaとAsset Registry
- Mod Managerの基本一覧

### Phase 2: API Host

- Mod API DTOとZod schema
- EventBus
- Entity/World/Asset API
- Permission Manager
- API versioning

### Phase 3: Script Runtime

- Worker Manager
- QuickJS WASM integration
- SDK BridgeとRPC
- time/memory/rate limits
- Mod単位のfailure isolation

### Phase 4: SDK & CLI

- `@game/mod-sdk`
- `@game/mod-cli`
- TypeScript build/bundle
- `dev`、`validate`、`package`
- サンプルModとドキュメント

### Phase 5: Production Hardening

- セキュリティテスト、Fuzzing
- 負荷測定とデバイス別Budget調整
- Storage migration
- Mod Manager UI完成
- パッケージ署名/配布Registryは別仕様として検討

## 20. v1の明示的な設計判断

| 項目 | v1決定 |
|---|---|
| 実行環境 | ブラウザ |
| Mod言語 | TypeScriptで開発、JavaScriptにBundle |
| 実行Runtime | QuickJS WASM |
| 隔離単位 | ModごとのDedicated Worker + QuickJS Runtime |
| Mod形式 | ZIPベース`.gmod` |
| Data定義 | JSON + Zod |
| モデル | glTF 2.0 / GLB |
| API境界 | SDK経由のDTO/RPCのみ |
| 描画API | Three.jsオブジェクトを非公開 |
| ネットワーク | Modから直接利用不可 |
| ファイル | ModパッケージとMod専用Storageのみ |
| イベント | 通知型 + 限定された低頻度Interceptor |
| マルチプレイ | v1対象外 |

## 21. 実装前にゲーム側で確定が必要な項目

本仕様はModシステム側の基準を定めるが、次のゲーム固有モデルはゲーム本体に合わせて確定する。

1. Entityの実際の概念、Component、所有権、生成/削除条件
2. Worldが持つデータと変更可能な操作
3. Item/Entity/UIの登録可能な定義項目
4. 物理演算・プレイヤー・Audioの有無とAPI
5. セーブデータにMod ID/Versionをどう記録するか
6. 対応ブラウザ・最低スペック・モバイル対応の有無
7. 想定Mod数とアセット総量

これらを確定するまでは、`world.modify`や`entities.setVelocity`などのAPIを「ゲームが対応している」と断定せず、能力が存在する場合にのみ公開する。

## 22. 参考資料

- QuickJS Emscripten Runtime: https://github.com/justjake/quickjs-emscripten/blob/main/doc/quickjs-emscripten-core/classes/QuickJSRuntime.md
- WebAssembly Security: https://webassembly.org/docs/security/
- Three.js GLTFLoader: https://threejs.org/docs/pages/GLTFLoader.html
- Vite TypeScript Features: https://vite.dev/guide/features
- Zod: https://zod.dev/
- MDN Dedicated Worker postMessage: https://developer.mozilla.org/en-US/docs/Web/API/DedicatedWorkerGlobalScope/postMessage
- MDN Content Security Policy: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy

---

**仕様状態:** この文書は実装開始に使えるv1基準案である。ただし「完璧」を保証するものではなく、ゲーム固有のEntity/World仕様、対象ブラウザ、性能実測、セキュリティテストに基づいて数値と公開APIを確定・改訂すること。
