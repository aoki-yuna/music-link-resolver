import { Innertube, UniversalCache } from "youtubei.js";
import type { YouTubeCandidate } from "./types.js";

// One shared client: concurrent callers must not race N client creations.
let clientPromise: Promise<Innertube> | null = null;
function client(): Promise<Innertube> {
  clientPromise ??= Innertube.create({
    cache: new UniversalCache(false),
    generate_session_locally: true,
  }).catch((err) => {
    clientPromise = null;
    throw err;
  });
  return clientPromise;
}

function toCandidate(v: any): YouTubeCandidate | null {
  const videoId = v?.id ?? v?.video_id;
  if (!videoId) return null;
  return {
    videoId: String(videoId),
    title: String(v.title?.toString?.() ?? v.title ?? "Unknown"),
    channel: String(v.author?.name ?? v.artists?.[0]?.name ?? v.channel?.name ?? "Unknown"),
    duration: Number(v.duration?.seconds ?? v.duration ?? 0) || 0,
    url: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnail: v.thumbnails?.[0]?.url ?? v.thumbnail?.[0]?.url,
  };
}

/** Search YouTube via InnerTube (the API youtube.com itself uses). No key. */
export async function searchYouTube(query: string, limit: number): Promise<YouTubeCandidate[]> {
  const yt = await client();
  // YouTube Music first: song results carry clean artist/title metadata.
  try {
    const res: any = await yt.music.search(query, { type: "song" });
    const songs = (res?.songs?.contents ?? []).map(toCandidate).filter(Boolean) as YouTubeCandidate[];
    if (songs.length) return songs.slice(0, limit);
  } catch {
    // Fall through to web search.
  }
  const web: any = await yt.search(query, { type: "video" });
  return ((web.videos ?? []).map(toCandidate).filter(Boolean) as YouTubeCandidate[]).slice(0, limit);
}
