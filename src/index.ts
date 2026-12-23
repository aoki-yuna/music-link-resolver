import { rankCandidates } from "./match.js";
import { fetchSourceTrack } from "./providers.js";
import { searchYouTube } from "./youtube.js";
import type { ResolveResult, ResolverOptions } from "./types.js";

export { detectProvider } from "./providers.js";
export { normalize, rankCandidates, scoreCandidate } from "./match.js";
export type {
  Provider,
  ResolveResult,
  ResolvedTrack,
  ResolverOptions,
  SourceTrack,
  YouTubeCandidate,
} from "./types.js";

/**
 * Resolve a Spotify / SoundCloud / Deezer / Apple Music track link to the
 * best playable YouTube match, without any API key.
 *
 * ```ts
 * const { source, match } = await resolveMusicLink(
 *   "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
 * );
 * console.log(source.title, "->", match?.url, match?.confidence);
 * ```
 */
export async function resolveMusicLink(url: string, options: ResolverOptions = {}): Promise<ResolveResult> {
  const fetchFn = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? 8000;
  const limit = options.limit ?? 8;
  const search = options.search ?? searchYouTube;

  const source = await fetchSourceTrack(url, fetchFn, timeoutMs);
  const query = [source.artist, source.title].filter(Boolean).join(" ");
  const found = await search(query, limit);
  const candidates = rankCandidates(source, found);
  return { source, match: candidates[0] ?? null, candidates };
}
