import type { Provider, SourceTrack } from "./types.js";

export function detectProvider(input: string): Provider | null {
  let host: string;
  try {
    host = new URL(input).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (host === "open.spotify.com" || host === "spotify.link") return "spotify";
  if (host === "soundcloud.com" || host.endsWith(".soundcloud.com")) return "soundcloud";
  if (host === "deezer.com" || host.endsWith(".deezer.com")) return "deezer";
  if (host === "music.apple.com") return "apple-music";
  if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be") return "youtube";
  return null;
}

async function getJson(fetchFn: typeof fetch, url: string, timeoutMs: number): Promise<any> {
  const res = await fetchFn(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { accept: "application/json", "user-agent": "music-link-resolver/0.1 (+https://github.com/DreamLikeAmonster/music-link-resolver)" },
  });
  if (!res.ok) throw new Error(`GET ${new URL(url).hostname} failed with HTTP ${res.status}`);
  return res.json();
}

/** Spotify's public oEmbed endpoint: title only, no key. Artist is recovered
 *  from the embed title when present, otherwise left undefined. */
async function spotify(url: string, fetchFn: typeof fetch, timeoutMs: number): Promise<SourceTrack> {
  const j = await getJson(fetchFn, `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`, timeoutMs);
  if (!j.title) throw new Error("Spotify oEmbed returned no title for this link");
  return { provider: "spotify", url, title: String(j.title), thumbnail: j.thumbnail_url };
}

async function soundcloud(url: string, fetchFn: typeof fetch, timeoutMs: number): Promise<SourceTrack> {
  const j = await getJson(fetchFn, `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(url)}`, timeoutMs);
  if (!j.title) throw new Error("SoundCloud oEmbed returned no title for this link");
  // oEmbed titles are usually "Artist - Title"; author_name carries the uploader.
  const [maybeArtist, ...rest] = String(j.title).split(" - ");
  const hasSplit = rest.length > 0;
  return {
    provider: "soundcloud",
    url,
    title: hasSplit ? rest.join(" - ") : String(j.title),
    artist: hasSplit ? maybeArtist : j.author_name,
    thumbnail: j.thumbnail_url,
  };
}

/** Deezer's public API needs no key and exposes duration + artist. */
async function deezer(url: string, fetchFn: typeof fetch, timeoutMs: number): Promise<SourceTrack> {
  const id = new URL(url).pathname.match(/\/track\/(\d+)/)?.[1];
  if (id) {
    const j = await getJson(fetchFn, `https://api.deezer.com/track/${id}`, timeoutMs);
    if (j.title) {
      return {
        provider: "deezer",
        url,
        title: String(j.title),
        artist: j.artist?.name,
        duration: typeof j.duration === "number" ? j.duration : undefined,
        thumbnail: j.album?.cover_medium,
      };
    }
  }
  const j = await getJson(fetchFn, `https://api.deezer.com/oembed?url=${encodeURIComponent(url)}`, timeoutMs);
  if (!j.title) throw new Error("Deezer returned no title for this link");
  return { provider: "deezer", url, title: String(j.title), artist: j.author_name, thumbnail: j.thumbnail_url };
}

/** Apple Music has no public oEmbed for tracks; the URL slug carries the
 *  title, and the keyless iTunes Search API fills in artist + duration. */
async function appleMusic(url: string, fetchFn: typeof fetch, timeoutMs: number): Promise<SourceTrack> {
  const u = new URL(url);
  const slug = u.pathname.split("/").filter(Boolean).at(-2) ?? "";
  const term = decodeURIComponent(slug).replace(/-/g, " ").trim();
  if (!term) throw new Error("Could not read a track title from this Apple Music link");
  try {
    const j = await getJson(
      fetchFn,
      `https://itunes.apple.com/search?media=music&entity=song&limit=5&term=${encodeURIComponent(term)}`,
      timeoutMs,
    );
    const hit = (j.results ?? []).find(
      (r: any) => String(r.trackName ?? "").toLowerCase() === term.toLowerCase(),
    ) ?? j.results?.[0];
    if (hit) {
      return {
        provider: "apple-music",
        url,
        title: String(hit.trackName),
        artist: hit.artistName,
        duration: hit.trackTimeMillis ? Math.round(hit.trackTimeMillis / 1000) : undefined,
        thumbnail: hit.artworkUrl100,
      };
    }
  } catch {
    // Fall through to the slug-only result.
  }
  return { provider: "apple-music", url, title: term.replace(/\b\w/g, (c) => c.toUpperCase()) };
}

export async function fetchSourceTrack(
  url: string,
  fetchFn: typeof fetch,
  timeoutMs: number,
): Promise<SourceTrack> {
  switch (detectProvider(url)) {
    case "spotify": return spotify(url, fetchFn, timeoutMs);
    case "soundcloud": return soundcloud(url, fetchFn, timeoutMs);
    case "deezer": return deezer(url, fetchFn, timeoutMs);
    case "apple-music": return appleMusic(url, fetchFn, timeoutMs);
    case "youtube": throw new Error("This is already a YouTube link — nothing to resolve");
    default:
      throw new Error("Unsupported link. Supported: Spotify, SoundCloud, Deezer, Apple Music track URLs");
  }
}
