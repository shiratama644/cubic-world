# ADR-0015: 保存は IndexedDB に一本化する（v1 はサーバーを持たない）

**Date**: 2026-11-30
**Status**: accepted（[ADR-0009](./0009-storage-keys-and-versioning.md) の**保存先だけ**を置き換え。キー名と版の持ち方は有効）
**Deciders**: 利用者・Agent
**Related**: [ADR-0009](./0009-storage-keys-and-versioning.md)・[ADR-0014](./0014-official-mod-catalog.md)

## Context

ADR-0009 は保存の**キーの形**（`cubicworld:settings` / `cubicworld:layout`、版はキー名ではなく値の中）を
決めましたが、保存先は `localStorage` のままでした。利用者から保存先について指示がありました。

> すべて IndexedDB にしたい。それか、サーバーサイドの PostgresDB

「すべて」なので、設定・レイアウト・Mod のデータに加えて、**Mod のパッケージ本体と配布カタログの写し**も
同じ場所に置くことになります。Postgres はサーバーが要りますが、このアプリは**オフラインで起動できる**
必要があります（Cloudflare Pages の静的配信。[`../ops/CLOUDFLARE_PAGES.md`](../ops/CLOUDFLARE_PAGES.md)）。

## Decision

1. **保存先は IndexedDB に一本化します**（DB 名 `cubicworld`、version 1）。`localStorage` は使いません
   （移行のときだけ読みます）。
2. **ストアは 4 つ**にします。

   | ストア | キー | 値 |
   | :--- | :--- | :--- |
   | `kv` | ADR-0009 のキーをそのまま（`cubicworld:settings` / `cubicworld:layout` / `<modid>:<ストア>`） | `{ version, … }` の JSON |
   | `mods` | `<modid>` | `{ manifest, enabled, source: "official" \| "dev", installedAt, updatedAt, sha256 }` |
   | `files` | `<modid>:<path>` | パッケージの中身（`Blob`） |
   | `catalog` | `official` | `{ fetchedAt, mods: [...] }`（配布一覧の最後に取れた写し） |

3. **キー名と版の持ち方は変えません**（ADR-0009 の規則を維持）。版は値の `version`、移行は `storage:migrate`。
4. **起動順は「保存を開く → 読む → レジストリを確定」**（[`../arch/mods.md`](../arch/mods.md) §4）。
   読み込みは起動時に 1 回だけ。以降は**メモリを正**とし、書き込みは非同期にまとめて流します
   （`watch` の通知は同期のまま。保存の完了を待たせない）。
5. **v1 はサーバー側の DB を持ちません。** アカウント・端末間の同期・共有が必要になった時点で、
   サーバー側（Postgres など）を別 ADR で決めます。クライアントの保存はサーバー無しで完結させます。
6. **移行**: 初回起動で `localStorage` の 2 キー（`cubicworld:settings` / `cubicworld:layout`）を読み、
   `kv` に写してから旧キーを消します。移行に失敗したら旧キーは消さず、メモリで動かして 1 回だけ知らせます。
7. **容量を見てから入れる**: `navigator.storage.estimate()` で残量を確かめ、Mod のインストール前に
   足りるかを見ます。`navigator.storage.persist()` を要求し、断られても続行します（その旨を Mod 画面に出す）。

## Alternatives Considered

### Alternative 1: `localStorage` のまま（ADR-0009 を維持）

**却下**。5 MiB 程度の上限があり、Mod のパッケージ（ZIP・アイコン・スクリーンショット）を置けません。
同期 API なので書き込みが UI を止める点も、Mod が増えると効いてきます。

### Alternative 2: OPFS（Origin Private File System）にする

**却下（今は）**。ファイルの読み書きには向きますが、**キーと値の索引**（設定・カタログ）には
IndexedDB の方が素直で、両方を併用すると「どこに何があるか」が 2 か所に分かれます。
大きなバイナリが主になったら、その部分だけ OPFS へ逃がす判断を別 ADR で行います。

### Alternative 3: Postgres を最初から持つ（設定もサーバーに置く）

**却下**。オフライン起動が要件なので、サーバーが無いと設定が読めない設計は成り立ちません。
サーバーは「配布」と「同期」のためのもので、**起動の前提にはしない**方針にします。

## Consequences

### Positive

- 容量の壁が実質的に消え、**Mod のパッケージとカタログの写し**を同じ場所に置ける。
- `Blob` をそのまま保存できるので、ZIP を毎回展開し直さなくてよい。
- トランザクションがあるので、「Mod を入れる」が中途半端な状態になりにくい。

### Negative

- すべての読み書きが非同期になる。起動順（確定より前に読む）を守らないと**既定値で確定してしまう**。
- Safari は長期間使わないサイトの IndexedDB を消すことがある（`persist()` を要求しても保証されない）。
- DevTools でのぞくのは `localStorage` より面倒（Application > IndexedDB）。

### Risks

- **起動順の取り違え**: 保存を開く前に画面を確定すると、毎回既定値に戻る。→ T1 のテストで
  「保存を開く前は確定しない」を確かめる。
- **移行の取りこぼし**: 旧キーを消してから書き込みに失敗すると設定が消える。→ 写し終わってから消し、
  失敗したら旧キーを残す（決定 6）。

## Related

- キーと版: [ADR-0009](./0009-storage-keys-and-versioning.md)
- 仕様: [`../arch/mods.md`](../arch/mods.md) §9（保存）、[`../arch/content/storage.yml`](../arch/content/storage.yml)
- 配布: [ADR-0014](./0014-official-mod-catalog.md)
