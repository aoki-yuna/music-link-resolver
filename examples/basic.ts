import { resolveMusicLink } from "../src/index.js";

const links = [
  "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
  "https://www.deezer.com/track/3135556",
];

for (const link of links) {
  const { source, match } = await resolveMusicLink(link);
  console.log(`${source.provider}: ${source.artist ?? ""} ${source.title} -> ${match?.url} (${match?.confidence})`);
}
