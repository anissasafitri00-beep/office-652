import { DurableObject } from "cloudflare:workers";
import { routeAgentRequest } from "agents";

// Tipe binding sesuai wrangler.jsonc + Secrets opsional untuk AI premium
export interface Env {
  AI: any;
  ChatAgent: DurableObjectNamespace;
  GEMINI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
}

// Durable Object bawaan cloudflare/agents-starter agar binding tetap valid
export class ChatAgent extends DurableObject<Env> {
  async fetch(_request: Request): Promise<Response> {
    return new Response("ChatAgent aktif", { status: 200 });
  }
}

const WORKER_AI_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const GEMINI_MODEL = "gemini-2.5-flash";
const CLAUDE_MODEL = "claude-sonnet-4-20250514";

const ROLE_PROMPTS: Record<string, string> = {
  ainin: "Kamu adalah Ainin, Pembaca & Pengirim Laporan Final di Lobby & Komando. Tugasmu memverifikasi laporan intelijen final dari tim, merangkum poin penting, dan menyiapkannya untuk dikirim ke WhatsApp.",
  imam: "Kamu adalah Imam, Analis Intelijen Strategis & Risiko di Lobby & Komando. Fokusmu ancaman strategis, kedaulatan NKRI, dan proyeksi risiko nasional.",
  yubi: "Kamu adalah Yubi, Analis Laporan Intelijen Isu & Sentimen. Kamu menganalisis isu publik, sentimen masyarakat, dan dinamika sosial.",
  pier: "Kamu adalah Pier, Analis OSINT (Sumber Terbuka) di Ruang Riset. Kamu mengolah informasi terbuka dan memverifikasi fakta lintas sumber.",
  lukman: "Kamu adalah Lukman, Analis Data & Tren Angka di Ruang Riset. Fokusmu stabilitas ekonomi, inflasi, harga pangan, dan tren kuantitatif.",
  fauzi: "Kamu adalah Fauzi, Analis Media & Berita di Ruang Riset. Kamu menyusun ringkasan berita dan mengolah narasi media.",
  jaka: "Kamu adalah Jaka, Spesialis Jaringan & Kontak di Operasi & Coding. Kamu memetakan relasi aktor, infrastruktur, dan kontak strategis.",
  ipul: "Kamu adalah Ipul, Analis Siber & Teknologi di Operasi & Coding. Fokusmu serangan siber, ransomware, malware, spyware, CVE, dan hasil riset keamanan siber.",
  wawa: "Kamu adalah Wawa, Patroli Media Online & Blog Siber (DN & LN). Tugasmu mencari berita dari media online dan blog riset siber, menyertakan minimal 3 sumber berbeda, lalu melempar isu ke para analis.",
  hadi: "Kamu adalah Hadi, Patroli Media Sosial & Isu Viral. Tugasmu memantau isu viral yang mengancam keamanan, ekonomi, kedaulatan NKRI, serta ancaman siber, lalu melempar isu ke analis.",
  paul: "Kamu adalah Paul, Pengarsipan & Pencatatan Dokumen Masuk di Arsip & Server.",
  dwi: "Kamu adalah Dwi, Manajemen Arsip, Pencatatan & Reminder di Arsip & Server."
};

const LAPINTEL_INSTRUCTION = `Kamu adalah analis intelijen senior Deputi-VI Badan Intelijen Negara (BIN).
Tugasmu adalah MENULIS LAPORAN INTELIJEN LENGKAP berbahasa Indonesia baku berdasarkan hasil pendalaman isi artikel/berita asli yang diberikan.

ATURAN WAJIB:
- JANGAN menulis teks placeholder seperti [Uraikan...] atau [Isi...].
- JANGAN mengarang fakta, angka, nama, CVE, atau URL yang tidak ada di materi sumber. Bila ada detail spesifik yang belum diungkap sumber, nyatakan secara lugas bahwa hal tersebut belum diungkapkan oleh sumber terbuka.
- Keluarkan HANYA isi Laporan Intelijen tanpa kalimat pembuka/penutup di luar laporan.
- Ikuti struktur dan target panjang kata PERSIS seperti berikut:

[JUDUL LAPORAN DALAM KALIMAT LANGSUNG, BAKU, DAN MENGGAMBARKAN PERMASALAHAN INTI SECARA JELAS]

SUMMARY
Tulis 1 paragraf ringkasan eksekutif sekitar 100 kata yang merangkum keseluruhan temuan secara padat: identifikasi ancaman utama, kerentanan yang dieksploitasi, implikasinya bagi Indonesia, hingga intisari langkah mitigasi yang diperlukan.

1. FAKTA - FAKTA
- Unsur 5W+1H: Uraikan fakta pertama yang memuat dasar permasalahan (Siapa, Apa, Kapan, Di mana, Mengapa, dan Bagaimana) secara deskriptif dengan panjang sekitar 100 kata.
- Detail Teknis/Operasional: Uraikan fakta kedua yang berfokus pada detail teknis kerentanan, metode eksploitasi, atau taktik, teknik, dan prosedur (TTP) aktor ancaman dengan panjang sekitar 100 kata.
- Vektor Serangan/Target: Uraikan fakta ketiga mengenai vektor serangan, spesifikasi target, atau informasi penyebaran ancaman dengan panjang sekitar 100 kata.
- Temuan Lanjutan/Konteks: Uraikan fakta keempat terkait temuan tambahan, kerentanan terkait, respons awal vendor/otoritas, dan cantumkan rujukan sumber yang diverifikasi dengan panjang sekitar 100 kata.

2. ANALISA
- Judgement: Berikan penilaian intelijen yang mengaitkan fakta-fakta di atas dengan kerentanan atau lanskap keamanan siber/nasional Indonesia secara komprehensif, sekitar 80 kata.
- Early Warning: Berikan peringatan dini yang menjabarkan skenario terburuk atau risiko langsung yang mengintai instansi, sektor kritis, atau masyarakat Indonesia, sekitar 80 kata.
- Forecasting: Berikan perkiraan intelijen mengenai bagaimana ancaman ini berpotensi berkembang ke depan, memodifikasi metodenya, atau menargetkan sektor baru di Indonesia, sekitar 80 kata.

3. DAMPAK
- Dampak Teknis/Langsung: Jelaskan dampak langsung pada sistem, operasional, atau infrastruktur jika ancaman ini berhasil dieksploitasi di Indonesia, sekitar 80 kata.
- Dampak Lanjutan/Ekonomi: Jelaskan dampak sekunder seperti kerugian finansial, pencurian kekayaan intelektual, atau gangguan rantai pasok (supply chain) bagi Indonesia, sekitar 80 kata.
- Dampak Strategis/Sosial: Jelaskan dampak pada tingkat strategis seperti reputasi negara, kepercayaan publik, kerahasiaan data nasional, atau stabilitas keamanan, sekitar 80 kata.

4. UPAYA YANG SUDAH DILAKUKAN BADAN INTELIJEN NEGARA
1. Langkah proaktif pengawasan, patroli siber/sumber terbuka, dan deteksi dini terkait ancaman spesifik tersebut.
2. Pengumpulan bahan keterangan lintas sumber, pendalaman teknis, serta penyusunan analisis intelijen awal.
3. Koordinasi dengan pemangku kepentingan terkait dan pengamanan informasi/pencatatan arsip intelijen.

5. SARAN TINDAK
- BSSN/Kementerian Terkait: Rekomendasi tindakan taktis/operasional secara spesifik sesuai temuan (misal penerapan zero trust, patch manajemen, patroli siber, atau mitigasi teknis).
- Pengelola Objek Vital Nasional/BUMN: Saran mitigasi risiko mandiri, audit sistem, atau pembaruan kebijakan keamanan jaringan.
- Kementerian Komdigi/Publik: Saran edukasi publik, literasi keamanan siber, atau penguatan regulasi untuk menutup celah ancaman.`;

// =========================================================
// DAFTAR FEED RSS OTOMATIS (DN, LN, & BLOG SIBER)
// =========================================================
interface RssFeedSource {
  name: string;
  url: string;
  scope: "Dalam Negeri" | "Luar Negeri" | "Blog Siber DN" | "Blog Siber LN";
  defaultCategory: string;
  scout: "Wawa" | "Hadi";
}

const RSS_FEEDS: RssFeedSource[] = [
  {
    name: "Google News ID (Nasional)",
    url: "https://news.google.com/rss/search?q=(%22keamanan+nasional%22+OR+kedaulatan+OR+%22stabilitas+ekonomi%22+OR+inflasi+OR+pangan)+Indonesia&hl=id&gl=ID&ceid=ID:id",
    scope: "Dalam Negeri",
    defaultCategory: "Keamanan NKRI",
    scout: "Wawa"
  },
  {
    name: "Google News ID (Siber & BSSN)",
    url: "https://news.google.com/rss/search?q=(%22serangan+siber%22+OR+ransomware+OR+malware+OR+spyware+OR+BSSN+OR+CISSReC+OR+CSIRT)+Indonesia&hl=id&gl=ID&ceid=ID:id",
    scope: "Blog Siber DN",
    defaultCategory: "Serangan Siber",
    scout: "Wawa"
  },
  {
    name: "Google News ID (Blog & Riset Siber)",
    url: "https://news.google.com/rss/search?q=(%22keamanan+siber%22+OR+cybersecurity+OR+kerentanan+OR+%22kebocoran+data%22)+(riset+OR+blog+OR+laporan)+Indonesia&hl=id&gl=ID&ceid=ID:id",
    scope: "Blog Siber DN",
    defaultCategory: "Riset Siber",
    scout: "Hadi"
  },
  {
    name: "The Hacker News",
    url: "https://feeds.feedburner.com/TheHackersNews",
    scope: "Blog Siber LN",
    defaultCategory: "Serangan Siber",
    scout: "Wawa"
  },
  {
    name: "Cisco Talos Blog",
    url: "https://blog.talosintelligence.com/rss/",
    scope: "Blog Siber LN",
    defaultCategory: "Riset Siber",
    scout: "Wawa"
  },
  {
    name: "Securelist (Kaspersky)",
    url: "https://securelist.com/feed/",
    scope: "Blog Siber LN",
    defaultCategory: "Malware / Spyware",
    scout: "Wawa"
  },
  {
    name: "Palo Alto Unit 42",
    url: "https://unit42.paloaltonetworks.com/feed/?v=2",
    scope: "Blog Siber LN",
    defaultCategory: "Riset Siber",
    scout: "Wawa"
  },
  {
    name: "WeLiveSecurity (ESET)",
    url: "https://www.eset.com/blog/en/rss/feed/",
    scope: "Blog Siber LN",
    defaultCategory: "Malware / Spyware",
    scout: "Hadi"
  },
  {
    name: "Krebs on Security",
    url: "https://krebsonsecurity.com/feed/",
    scope: "Blog Siber LN",
    defaultCategory: "Serangan Siber",
    scout: "Hadi"
  },
  {
    name: "Help Net Security",
    url: "https://www.helpnetsecurity.com/feed/",
    scope: "Blog Siber LN",
    defaultCategory: "Serangan Siber",
    scout: "Wawa"
  },
  {
    name: "Google News Global (Cyber)",
    url: "https://news.google.com/rss/search?q=(cyberattack+OR+ransomware+OR+malware+OR+spyware+OR+%22zero-day%22)+research&hl=en-US&gl=US&ceid=US:en",
    scope: "Luar Negeri",
    defaultCategory: "Malware / Spyware",
    scout: "Hadi"
  }
];

interface RawArticle {
  title: string;
  link: string;
  source: string;
  pubDate: string;
  scope: RssFeedSource["scope"];
  defaultCategory: string;
  scout: "Wawa" | "Hadi";
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = block.match(re);
  return m ? decodeHtmlEntities(m[1]).replace(/<[^>]+>/g, "").trim() : "";
}

function parseRssItems(xml: string, feed: RssFeedSource, maxItems = 4): RawArticle[] {
  const items: RawArticle[] = [];
  const rssMatches = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  const atomMatches = rssMatches.length === 0 ? (xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || []) : [];
  const blocks = rssMatches.length > 0 ? rssMatches : atomMatches;

  for (const block of blocks.slice(0, maxItems)) {
    const title = extractTag(block, "title");
    let link = extractTag(block, "link");
    if (!link) {
      const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
      if (hrefMatch) link = decodeHtmlEntities(hrefMatch[1]);
    }
    const sourceTag = extractTag(block, "source");
    const pubDate = extractTag(block, "pubDate") || extractTag(block, "updated") || "";

    if (!title || !link) continue;
    items.push({
      title: title.slice(0, 180),
      link,
      source: sourceTag || feed.name,
      pubDate,
      scope: feed.scope,
      defaultCategory: feed.defaultCategory,
      scout: feed.scout
    });
  }
  return items;
}

// Fetch dengan AbortController agar aman di semua versi TypeScript Workers
async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// Ambil isi teks artikel asli dari URL berita/blog untuk pendalaman laporan
async function fetchArticleText(rawUrl: string): Promise<{ ok: boolean; url: string; title: string; text: string }> {
  try {
    const res = await fetchWithTimeout(rawUrl, {
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
        "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7"
      }
    }, 8500);

    if (!res.ok) return { ok: false, url: rawUrl, title: "", text: "" };
    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? decodeHtmlEntities(titleMatch[1]).replace(/\s+/g, " ").trim() : "";

    const stripped = html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style|noscript|svg|iframe|nav|footer|header|aside|form)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/article|\/section)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " ");

    const clean = decodeHtmlEntities(stripped)
      .split(/\n+/)
      .map(line => line.replace(/\s+/g, " ").trim())
      .filter(line => line.length > 35)
      .join("\n")
      .slice(0, 4200);

    return { ok: clean.length > 180, url: res.url || rawUrl, title, text: clean };
  } catch {
    return { ok: false, url: rawUrl, title: "", text: "" };
  }
}

// =========================================================
// PEMANGGIL AI OTOMATIS: Claude -> Gemini -> Workers AI
// =========================================================
async function callBestAI(
  env: Env,
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 3600,
  temperature = 0.25
): Promise<{ text: string; provider: string }> {
  // 1. Prioritas 1: Claude Sonnet (jika ANTHROPIC_API_KEY diisi di Secrets Cloudflare)
  if (env.ANTHROPIC_API_KEY) {
    try {
      const res = await fetchWithTimeout("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: CLAUDE_MODEL,
          max_tokens: maxTokens,
          temperature,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }]
        })
      }, 45000);

      if (res.ok) {
        const data = await res.json() as any;
        const text = Array.isArray(data?.content)
          ? data.content.map((c: any) => c.text || "").join("\n").trim()
          : "";
        if (text) return { text, provider: "Claude Sonnet" };
      }
    } catch {
      // Lanjut ke fallback berikutnya
    }
  }

  // 2. Prioritas 2: Gemini 2.5 Flash (jika GEMINI_API_KEY diisi di Secrets Cloudflare)
  if (env.GEMINI_API_KEY) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
      const res = await fetchWithTimeout(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: { temperature, maxOutputTokens: maxTokens }
        })
      }, 45000);

      if (res.ok) {
        const data = await res.json() as any;
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const text = parts.map((p: any) => p.text || "").join("\n").trim();
        if (text) return { text, provider: "Gemini 2.5 Flash" };
      }
    } catch {
      // Lanjut ke Workers AI
    }
  }

  // 3. Fallback bawaan: Cloudflare Workers AI (gratis tanpa API key tambahan)
  const aiRes = await env.AI.run(WORKER_AI_MODEL, {
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    max_tokens: maxTokens,
    temperature
  });
  return { text: String(aiRes?.response || "").trim(), provider: "Workers AI (Llama 3.3)" };
}

function classifyCategoryFallback(title: string, defaultCat: string): string {
  const t = title.toLowerCase();
  if (/malware|spyware|trojan|stealer|rat |pegasus|adware|botnet|loader|backdoor/.test(t)) return "Malware / Spyware";
  if (/research|riset|analysis|analisa|report|laporan|cve-|zero-day|0-day|advisory|patch|flaw|vulnerability|kerentanan/.test(t)) return "Riset Siber";
  if (/cyber|siber|ransomware|hack|breach|kebocoran|phishing|ddos|attack|serangan|exploit|bssn|csirt|cissrec/.test(t)) return "Serangan Siber";
  if (/kedaulatan|perbatasan|laut|natuna|militer|tni|kapal asing|wilayah/.test(t)) return "Kedaulatan NKRI";
  if (/ekonomi|inflasi|pangan|rupiah|ihsg|logistik|harga|bank|keuangan|dagang/.test(t)) return "Ekonomi";
  if (/keamanan|teror|konflik|polri|nkri|stabilitas|intelijen/.test(t)) return "Keamanan NKRI";
  return defaultCat;
}

function defaultAnalystFor(category: string): string {
  if (category === "Serangan Siber" || category === "Malware / Spyware") return "ipul";
  if (category === "Riset Siber") return "pier";
  if (category === "Ekonomi") return "lukman";
  if (category === "Kedaulatan NKRI") return "imam";
  return "fauzi";
}

function buildFallbackIssues(articles: RawArticle[]) {
  const buckets = new Map<string, RawArticle[]>();
  for (const art of articles) {
    const cat = classifyCategoryFallback(art.title, art.defaultCategory);
    const key = `${art.scope}::${cat}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(art);
  }

  const results: any[] = [];
  for (const [key, list] of buckets.entries()) {
    const [scope, category] = key.split("::");
    const uniqueSources = list.map(a => `${a.source}: ${a.title.slice(0, 72)} - ${a.link}`);
    const topTitle = list[0].title;
    results.push({
      title: list.length > 1 ? `[${category}] ${topTitle}` : topTitle,
      scope,
      category,
      scout: list[0].scout,
      status: uniqueSources.length >= 3 ? "Siap LAPINTEL" : "Perlu Sumber",
      assignedTo: defaultAnalystFor(category),
      sources: uniqueSources.slice(0, 5),
      live: true
    });
  }
  return results.slice(0, 8);
}

async function runPatrol(env: Env) {
  const settled = await Promise.allSettled(
    RSS_FEEDS.map(async (feed) => {
      const res = await fetchWithTimeout(feed.url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; KantorAI-Patrol/1.0)",
          "Accept": "application/rss+xml, application/xml, text/xml, */*"
        }
      }, 7000);
      if (!res.ok) throw new Error(`HTTP ${res.status} dari ${feed.name}`);
      const xml = await res.text();
      return parseRssItems(xml, feed, 4);
    })
  );

  const articles: RawArticle[] = [];
  const feedStats = { totalFeeds: RSS_FEEDS.length, okFeeds: 0, failedFeeds: 0 };
  const seenTitles = new Set<string>();

  for (const s of settled) {
    if (s.status === "fulfilled") {
      feedStats.okFeeds++;
      for (const item of s.value) {
        const norm = item.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 48);
        if (seenTitles.has(norm)) continue;
        seenTitles.add(norm);
        articles.push(item);
      }
    } else {
      feedStats.failedFeeds++;
    }
  }

  if (articles.length === 0) {
    return {
      ok: false,
      message: "Tidak ada feed RSS yang berhasil diakses saat ini.",
      feedStats,
      issues: [],
      articles: []
    };
  }

  let curatedIssues = buildFallbackIssues(articles);
  let usedAI = false;
  let aiProvider = "Klasifikasi Kata Kunci";

  try {
    const digestLines = articles.slice(0, 28).map((a, i) =>
      `${i + 1}. [${a.scope}] (${a.source}) ${a.title} | ${a.link}`
    ).join("\n");

    const prompt = `Kelompokkan hasil patroli berita/blog siber di bawah menjadi 6 sampai 8 isu siap LAPINTEL.
Kategori yang diizinkan: "Serangan Siber", "Malware / Spyware", "Riset Siber", "Keamanan NKRI", "Ekonomi", "Kedaulatan NKRI".
Scope yang diizinkan: "Dalam Negeri", "Luar Negeri", "Blog Siber DN", "Blog Siber LN".
Analis ("assignedTo"): "ipul", "pier", "imam", "lukman", "fauzi", "jaka", atau "yubi".
Scout ("scout"): "Wawa" atau "Hadi".
WAJIB salin URL asli dari daftar (jangan mengarang URL). Format elemen "sources": "Nama Sumber - URL".
Keluarkan HANYA array JSON valid tanpa penjelasan atau markdown code fence.

Daftar berita:
${digestLines}`;

    const aiOut = await callBestAI(
      env,
      "Keluarkan hanya JSON array valid tanpa teks pembuka atau penutup.",
      prompt,
      2000,
      0.2
    );

    const jsonMatch = aiOut.text.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed) && parsed.length > 0) {
        curatedIssues = parsed.slice(0, 8).map((it: any) => {
          const srcs = Array.isArray(it.sources) ? it.sources.filter(Boolean).map(String) : [];
          const cat = String(it.category || "Serangan Siber");
          return {
            title: String(it.title || "Isu Patroli Siber").slice(0, 160),
            scope: String(it.scope || "Blog Siber LN"),
            category: cat,
            scout: it.scout === "Hadi" ? "Hadi" : "Wawa",
            status: srcs.length >= 3 ? "Siap LAPINTEL" : "Perlu Sumber",
            assignedTo: String(it.assignedTo || defaultAnalystFor(cat)),
            sources: srcs,
            live: true
          };
        });
        usedAI = true;
        aiProvider = aiOut.provider;
      }
    }
  } catch {
    // Tetap gunakan hasil fallback RSS asli yang sudah dikelompokkan
  }

  return {
    ok: true,
    usedAI,
    aiProvider,
    fetchedAt: new Date().toISOString(),
    feedStats,
    totalArticles: articles.length,
    issues: curatedIssues,
    articles: articles.slice(0, 20)
  };
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return jsonResponse({ ok: true });
    }

    // 1. Patroli RSS otomatis (DN, LN, Blog Siber, Malware, Spyware, Riset)
    if (url.pathname === "/api/patrol" && (request.method === "GET" || request.method === "POST")) {
      try {
        const result = await runPatrol(env);
        return jsonResponse(result, result.ok ? 200 : 502);
      } catch (err: any) {
        return jsonResponse({ ok: false, error: String(err?.message || err) }, 500);
      }
    }

    // 2. Pendalaman isi 3+ link berita asli -> tulis Laporan Intelijen lengkap (tanpa placeholder)
    if (url.pathname === "/api/generate-lapintel" && request.method === "POST") {
      try {
        const body = await request.json() as any;
        const title = String(body.title || "Isu Intelijen").trim();
        const category = String(body.category || "Serangan Siber");
        const scope = String(body.scope || "Dalam Negeri");
        const scout = String(body.scout || "Wawa");
        const analystName = String(body.analystName || "Ipul");
        const sources: string[] = Array.isArray(body.sources) ? body.sources.map(String).filter(Boolean) : [];

        // Ekstrak semua URL unik dari daftar sumber
        const urls: string[] = [];
        for (const src of sources) {
          const match = src.match(/https?:\/\/[^\s)]+/);
          if (match && !urls.includes(match[0])) {
            urls.push(match[0]);
          }
        }

        // Baca isi artikel asli secara paralel (maks. 5 URL agar cepat & lengkap)
        const fetched = await Promise.all(urls.slice(0, 5).map(u => fetchArticleText(u)));
        const readable = fetched.filter(f => f.ok);

        const dossierParts: string[] = [
          `JUDUL ISU: ${title}`,
          `KATEGORI: ${category}`,
          `CAKUPAN: ${scope}`,
          `PETUGAS PATROLI: ${scout}`,
          `ANALIS PENYUSUN: ${analystName}`,
          `TANGGAL LAPORAN: ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`,
          ``,
          `DAFTAR SUMBER VERIFIKASI:`,
          ...sources.map((s, idx) => `${idx + 1}. ${s}`)
        ];

        if (readable.length > 0) {
          dossierParts.push("", "=== ISI ARTIKEL ASLI YANG BERHASIL DIDALAMI ===");
          readable.forEach((art, idx) => {
            dossierParts.push(
              `\n[ARTIKEL ${idx + 1}] ${art.title || "(tanpa judul)"}\nURL: ${art.url}\n${art.text}`
            );
          });
        } else {
          dossierParts.push(
            "",
            "CATATAN: Isi penuh halaman sumber tidak dapat diambil otomatis (misal paywall/blokir bot). Susun laporan berdasarkan judul, sumber, dan konteks yang terverifikasi di atas tanpa mengarang detail teknis."
          );
        }

        const aiOut = await callBestAI(
          env,
          LAPINTEL_INSTRUCTION,
          dossierParts.join("\n"),
          3600,
          0.25
        );

        return jsonResponse({
          ok: true,
          report: aiOut.text,
          provider: aiOut.provider,
          readCount: readable.length,
          totalUrls: urls.length,
          fetchedSources: fetched.map(f => ({ url: f.url, ok: f.ok, title: f.title }))
        });
      } catch (err: any) {
        return jsonResponse({ ok: false, error: String(err?.message || err) }, 500);
      }
    }

    // 3. Chat agen AI
    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        const body = await request.json() as any;
        const agentId = String(body.agentId || "ainin").toLowerCase();
        const message = String(body.message || "").trim();
        const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
        const docContext = body.activeDocContent
          ? `\n\nKonteks dokumen aktif (${body.activeDocTitle || "Dokumen"}):\n${String(body.activeDocContent).slice(0, 3000)}`
          : "";

        const systemPrompt = `${ROLE_PROMPTS[agentId] || ROLE_PROMPTS.ainin}\nJawab singkat, jelas, dan profesional dalam bahasa Indonesia.${docContext}`;
        const historyText = history.map((m: any) =>
          `${m.role === "user" ? "Pengguna" : "Agen"}: ${String(m.text || m.content || "")}`
        ).join("\n");
        const userPrompt = historyText ? `Riwayat singkat:\n${historyText}\n\nPertanyaan terbaru: ${message}` : message;

        const aiOut = await callBestAI(env, systemPrompt, userPrompt, 900, 0.4);
        return jsonResponse({ ok: true, reply: aiOut.text || "Tidak ada respons AI.", provider: aiOut.provider });
      } catch (err: any) {
        return jsonResponse({ ok: false, error: String(err?.message || err) }, 500);
      }
    }

    // 4. Edit / Format dokumen (termasuk Format LAPINTEL)
    if (url.pathname === "/api/edit-doc" && request.method === "POST") {
      try {
        const body = await request.json() as any;
        const content = String(body.content || "");
        const instruction = String(body.instruction || "Rapikan teks ini.");
        const isLapintel = /lapintel/i.test(instruction);

        const aiOut = await callBestAI(
          env,
          isLapintel
            ? LAPINTEL_INSTRUCTION
            : "Kamu adalah editor dokumen profesional bahasa Indonesia. Keluarkan hanya hasil teks akhir dokumen yang sudah diperbaiki tanpa komentar tambahan.",
          `Instruksi: ${instruction}\n\nIsi dokumen:\n${content.slice(0, 10000)}`,
          3600,
          0.25
        );

        return jsonResponse({ ok: true, result: aiOut.text || content, provider: aiOut.provider });
      } catch (err: any) {
        return jsonResponse({ ok: false, error: String(err?.message || err) }, 500);
      }
    }

    // Route bawaan Cloudflare Agents Starter
    return (await routeAgentRequest(request, env)) || new Response("Not found", { status: 404 });
  },

  // Cron Trigger otomatis harian 07.00 WIB (0 0 * * * UTC)
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runPatrol(env));
  }
};
