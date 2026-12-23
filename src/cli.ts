#!/usr/bin/env node
import { resolveMusicLink } from "./index.js";

const HELP = `music-link-resolver — resolve a music link to a YouTube match, no API key.

Usage:
  music-link-resolver <spotify|soundcloud|deezer|apple-music track URL> [--json] [--limit N]

Examples:
  music-link-resolver https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT
  music-link-resolver https://www.deezer.com/track/3135556 --json
`;

async function main(argv: string[]): Promise<number> {
  const args = argv.slice(2);
  if (!args.length || args.includes("--help") || args.includes("-h")) {
    console.log(HELP);
    return args.length ? 0 : 1;
  }
  const json = args.includes("--json");
  const limitIdx = args.indexOf("--limit");
  const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) || 8 : 8;
  const url = args.find((a) => a.startsWith("http"));
  if (!url) {
    console.error("Error: pass a track URL. See --help.");
    return 1;
  }
  try {
    const result = await resolveMusicLink(url, { limit });
    if (json) {
      console.log(JSON.stringify(result, null, 2));
    } else if (result.match) {
      const { source, match } = result;
      console.log(`${source.artist ? `${source.artist} — ` : ""}${source.title} (${source.provider})`);
      console.log(`  -> ${match.title} [${match.channel}]`);
      console.log(`     ${match.url}  confidence ${match.confidence.toFixed(2)}`);
    } else {
      console.error("No YouTube match found.");
      return 2;
    }
    return 0;
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    return 1;
  }
}

process.exitCode = await main(process.argv);
