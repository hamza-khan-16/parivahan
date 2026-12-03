import { useEffect, useRef, useState } from "react";
import type { LanguageCode } from "../types";

// Stores original English text per DOM Text node & input placeholder without altering React DOM hierarchy
const originalTextMap = new WeakMap<Text, string>();
const originalPlaceholderMap = new WeakMap<HTMLInputElement | HTMLTextAreaElement, string>();

// In-memory + localStorage browser translation cache: key = `${lang}::${originalEnglish}`
const memoryCache = new Map<string, string>();
const loadedStorageLangs = new Set<string>();

const IGNORED_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "SVG", "CODE", "PRE", "TEXTAREA"]);

function loadBrowserCacheForLang(lang: string) {
  if (loadedStorageLangs.has(lang) || typeof window === "undefined") return;
  loadedStorageLangs.add(lang);
  try {
    const raw = window.localStorage.getItem(`parivahan_browser_tr_v1_${lang}`);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (parsed && typeof parsed === "object") {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "string" && v.trim()) {
          memoryCache.set(`${lang}::${k}`, v);
        }
      }
    }
  } catch {
    // Ignore localStorage quota or JSON issues
  }
}

function saveBrowserCacheForLang(lang: string) {
  if (typeof window === "undefined") return;
  try {
    const prefix = `${lang}::`;
    const obj: Record<string, string> = {};
    let count = 0;
    for (const [key, val] of memoryCache.entries()) {
      if (key.startsWith(prefix)) {
        obj[key.slice(prefix.length)] = val;
        count++;
        if (count >= 1200) break;
      }
    }
    window.localStorage.setItem(`parivahan_browser_tr_v1_${lang}`, JSON.stringify(obj));
  } catch {
    // Ignore storage quota errors
  }
}

function isSkippableString(trimmed: string): boolean {
  if (trimmed.length < 2) return true;
  if (/^[\d\s₹$.,:%+\-–—/|()•]+$/.test(trimmed)) return true;
  if (/^[A-Z]{2,4}[-/]?\d{1,4}[A-Z0-9-]*$/.test(trimmed)) return true;
  return false;
}

function hasIgnoredAncestor(node: Node): boolean {
  let el: HTMLElement | null = node.parentElement;
  while (el) {
    if (IGNORED_TAGS.has(el.tagName)) return true;
    if (
      el.classList.contains("notranslate") ||
      el.classList.contains("font-mono") ||
      el.dataset.noTranslate === "true"
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

function collectTranslatableNodes(
  root: HTMLElement
): Array<{ node: Text; orig: string; lead: string; trail: string }> {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const collected: Array<{ node: Text; orig: string; lead: string; trail: string }> = [];
  let current: Node | null;
  while ((current = walker.nextNode())) {
    const textNode = current as Text;
    const raw = textNode.nodeValue;
    if (!raw || isSkippableString(raw.trim()) || hasIgnoredAncestor(textNode)) continue;

    let orig = originalTextMap.get(textNode);
    if (orig === undefined) {
      orig = raw;
      originalTextMap.set(textNode, orig);
    }

    const match = orig.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const lead = match?.[1] ?? "";
    const core = match?.[2] ?? orig.trim();
    const trail = match?.[3] ?? "";
    if (!core || isSkippableString(core)) continue;

    collected.push({ node: textNode, orig: core, lead, trail });
  }
  return collected;
}

function collectTranslatablePlaceholders(
  root: HTMLElement
): Array<{ el: HTMLInputElement | HTMLTextAreaElement; orig: string }> {
  const elements = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    "input[placeholder], textarea[placeholder]"
  );
  const collected: Array<{ el: HTMLInputElement | HTMLTextAreaElement; orig: string }> = [];
  elements.forEach((el) => {
    if (el.classList.contains("notranslate") || el.classList.contains("font-mono")) return;
    let orig = originalPlaceholderMap.get(el);
    if (orig === undefined) {
      orig = el.placeholder;
      originalPlaceholderMap.set(el, orig);
    }
    const trimmed = orig.trim();
    if (!isSkippableString(trimmed)) {
      collected.push({ el, orig: trimmed });
    }
  });
  return collected;
}

function restoreEnglish(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current: Node | null;
  while ((current = walker.nextNode())) {
    const textNode = current as Text;
    const orig = originalTextMap.get(textNode);
    if (orig !== undefined && textNode.nodeValue !== orig) {
      textNode.nodeValue = orig;
    }
  }
  root
    .querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[placeholder], textarea[placeholder]")
    .forEach((el) => {
      const orig = originalPlaceholderMap.get(el);
      if (orig !== undefined && el.placeholder !== orig) {
        el.placeholder = orig;
      }
    });
}

async function fetchFreeBrowserGtxSingle(
  text: string,
  targetLang: string,
  signal: AbortSignal
): Promise<string> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
    targetLang
  )}&dt=t&q=${encodeURIComponent(text)}`;
  const resp = await fetch(url, { signal });
  if (!resp.ok) return text;
  const raw = (await resp.json()) as [Array<[string]>];
  return (raw?.[0] ?? []).map((seg) => seg?.[0] ?? "").join("").trim() || text;
}

// Free zero-key browser-side Google Translate batcher with localStorage caching
async function translateChunkInBrowser(
  chunk: string[],
  targetLang: string,
  signal: AbortSignal
): Promise<string[]> {
  try {
    const SEP = "\n@@@\n";
    const combined = chunk.join(SEP);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
      targetLang
    )}&dt=t&q=${encodeURIComponent(combined)}`;
    const resp = await fetch(url, { signal });
    if (resp.ok) {
      const raw = (await resp.json()) as [Array<[string]>];
      const joined = (raw?.[0] ?? []).map((seg) => seg?.[0] ?? "").join("");
      const parts = joined.split(/\s*@@@\s*/);
      if (parts.length === chunk.length) {
        return parts.map((p, idx) => p.trim() || chunk[idx]);
      }
      // Separator drift fallback: individual free GTX calls in parallel
      return await Promise.all(chunk.map((item) => fetchFreeBrowserGtxSingle(item, targetLang, signal)));
    }
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
  }

  // Last-resort same-origin fallback if browser blocks external CORS requests
  try {
    const fallback = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetLang, texts: chunk }),
      signal,
    });
    if (fallback.ok) {
      const json = (await fallback.json()) as { translations?: string[] };
      if (Array.isArray(json.translations) && json.translations.length === chunk.length) {
        return json.translations;
      }
    }
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
  }

  return chunk;
}

function buildSafeUrlChunks(items: string[]): string[][] {
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentLen = 0;

  for (const item of items) {
    const approxEncoded = encodeURIComponent(item).length + 14;
    if (current.length > 0 && (current.length >= 18 || currentLen + approxEncoded > 1300)) {
      chunks.push(current);
      current = [];
      currentLen = 0;
    }
    current.push(item);
    currentLen += approxEncoded;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

export function usePageTranslator(
  rootRef: React.RefObject<HTMLElement | null>,
  language: LanguageCode,
  activeScreen: string
) {
  const [isTranslating, setIsTranslating] = useState(false);
  const timerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const isApplyingDomRef = useRef(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    document.documentElement.lang = language;

    if (language === "en") {
      abortRef.current?.abort();
      setIsTranslating(false);
      isApplyingDomRef.current = true;
      restoreEnglish(root);
      isApplyingDomRef.current = false;
      return;
    }

    loadBrowserCacheForLang(language);

    const applyCachedToDom = (container: HTMLElement): string[] => {
      const textItems = collectTranslatableNodes(container);
      const placeholderItems = collectTranslatablePlaceholders(container);
      const uncached = new Set<string>();

      isApplyingDomRef.current = true;
      for (const item of textItems) {
        const cached = memoryCache.get(`${language}::${item.orig}`);
        if (cached !== undefined) {
          const nextVal = `${item.lead}${cached}${item.trail}`;
          if (item.node.nodeValue !== nextVal) {
            item.node.nodeValue = nextVal;
          }
        } else {
          uncached.add(item.orig);
        }
      }
      for (const item of placeholderItems) {
        const cached = memoryCache.get(`${language}::${item.orig}`);
        if (cached !== undefined) {
          if (item.el.placeholder !== cached) {
            item.el.placeholder = cached;
          }
        } else {
          uncached.add(item.orig);
        }
      }
      isApplyingDomRef.current = false;

      return Array.from(uncached);
    };

    const runTranslationPass = async () => {
      if (!rootRef.current) return;
      const missing = applyCachedToDom(rootRef.current);
      if (missing.length === 0) {
        setIsTranslating(false);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsTranslating(true);

      try {
        const chunks = buildSafeUrlChunks(missing);
        // Process up to 3 chunks concurrently directly from the browser
        for (let i = 0; i < chunks.length; i += 3) {
          if (controller.signal.aborted) break;
          const group = chunks.slice(i, i + 3);
          const groupResults = await Promise.all(
            group.map((chunk) => translateChunkInBrowser(chunk, language, controller.signal))
          );

          group.forEach((chunk, gIdx) => {
            const translatedList = groupResults[gIdx] || chunk;
            chunk.forEach((src, sIdx) => {
              const tr = translatedList[sIdx];
              if (typeof tr === "string" && tr.trim()) {
                memoryCache.set(`${language}::${src}`, tr);
              }
            });
          });

          if (!controller.signal.aborted && rootRef.current) {
            applyCachedToDom(rootRef.current);
          }
        }
        saveBrowserCacheForLang(language);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.warn("Free browser translation warning:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsTranslating(false);
        }
      }
    };

    const schedulePass = () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        void runTranslationPass();
      }, 150);
    };

    schedulePass();

    const observer = new MutationObserver(() => {
      if (isApplyingDomRef.current) return;
      schedulePass();
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      if (timerRef.current) window.clearTimeout(timerRef.current);
      abortRef.current?.abort();
    };
  }, [rootRef, language, activeScreen]);

  return { isTranslating };
}
