# 自前のミニ PC（Docker）での配信

> **当面は配信をしません**（2026-11-30 の指示）。ゲームが遊べる状態になるまでは **WSL 上で動かして確認**し、
> 公開の準備はその後です（T4 は保留）。以下の手順は、そのときに使うための下書きです。
>
> **状態**: 決まっている部分だけを書いた下書きです。ミニ PC の構成は利用者から後で連絡を受けるため、
> スペック・公開方法・ドメイン・証明書・バックアップは**未確定**です（[ADR-0016](../adr/0016-self-hosted-deployment.md) 決定 6）。
> 決まった項目から、この文書の「未確定」を消して具体的な値に置き換えてください。
>
> Cloudflare Pages の手順（[`CLOUDFLARE_PAGES.md`](./CLOUDFLARE_PAGES.md)）は**使いません**（履歴として残しています）。

## 1. 何をどこに置くか

| URL | 中身 | 誰が更新するか |
| :--- | :--- | :--- |
| `/` | アプリ（`bun run build` の `dist`） | デプロイのたび |
| `/mods/catalog.json` | 配布一覧（[`../arch/mods.md`](../arch/mods.md) §18.4 の形） | 配布する Mod を足したとき |
| `/mods/<name>-<version>.zip` | Mod のパッケージ（中に `mod.json`） | 同上 |
| `/mods/icons/<modid>.png` | 一覧に出すアイコン（任意） | 同上 |

- **同一オリジン**に置くので、カタログの `download` は相対パス（`/mods/…`）で書けます（[ADR-0016](../adr/0016-self-hosted-deployment.md) 決定 3）。
- アプリは SPA なので、サーバー側に**フォールバック**（存在しないパスは `index.html` を返す）が要ります。

## 2. Docker の構成（たたき台・未確定）

決まっているのは「Docker（Compose）で、静的配信と TLS 終端を分ける」ところまでです。以下は**たたき台**で、
イメージの版・ポート・ドメインは構成の連絡を受けてから固定します。

```yaml
services:
  web:                       # アプリと配布物を配る
    image: nginx:<版は固定する>
    volumes:
      - ./dist:/usr/share/nginx/html:ro
      - ./mods:/usr/share/nginx/html/mods:ro
    restart: unless-stopped

  proxy:                     # TLS を終端する
    image: <caddy など>:<版は固定する>
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - ./data:/data
    restart: unless-stopped
```

- **版は固定**します（`latest` を使わない）。更新は手元で確かめてから入れ替えます。
- `dist` と `mods` は**ホストのディレクトリをそのまま見せる**だけにします（イメージに焼き込まない）。
  ZIP を足すのにビルドし直さなくて済むためです。
- 秘密情報（証明書の鍵・DNS のトークン）は**リポジトリに置きません**。サーバー上のファイルか、
  環境変数のファイル（`.env` は Git 管理外）に置きます。

## 3. デプロイの手順（骨子）

1. 手元で `bun run build` を実行し、`dist` を作る（`bun run check` を通してから）。
2. `dist` をサーバーの所定のディレクトリへ送る（`rsync` など。方法は未確定）。
3. サーバーで `docker compose up -d`（初回）または `docker compose restart web`（差し替え）。
4. ブラウザで `/` と `/mods/catalog.json` を開き、**キャッシュを消して**確認する。

- 反映は**手動**にします（push で自動デプロイしない）。自前サーバーなので、壊れたビルドが即座に公開されるのを避けます。
- 戻すときは、直前の `dist` を残しておいて差し替えます（`dist.prev` のような名前で 1 世代持つ）。

## 4. Mod を配布に足す手順（骨子）

1. `mod.json` と中身をフォルダで作り、アプリの「開発者向け: フォルダから読み込む」で動作を確かめる。
2. ZIP にまとめ、**SHA-256 を取る**。
3. `catalog.json` に 1 件足す（`version`・`download`・`sha256`・`permissions`・`adds` を書く）。
4. ZIP とアイコンを `/mods/` に置き、`catalog.json` を差し替える。
5. アプリで Mod 画面を開き、一覧に出ること・インストールできること・権限の表示が manifest と一致することを確かめる。

- **自動更新はしません**（[ADR-0014](../adr/0014-official-mod-catalog.md) 決定 4）。
- 版を上げたら `catalog.json` の `version` と `download` を変え、古い ZIP は消さずに残します（戻せるように）。

## 5. 未確定（構成の連絡待ち）

利用者から次の連絡を受けたら、この節を消して上の各節に具体的な値を書きます。

- [ ] ミニ PC のスペック（CPU・メモリ・ディスク）と OS
- [ ] Docker / Docker Compose の版
- [ ] 公開方法（自宅のポート開放 / Cloudflare Tunnel などのトンネル）
- [ ] ドメイン（取得済みか、サブドメインか）
- [ ] 証明書（Let's Encrypt をどのコンテナで取るか）
- [ ] バックアップ（何を・どこへ・どの頻度で）
- [ ] 停電・再起動のあとに自動で立ち上がるか
- [ ] 回線の上り速度（ZIP を配るので、サイズの上限に効く）

## 6. 落ちているときの扱い

- アプリは PWA としてシェルをキャッシュするので、**一度開いたことがあれば**オフラインでも起動します
  （[ADR-0016](../adr/0016-self-hosted-deployment.md) 決定 5）。
- カタログは最後に取れた写しを使います（`catalog` ストア）。取れないときは「最終取得: <日時>」と出ます。
- **新しい Mod のインストールには通信が要ります**。オフラインでは「いまはダウンロードできません」と出します。
