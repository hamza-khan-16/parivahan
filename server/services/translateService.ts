const translationCache = new Map<string, string>();

export async function translateTextBatch(
  texts: string[],
  targetLang: string
): Promise<{
  translations: string[];
  provider: "google-cloud-translate" | "google-translate-gtx" | "passthrough";
}> {
  const cleanLang = targetLang.trim().toLowerCase();
  if (!cleanLang || cleanLang === "en" || texts.length === 0) {
    return { translations: texts, provider: "passthrough" };
  }

  const results = new Array<string>(texts.length);
  const missingIndices: number[] = [];
  const missingTexts: string[] = [];

  for (let i = 0; i < texts.length; i++) {
    const src = texts[i];
    const cacheKey = `${cleanLang}::${src}`;
    const cached = translationCache.get(cacheKey);
    if (cached !== undefined) {
      results[i] = cached;
    } else {
      missingIndices.push(i);
      missingTexts.push(src);
    }
  }

  if (missingTexts.length === 0) {
    return {
      translations: results,
      provider: process.env.GOOGLE_TRANSLATE_API_KEY
        ? "google-cloud-translate"
        : "google-translate-gtx",
    };
  }

  // 1. Free Google Translate GTX endpoint (zero API keys, zero LLM tokens)
  try {
    const SEP = "\n@@@\n";
    const combined = missingTexts.join(SEP);
    if (combined.length <= 1400) {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
        cleanLang
      )}&dt=t&q=${encodeURIComponent(combined)}`;
      const resp = await fetch(url);
      if (resp.ok) {
        const raw = (await resp.json()) as [Array<[string]>];
        const joinedTranslated = (raw?.[0] ?? []).map((seg) => seg?.[0] ?? "").join("");
        const parts = joinedTranslated.split(/\s*@@@\s*/);
        if (parts.length === missingTexts.length) {
          missingIndices.forEach((origIdx, idx) => {
            const translated = parts[idx]?.trim() || missingTexts[idx];
            results[origIdx] = translated;
            translationCache.set(`${cleanLang}::${missingTexts[idx]}`, translated);
          });
          return { translations: results, provider: "google-translate-gtx" };
        }
      }
    }

    const singleTranslations = await Promise.all(
      missingTexts.map(async (text) => {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
          cleanLang
        )}&dt=t&q=${encodeURIComponent(text)}`;
        const resp = await fetch(url);
        if (!resp.ok) return text;
        const raw = (await resp.json()) as [Array<[string]>];
        return (raw?.[0] ?? []).map((seg) => seg?.[0] ?? "").join("").trim() || text;
      })
    );
    missingIndices.forEach((origIdx, idx) => {
      const translated = singleTranslations[idx] || missingTexts[idx];
      results[origIdx] = translated;
      translationCache.set(`${cleanLang}::${missingTexts[idx]}`, translated);
    });
    return { translations: results, provider: "google-translate-gtx" };
  } catch (err) {
    console.warn("Google Translate GTX fallback warning:", err);
  }

  // 2. Optional official Google Cloud Translation API v2 if GOOGLE_TRANSLATE_API_KEY is configured
  const googleTranslateKey = process.env.GOOGLE_TRANSLATE_API_KEY;
  if (googleTranslateKey) {
    try {
      const resp = await fetch(
        `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(googleTranslateKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            q: missingTexts,
            source: "en",
            target: cleanLang,
            format: "text",
          }),
        }
      );
      if (resp.ok) {
        const json = (await resp.json()) as {
          data?: { translations?: Array<{ translatedText?: string }> };
        };
        const items = json.data?.translations || [];
        missingIndices.forEach((origIdx, idx) => {
          const translated = items[idx]?.translatedText || missingTexts[idx];
          results[origIdx] = translated;
          translationCache.set(`${cleanLang}::${missingTexts[idx]}`, translated);
        });
        return { translations: results, provider: "google-cloud-translate" };
      }
    } catch (err) {
      console.warn("Google Cloud Translate error:", err);
    }
  }

  missingIndices.forEach((origIdx, idx) => {
    results[origIdx] = missingTexts[idx];
  });
  return { translations: results, provider: "passthrough" };
}
