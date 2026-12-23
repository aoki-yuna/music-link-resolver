# music-link-resolver

[![CI](https://github.com/aoki-yuna/music-link-resolver/actions/workflows/ci.yml/badge.svg)](https://github.com/aoki-yuna/music-link-resolver/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)

Resolve **Spotify, SoundCloud, Deezer, and Apple Music** track links to a playable **YouTube** match — with **no API key**, no OAuth app, and no Lavalink node.

Built for Discord music bots and any app that receives a link from one platform but plays audio from YouTube.


## 日本語

### 概要

Spotify / SoundCloud / Deezer / Apple Music の楽曲リンクを、APIキーなしで
再生可能な YouTube 動画に解決する TypeScript ライブラリ + CLI です。
Discord 音楽ボットなど、別プラットフォームのリンクを受け取って YouTube で
再生するアプリ向けに作りました。

### 使い方

```bash
bun add github:aoki-yuna/music-link-resolver
bunx --package github:aoki-yuna/music-link-resolver music-link-resolver https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT
```

ライブラリからは `resolveMusicLink(url)` を呼ぶだけです。候補はタイトル・
アーティスト・再生時間の近さでスコアリングされ、`confidence`（0〜1）付きで
返ります。詳しい API は下の英語ドキュメントを参照してください。
不具合報告や提案は Issue へ、日本語でも英語でも大丈夫です。

## Install

```bash
bun add github:aoki-yuna/music-link-resolver
# or
npm install github:aoki-yuna/music-link-resolver
```

## Library usage

```ts
import { resolveMusicLink } from "music-link-resolver";

const { source, match, candidates } = await resolveMusicLink(
  "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
);

console.log(source); // { provider: "spotify", title: "Never Gonna Give You Up", ... }
console.log(match?.url); // https://www.youtube.com/watch?v=dQw4w9WgXcQ
console.log(match?.confidence); // 0..1
```

## CLI usage

```bash
bunx --package github:aoki-yuna/music-link-resolver music-link-resolver https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT
# Never Gonna Give You Up (spotify)
#   -> Rick Astley - Never Gonna Give You Up (Official Video) [Rick Astley]
#      https://www.youtube.com/watch?v=dQw4w9WgXcQ  confidence 0.85

bunx --package github:aoki-yuna/music-link-resolver music-link-resolver https://www.deezer.com/track/3135556 --json
```

## API

| Export | Description |
| --- | --- |
| `resolveMusicLink(url, options?)` | Full pipeline: source metadata → YouTube search → ranked candidates. |
| `detectProvider(url)` | `"spotify" \| "soundcloud" \| "deezer" \| "apple-music" \| "youtube" \| null` |
| `scoreCandidate(source, candidate)` | Pure 0..1 match score for one candidate. |
| `rankCandidates(source, candidates)` | Score and sort candidates, best first. |
| `normalize(text)` | Lowercase, strip accents/features/punctuation for comparison. |

`options`: `{ limit?, timeoutMs?, fetch?, search? }` — inject `fetch`/`search` for tests or proxies.

`ResolveResult`: `{ source, match, candidates }` where each candidate carries
`videoId`, `title`, `channel`, `duration` (seconds), `url`, `thumbnail`, and `confidence`.

## How it works

1. **Source metadata, keylessly.** Spotify and SoundCloud expose public oEmbed
   endpoints; Deezer's public API needs no key and returns artist + duration;
   Apple Music links carry the title in the URL slug, enriched via the keyless
   iTunes Search API.
2. **YouTube search via InnerTube** ([youtubei.js](https://github.com/LuanRT/YouTube.js)) —
   the same internal API youtube.com uses. YouTube Music song results are tried
   first for clean artist/title metadata, then regular video search.
3. **Confidence scoring.** Title and artist token overlap, duration proximity,
   a bonus for official uploads, and penalties for live/cover/karaoke/remix
   variants that the source track does not ask for.

## Limitations

- Spotify oEmbed exposes the title but not the artist or duration, so Spotify
  matches rely on title search; Deezer/Apple Music matches score higher.
- Playlists and albums are out of scope — single track links only.
- InnerTube is an unofficial API; if YouTube changes it, search may need an
  upstream youtubei.js update. The `search` option lets you plug in a fallback.
- This library resolves links; it does not download or stream audio.

## Development

```bash
bun install
bun run typecheck
bun test
bun run cli https://www.deezer.com/track/3135556
```

## License

[MIT](LICENSE) © aoki-yuna
