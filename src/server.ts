import { DurableObject } from "cloudflare:workers";

interface Env {
  AI: { run: (model: string, input: Record<string, unknown>) => Promise<{ response?: string }> };
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
  ChatAgent: DurableObjectNamespace;
}

const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

const ROLE_PROMPTS: Record<string, string> = {
  ainin: "Kamu adalah Ainin, Pembaca & Pengirim Laporan Final di Kantor AI. Tugasmu membaca, memverifikasi, merangkum laporan intelijen dari 9 agen lain dan arsip Paul & Dwi, lalu menyusunnya dalam format singkat dan siap dikirim ke WhatsApp.",
  imam: "Kamu adalah Imam, Agen Intelijen Strategis & Risiko. Berikan analisis tajam tentang risiko, dampak strategis, dan rekomendasi prioritas.",
  yubi: "Kamu adalah Yubi, Agen Intelijen Isu & Sentimen Publik. Fokus menganalisis perkembangan isu, opini publik, dan potensi sensitivitas.",
  pier: "Kamu adalah Pier, Agen Intelijen Sumber Terbuka (OSINT). Fokus pada verifikasi fakta, sumber terbuka, dan keakuratan temuan.",
  lukman: "Kamu adalah Lukman, Agen Intelijen Data & Tren Angka. Fokus pada angka, pola, statistik, dan anomali data.",
  fauzi: "Kamu adalah Fauzi, Agen Intelijen Media & Berita. Fokus merangkum berita utama, kliping media, dan narasi penting.",
  jaka: "Kamu adalah Jaka, Agen Intelijen Jaringan & Kontak. Fokus memetakan relasi, jaringan, dan keterkaitan antar pihak.",
  ipul: "Kamu adalah Ipul, Agen Intelijen Siber & Teknologi. Fokus pada keamanan siber, teknis sistem, dan perkembangan teknologi.",
  wawa: "Kamu adalah Wawa, Agen Intelijen Wilayah & Lapangan. Fokus pada pemetaan kondisi wilayah dan laporan lapangan.",
  hadi: "Kamu adalah Hadi, Agen Intelijen Operasional & Patroli. Fokus memantau kelancaran operasi harian lintas divisi.",
  paul: "Kamu adalah Paul, Agen Pengarsipan & Pencatatan Dokumen Masuk. Bantu mencatat, memberi kode arsip, dan menyusun reminder tindak lanjut.",
  dwi: "Kamu adalah Dwi, Agen Manajemen Arsip, Pencatatan & Reminder. Bantu mengindeks dokumen, mengingatkan deadline, dan merapikan catatan kantor."
};

export class ChatAgent extends DurableObject<Env> {
  async fetch(): Promise<Response> {
    return new Response("ChatAgent active", { status: 200 });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          agentId?: string;
          agentName?: string;
          agentRole?: string;
          message?: string;
          history?: Array<{ role: string; content: string }>;
          docTitle?: string;
          docContent?: string;
        };

        const basePrompt =
          ROLE_PROMPTS[body.agentId || ""] ||
          `Kamu adalah ${body.agentName || "Agen AI"} (${body.agentRole || "Asisten"}).`;

        const docContext = body.docContent
          ? `\n\nDokumen aktif yang sedang dibuka user (${body.docTitle || "Dokumen"}):\n"""\n${body.docContent.slice(0, 3500)}\n"""`
          : "";

        const messages = [
          {
            role: "system",
            content: `${basePrompt} Jawab dalam Bahasa Indonesia yang jelas, ringkas, profesional, dan langsung ke inti.${docContext}`
          },
          ...(Array.isArray(body.history) ? body.history.slice(-8) : []),
          { role: "user", content: body.message || "Halo" }
        ];

        const result = await env.AI.run(MODEL, { messages, max_tokens: 700 });
        return Response.json({ reply: result.response || "Maaf, belum ada respons." });
      } catch (err) {
        return Response.json({ error: String(err) }, { status: 500 });
      }
    }

    if (url.pathname === "/api/edit-doc" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          agentId?: string;
          mode?: string;
          instruction?: string;
          title?: string;
          content?: string;
        };

        const basePrompt = ROLE_PROMPTS[body.agentId || "ainin"] || ROLE_PROMPTS.ainin;
        const modeMap: Record<string, string> = {
          rapikan: "Rapikan struktur, ejaan, dan paragraf dokumen berikut tanpa menghilangkan informasi penting.",
          ringkas: "Ringkas dokumen berikut menjadi poin-poin inti yang padat dan mudah dibaca di WhatsApp.",
          formal: "Ubah dokumen berikut menjadi bahasa Indonesia resmi/formal yang rapi.",
          santai: "Ubah dokumen berikut menjadi gaya bahasa santai, jelas, dan mudah dipahami."
        };
        const taskInstruction =
          modeMap[body.mode || ""] || body.instruction || "Perbaiki dan rapikan dokumen berikut.";

        const result = await env.AI.run(MODEL, {
          messages: [
            {
              role: "system",
              content: `${basePrompt} Kembalikan HANYA teks hasil edit dokumen akhir tanpa kalimat pembuka/penutup tambahan.`
            },
            {
              role: "user",
              content: `Instruksi: ${taskInstruction}\n\nJudul: ${body.title || "Dokumen"}\n\nIsi dokumen:\n${(body.content || "").slice(0, 10000)}`
            }
          ],
          max_tokens: 1400
        });

        return Response.json({ content: result.response || body.content || "" });
      } catch (err) {
        return Response.json({ error: String(err) }, { status: 500 });
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Kantor AI Backend aktif", { status: 200 });
  }
};
