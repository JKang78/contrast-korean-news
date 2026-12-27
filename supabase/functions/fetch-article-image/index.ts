import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function resolveImageUrl(src: string, baseUrl: string): string | null {
  if (!src) return null;
  const decodedSrc = src.replace(/&amp;/g, "&").trim();

  if (decodedSrc.startsWith("data:")) return null;

  if (decodedSrc.startsWith("//")) {
    return `https:${decodedSrc}`;
  }

  if (decodedSrc.startsWith("http://") || decodedSrc.startsWith("https://")) {
    return decodedSrc;
  }

  try {
    return new URL(decodedSrc, baseUrl).toString();
  } catch (_) {
    return null;
  }
}

function isLikelyContentImage(url: string, imgTag: string): boolean {
  const lowerUrl = url.toLowerCase();

  if (!lowerUrl.match(/\.(jpg|jpeg|png|webp|gif)(\?|$)/)) {
    return false;
  }

  const excludeKeywords = ["logo", "icon", "sprite", "blank", "placeholder", "avatar", "advert", "ads"];
  if (excludeKeywords.some((word) => lowerUrl.includes(word))) {
    return false;
  }

  const sizeMatch = imgTag.match(/width=["'](\d+)["']/i);
  const heightMatch = imgTag.match(/height=["'](\d+)["']/i);
  const width = sizeMatch ? parseInt(sizeMatch[1], 10) : null;
  const height = heightMatch ? parseInt(heightMatch[1], 10) : null;

  if ((width && width < 120) || (height && height < 120)) {
    return false;
  }

  return true;
}

function extractImagesFromHtml(html: string, baseUrl: string): string[] {
  const imgTagRegex = /<img\b[^>]*>/gi;
  const candidates: string[] = [];
  let match;

  while ((match = imgTagRegex.exec(html)) !== null) {
    const imgTag = match[0];
    const srcMatch = imgTag.match(/(?:data-src|data-original|data-lazy-src|src)\s*=\s*["']([^"']+)["']/i);
    const src = srcMatch?.[1];
    if (!src) continue;

    const resolvedUrl = resolveImageUrl(src, baseUrl);
    if (resolvedUrl && isLikelyContentImage(resolvedUrl, imgTag)) {
      candidates.push(resolvedUrl);
    }
  }

  return candidates;
}

function extractMetaImage(html: string, baseUrl: string): string | null {
  const metaRegex = /<meta[^>]+>/gi;
  let match;

  while ((match = metaRegex.exec(html)) !== null) {
    const tag = match[0];
    const hasImageKey = /(property|name)=["'](og:image:secure_url|og:image|twitter:image|twitter:image:src)["']/i.test(tag) || /itemprop=["']image["']/i.test(tag);
    if (!hasImageKey) continue;

    const contentMatch = tag.match(/content=["']([^"']+)["']/i);
    const content = contentMatch?.[1];
    if (!content) continue;

    const resolved = resolveImageUrl(content, baseUrl);
    if (resolved) {
      return resolved;
    }
  }

  return null;
}

async function fetchFallbackImage(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ContrastNewsBot/1.0; +https://contrast.news)",
        "Accept": "text/html,application/xhtml+xml",
      },
    });

    if (!response.ok) {
      return null;
    }

    const html = await response.text();
    const metaImage = extractMetaImage(html, url);
    if (metaImage) {
      return metaImage;
    }

    const images = extractImagesFromHtml(html, url);
    return images[0] || null;
  } catch (error) {
    console.error("fetch-article-image error:", error);
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url } = await req.json();
    if (!url || typeof url !== "string") {
      return new Response(JSON.stringify({ error: "유효한 URL이 필요합니다." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const imageUrl = await fetchFallbackImage(url);

    return new Response(JSON.stringify({ imageUrl }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("fetch-article-image handler error:", error);
    return new Response(JSON.stringify({ error: "이미지를 가져오지 못했습니다." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
