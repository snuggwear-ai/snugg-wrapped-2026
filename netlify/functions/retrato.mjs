const sourcesByPath = {
  "/retratos/jacob-kiplimo.jpg": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/Jacob_Kiplimo_at_the_2025_Chicago_Marathon.jpg/960px-Jacob_Kiplimo_at_the_2025_Chicago_Marathon.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/b/b0/Jacob_Kiplimo_at_the_2025_Chicago_Marathon.jpg"
  ],
  "/retratos/tamirat-tola.jpg": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/Tamirat_Tola_2014_Paris_Marathon_t101245.jpg/960px-Tamirat_Tola_2014_Paris_Marathon_t101245.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/c/c3/Tamirat_Tola_2014_Paris_Marathon_t101245.jpg"
  ],
  "/retratos/lucelia-peres.jpg": [
    "https://upload.wikimedia.org/wikipedia/commons/d/d1/Lucelia_peres.jpg"
  ],
  "/retratos/desiree-linden.jpg": [
    "https://upload.wikimedia.org/wikipedia/commons/a/a8/Desiree_Linden.jpg"
  ],
  "/retratos/beatrice-chebet.jpg": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Athletics_at_the_2024_Summer_Olympics_%E2%80%93_Women%27s_5000_metres_podium_-_04.jpg/1280px-Athletics_at_the_2024_Summer_Olympics_%E2%80%93_Women%27s_5000_metres_podium_-_04.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/6/65/Athletics_at_the_2024_Summer_Olympics_%E2%80%93_Women%27s_5000_metres_podium_-_04.jpg"
  ],
  "/retratos/hellen-obiri.jpg": [
    "https://upload.wikimedia.org/wikipedia/commons/9/9e/Helen_Obiri.jpg"
  ]
};

const responseHeaders = {
  "Content-Type": "image/jpeg",
  "Cache-Control": "public, max-age=86400",
  "X-Content-Type-Options": "nosniff"
};

async function loadPortrait(sources) {
  for (const source of sources) {
    try {
      const photo = await fetch(source, {
        signal: AbortSignal.timeout(3600),
        redirect: "error",
        headers: { "User-Agent": "SnuggWrapped/1.0 (https://www.snuggwear.com.br/; Wikimedia Commons artwork)" },
      });
      if (photo.ok && /^image\/jpeg(?:;|$)/i.test(photo.headers.get("Content-Type") || "")) {
        return new Response(photo.body, { headers: responseHeaders });
      }
      if (photo.body) await photo.body.cancel();
    } catch {
      // If a thumbnail is temporarily unavailable, try the credited original.
    }
  }
  return new Response("Retrato indisponível.", { status: 502 });
}

export const config = { path: "/retratos/:arquivo" };

export default async function retrato(request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Método indisponível.", {
      status: 405,
      headers: { Allow: "GET, HEAD" }
    });
  }

  const { pathname } = new URL(request.url);
  if (!Object.hasOwn(sourcesByPath, pathname)) {
    return new Response("Retrato indisponível.", { status: 404 });
  }

  const portrait = await loadPortrait(sourcesByPath[pathname]);
  if (request.method === "HEAD") {
    if (portrait.body) await portrait.body.cancel();
    return new Response(null, { status: portrait.status, headers: portrait.headers });
  }
  return portrait;
}
