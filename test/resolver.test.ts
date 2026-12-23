import { describe, expect, test } from "bun:test";
import { detectProvider, normalize, resolveMusicLink, scoreCandidate } from "../src/index.js";
import type { YouTubeCandidate } from "../src/index.js";

const mockFetch = (fn: () => Promise<Response>) => fn as unknown as typeof fetch;
const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });

const candidates: YouTubeCandidate[] = [
  { videoId: "live0000001", title: "Rick Astley - Never Gonna Give You Up (Live)", channel: "Some Fan", duration: 300, url: "https://www.youtube.com/watch?v=live0000001" },
  { videoId: "dQw4w9WgXcQ", title: "Rick Astley - Never Gonna Give You Up (Official Video)", channel: "Rick Astley", duration: 213, url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
  { videoId: "karaoke0001", title: "Never Gonna Give You Up Karaoke", channel: "Karaoke World", duration: 213, url: "https://www.youtube.com/watch?v=karaoke0001" },
];

describe("detectProvider", () => {
  test("recognizes supported hosts", () => {
    expect(detectProvider("https://open.spotify.com/track/x")).toBe("spotify");
    expect(detectProvider("https://soundcloud.com/a/b")).toBe("soundcloud");
    expect(detectProvider("https://www.deezer.com/us/track/1")).toBe("deezer");
    expect(detectProvider("https://music.apple.com/us/song/x/1")).toBe("apple-music");
    expect(detectProvider("https://youtu.be/dQw4w9WgXcQ")).toBe("youtube");
    expect(detectProvider("not a url")).toBeNull();
    expect(detectProvider("https://example.com/track/1")).toBeNull();
  });
});

describe("normalize + scoring", () => {
  test("strips accents, features, punctuation", () => {
    expect(normalize("Beyoncé — Halo (feat. Someone)")).toBe("beyonce halo");
  });
  test("official upload beats live and karaoke", () => {
    const source = { provider: "spotify" as const, url: "x", title: "Never Gonna Give You Up", artist: "Rick Astley", duration: 213 };
    const scores = candidates.map((c) => scoreCandidate(source, c));
    expect(scores[1]).toBeGreaterThan(scores[0]);
    expect(scores[1]).toBeGreaterThan(scores[2]);
    expect(scores[1]).toBeGreaterThan(0.8);
  });
});

describe("resolveMusicLink (mocked network)", () => {
  test("spotify oEmbed -> ranked youtube match", async () => {
    const result = await resolveMusicLink("https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT", {
      fetch: mockFetch(async () => jsonResponse({ title: "Never Gonna Give You Up", provider_name: "Spotify" })),
      search: async (query) => {
        expect(query).toContain("Never Gonna Give You Up");
        return candidates;
      },
    });
    expect(result.source.provider).toBe("spotify");
    expect(result.match?.videoId).toBe("dQw4w9WgXcQ");
    expect(result.candidates).toHaveLength(3);
  });

  test("deezer api carries artist + duration into scoring", async () => {
    const result = await resolveMusicLink("https://www.deezer.com/track/3135556", {
      fetch: mockFetch(async () =>
        jsonResponse({ title: "Harder, Better, Faster, Stronger", duration: 226, artist: { name: "Daft Punk" } })),
      search: async () => [
        { videoId: "aaaaaaaaaaa", title: "Daft Punk - Harder, Better, Faster, Stronger (Official Audio)", channel: "Daft Punk", duration: 224, url: "https://www.youtube.com/watch?v=aaaaaaaaaaa" },
      ],
    });
    expect(result.source.artist).toBe("Daft Punk");
    expect(result.source.duration).toBe(226);
    expect(result.match?.confidence).toBeGreaterThan(0.85);
  });

  test("soundcloud oEmbed splits artist - title", async () => {
    const result = await resolveMusicLink("https://soundcloud.com/artist/track", {
      fetch: mockFetch(async () => jsonResponse({ title: "Some Artist - Some Song", author_name: "Some Artist" })),
      search: async () => [],
    });
    expect(result.source.artist).toBe("Some Artist");
    expect(result.source.title).toBe("Some Song");
    expect(result.match).toBeNull();
  });

  test("rejects unsupported and youtube links", async () => {
    await expect(resolveMusicLink("https://example.com/x")).rejects.toThrow("Unsupported link");
    await expect(resolveMusicLink("https://youtu.be/dQw4w9WgXcQ")).rejects.toThrow("already a YouTube link");
  });
});
