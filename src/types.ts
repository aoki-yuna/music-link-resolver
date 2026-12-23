export type Provider = "spotify" | "soundcloud" | "deezer" | "apple-music" | "youtube";

export interface SourceTrack {
  provider: Provider;
  /** Canonical URL the user supplied. */
  url: string;
  title: string;
  artist?: string;
  /** Seconds, when the provider exposes it. */
  duration?: number;
  thumbnail?: string;
}

export interface YouTubeCandidate {
  videoId: string;
  title: string;
  channel: string;
  /** Seconds; 0 when unknown. */
  duration: number;
  url: string;
  thumbnail?: string;
}

export interface ResolvedTrack extends YouTubeCandidate {
  /** 0..1 — how strongly this candidate matches the source track. */
  confidence: number;
}

export interface ResolveResult {
  source: SourceTrack;
  /** Best match, or null when search returned nothing usable. */
  match: ResolvedTrack | null;
  /** All candidates, best first. */
  candidates: ResolvedTrack[];
}

export interface ResolverOptions {
  /** How many YouTube candidates to score. Default 8. */
  limit?: number;
  /** Per-request timeout in ms. Default 8000. */
  timeoutMs?: number;
  /** Inject a fetch implementation (tests, proxies). */
  fetch?: typeof fetch;
  /** Inject a YouTube search implementation (tests, alternate backends). */
  search?: (query: string, limit: number) => Promise<YouTubeCandidate[]>;
}
