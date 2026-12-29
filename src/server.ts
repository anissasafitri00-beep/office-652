import { DurableObject } from "cloudflare:workers";
import { routeAgentRequest } from "agents";

// Tipe binding sesuai wrangler.jsonc
export interface Env {
  AI: any;
  ChatAgent: DurableObjectNamespace;
}

// Durable Object bawaan cloudflare/agents-starter agar binding tetap valid
export class ChatAgent extends DurableObject<Env> {
  async fetch(_request: Request): Promise<Response> {
    return new Response("ChatAgent aktif", { status: 200 });
  }
}

const AI_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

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

const LAPINTEL_INSTRUCTION = `Susun ulang teks/isu berikut menjadi Laporan Intelijen resmi berbahasa Indonesia baku (tanpa pengantar di luar dokumen) dengan struktur dan panjang kata PERSIS seperti di bawah ini:

[JUDUL LAPORAN: ditulis dalam kalimat langsung, baku, dan menggambarkan permasalahan inti secara jelas]

SUMMARY
[1 paragraf ringkasan eksekutif sekitar 100 kata yang merangkum keseluruhan temuan secara padat: identifikasi ancaman utama, kerentanan yang dieksploitasi, implikasinya bagi Indonesia, hingga intisari langkah mitigasi yang diperlukan.]

1. FAKTA - FAKTA
- Unsur 5W+1H: [Uraikan fakta pertama yang memuat dasar permasalahan (Siapa, Apa, Kapan, Di mana, Mengapa, dan Bagaimana) secara deskriptif dengan panjang sekitar 100 kata.]
- Detail Teknis/Operasional: [Uraikan fakta kedua yang berfokus pada detail teknis kerentanan, metode eksploitasi, atau taktik, teknik, dan prosedur (TTP) aktor ancaman dengan panjang sekitar 100 kata.]
- Vektor Serangan/Target: [Uraikan fakta ketiga mengenai vektor serangan, spesifikasi target, atau penyebaran ancaman dengan panjang sekitar 100 kata.]
- Temuan Lanjutan/Konteks: [Uraikan fakta keempat terkait temuan tambahan, kerentanan terkait, atau respons awal dari penyedia layanan/vendor dengan panjang sekitar 100 kata.]

2. ANALISA
- Judgement: [Berikan penilaian intelijen yang mengaitkan fakta-fakta di atas dengan kerentanan atau lanskap keamanan siber di Indonesia secara komprehensif, panjang sekitar 80 kata.]
- Early Warning: [Berikan peringatan dini yang menjabarkan skenario terburuk atau risiko langsung bagi instansi, sektor kritis, atau masyarakat Indonesia, panjang sekitar 80 kata.]
- Forecasting: [Berikan perkiraan intelijen mengenai potensi perkembangan ancaman ke depan, modifikasi metode, atau sektor baru yang mungkin ditargetkan di Indonesia, panjang sekitar 80 kata.]

3. DAMPAK
- Dampak Teknis/Langsung: [Jelaskan dampak langsung pada sistem, operasional, atau infrastruktur jika ancaman berhasil dieksploitasi di Indonesia, panjang sekitar 80 kata.]
- Dampak Lanjutan/Ekonomi: [Jelaskan dampak sekunder seperti kerugian finansial, pencurian kekayaan intelektual, atau gangguan rantai pasok (supply chain) bagi Indonesia, panjang sekitar 80 kata.]
- Dampak Strategis/Sosial: [Jelaskan dampak strategis seperti reputasi negara, kepercayaan publik, kerahasiaan data nasional, atau stabilitas keamanan, panjang sekitar 80 kata.]

4. UPAYA YANG SUDAH DILAKUKAN BADAN INTELIJEN NEGARA
1. [Langkah proaktif pertama: pengawasan, patroli siber, dan deteksi dini terkait ancaman spesifik tersebut.]
2. [Langkah kedua: pengumpulan bahan keterangan, analisis teknis/intelijen, dan verifikasi lintas sumber.]
3. [Langkah ketiga: koordinasi lintas instansi maupun instruksi pengamanan yang telah dan sedang dilakukan BIN.]

5. SARAN TINDAK
- [Nama Instansi/Stakeholder 1, misal: BSSN/Kementerian Terkait]: [Rekomendasi tindakan taktis/operasional secara spesifik.]
- [Nama Instansi/Stakeholder 2, misal: Pengelola Objek Vital Nasional/BUMN]: [Saran mitigasi risiko mandiri, audit sistem, atau pembaruan kebijakan keamanan jaringan.]
- [Nama Instansi/Stakeholder 3, misal: Kementerian Komdigi/Publik]: [Saran edukasi publik, literasi keamanan siber, atau penguatan regulasi.]`;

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
  // Dalam Negeri — Keamanan, Ekonomi & Kedaulatan NKRI
  {
    name: "Google News ID (Nasional)",
    url: "https://news.google.com/rss/search?q=(%22keamanan+nasional%22+OR+kedaulatan+OR+%22stabilitas+ekonomi%22+OR+inflasi+OR+pangan)+Indonesia&hl=id&gl=ID&ceid=ID:id",
    scope: "Dalam Negeri",
    defaultCategory: "Keamanan NKRI",
    scout: "Wawa"
  },
  // Dalam Negeri — Serangan Siber, Malware, Spyware & Riset Siber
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
  // Luar Negeri — Blog & Media Siber Terverifikasi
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
  // Luar Negeri — Berita Global Malware, Spyware & Riset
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

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/<[^>]+>/g, "")
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = block.match(re);
  return m ? decodeXmlEntities(m[1]) : "";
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
      if (hrefMatch) link = decodeXmlEntities(hrefMatch[1]);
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
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      try {
        const res = await fetch(feed.url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; KantorAI-Patrol/1.0)",
            "Accept": "application/rss+xml, application/xml, text/xml, */*"
          },
          signal: controller.signal
        });
        if (!res.ok) throw new Error(`HTTP ${res.status} dari ${feed.name}`);
        const xml = await res.text();
        return parseRssItems(xml, feed, 4);
      } finally {
        clearTimeout(timer);
      }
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

  // Fallback langsung tanpa gagal walau parsing AI meleset
  let curatedIssues = buildFallbackIssues(articles);
  let usedAI = false;

  try {
    const digestLines = articles.slice(0, 28).map((a, i) =>
      `${i + 1}. [${a.scope}] (${a.source}) ${a.title} | ${a.link}`
    ).join("\n");

    const prompt = `Kamu adalah analis intelijen yang mengelompokkan hasil patroli berita/blog siber menjadi daftar isu siap LAPINTEL.
Kategori yang diizinkan (pilih tepat satu per isu):
- "Serangan Siber"
- "Malware / Spyware"
- "Riset Siber"
- "Keamanan NKRI"
- "Ekonomi"
- "Kedaulatan NKRI"

Scope yang diizinkan: "Dalam Negeri", "Luar Negeri", "Blog Siber DN", "Blog Siber LN".
Analis ("assignedTo"): "ipul", "pier", "imam", "lukman", "fauzi", "jaka", atau "yubi".
Scout ("scout"): "Wawa" atau "Hadi".

Aturan penting:
1. Kelompokkan berita serupa dari daftar di bawah menjadi 6 sampai 8 isu terpenting (bahasa Indonesia jelas).
2. WAJIB salin URL asli dari daftar (jangan pernah mengarang URL).
3. Format setiap elemen "sources" sebagai: "Nama Sumber - URL".
4. Keluarkan HANYA array JSON valid tanpa penjelasan atau markdown code fence.

Daftar berita:
${digestLines}`;

    const aiRes = await env.AI.run(AI_MODEL, {
      messages: [
        { role: "system", content: "Keluarkan hanya JSON array valid. Jangan tambahkan teks pembuka atau penutup." },
        { role: "user", content: prompt }
      ],
      max_tokens: 1800,
      temperature: 0.2
    });

    const rawText = String(aiRes?.response ?? "").trim();
    const jsonMatch = rawText.match(/\[[\s\S]*\]/);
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
      }
    }
  } catch {
    // Tetap gunakan hasil fallback RSS asli yang sudah dikelompokkan
  }

  return {
    ok: true,
    usedAI,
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

    // 2. Chat agen AI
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

        const messages = [
          { role: "system", content: systemPrompt },
          ...history.map((m: any) => ({
            role: m.role === "user" ? "user" : "assistant",
            content: String(m.text || m.content || "")
          })),
          { role: "user", content: message }
        ];

        const aiRes = await env.AI.run(AI_MODEL, {
          messages,
          max_tokens: 900,
          temperature: 0.4
        });

        return jsonResponse({ ok: true, reply: String(aiRes?.response || "Tidak ada respons AI.") });
      } catch (err: any) {
        return jsonResponse({ ok: false, error: String(err?.message || err) }, 500);
      }
    }

    // 3. Edit / Format dokumen (termasuk Format LAPINTEL)
    if (url.pathname === "/api/edit-doc" && request.method === "POST") {
      try {
        const body = await request.json() as any;
        const content = String(body.content || "");
        const instruction = String(body.instruction || "Rapikan teks ini.");
        const isLapintel = /lapintel/i.test(instruction);

        const aiRes = await env.AI.run(AI_MODEL, {
          messages: [
            {
              role: "system",
              content: isLapintel
                ? LAPINTEL_INSTRUCTION
                : "Kamu adalah editor dokumen profesional bahasa Indonesia. Keluarkan hanya hasil teks akhir dokumen yang sudah diperbaiki tanpa komentar tambahan."
            },
            {
              role: "user",
              content: `Instruksi: ${instruction}\n\nIsi dokumen:\n${content.slice(0, 8000)}`
            }
          ],
          max_tokens: 3400,
          temperature: 0.3
        });

        return jsonResponse({ ok: true, result: String(aiRes?.response || content) });
      } catch (err: any) {
        return jsonResponse({ ok: false, error: String(err?.message || err) }, 500);
      }
    }

    // Route bawaan Cloudflare Agents Starter
    return (await routeAgentRequest(request, env)) || new Response("Not found", { status: 404 });
  },

  // Opsional: Cron Trigger otomatis harian (tambahkan "triggers": { "crons": ["0 0 * * *"] } di wrangler.jsonc)
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runPatrol(env));
  }
};
