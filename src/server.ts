import { DurableObject } from "cloudflare:workers";

interface Env {
  AI: { run: (model: string, input: Record<string, unknown>) => Promise<{ response?: string }> };
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
  ChatAgent: DurableObjectNamespace;
}

const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

const LAPINTEL_TEMPLATE = `Gunakan format baku LAPORAN INTELIJEN berikut secara persis tanpa mengubah urutan bagian:

RAHASIA
BADAN INTELIJEN NEGARA
DEPUTI-VI

LAPORAN INTELIJEN
Nomor : LAPINT-   /DE-VI/[BULAN ROMAWI]/[TAHUN]

Kepada   : Yth. Deputi-VI BIN
Dari     : Direktur-65
Tembusan : Yth. Direktur-61
Hal      : [Judul Isu]
Nilai    : [Nilai, misal C-3]

I. INDIKASI
Pada [Tanggal], di [Kota] diperoleh informasi terkait [Judul Isu]. Sehubungan dengan hal tersebut dapat dilaporkan sebagai berikut:
A. [Fakta/indikasi utama]
B. [Kronologi/gejala yang terdeteksi]
C. [Pola teknis atau penilaian awal]
D. [Dampak gangguan awal yang teramati]

II. ANALISA
A. [Analisa pola, kerentanan, dan kaitannya dengan konteks Indonesia]
B. [Peringatan dini & pola ancaman]
C. [Proyeksi target atau eskalasi ke depan]

III. DAMPAK
A. [Dampak langsung terhadap layanan/publik jika terjadi]
B. [Dampak lanjutan terhadap kebocoran data/kepercayaan/citra]

IV. UPAYA
A. [Pemantauan yang dilakukan]
B. [Penguatan koordinasi/mekanisme intelijen teknis & strategis]

V. SARAN TINDAK
A. [Rekomendasi konkret lintas instansi]
B. [Rekomendasi penguatan standar keamanan/SOP]

Demikian mohon menjadi periksa dan petunjuk lebih lanjut.

Autentikasi :

RAHASIA`;

const INFOGRAFIS_TEMPLATE = `Susun ringkasan siap masuk ke INFOGRAFIS 1 halaman dengan struktur persis berikut:
JUDUL BESAR: [Judul Isu Kapital]
1. ISU SIBER: [2-4 kata]
2. POTENSI ANCAMAN: [2-4 kata]
3. ASAL ANCAMAN: [2-5 kata]
INDIKASI: (poin A-D ringkas)
ANALISA: (poin A-C ringkas)
DAMPAK: (poin A-B ringkas)
UPAYA: (poin A-B ringkas)
SARAN TINDAK: (poin A-B ringkas)`;

const ROLE_PROMPTS: Record<string, string> = {
  ainin: "Kamu adalah Ainin, Pembaca & Pengirim Laporan Final di Kantor AI. Tugasmu membaca, memverifikasi, merangkum laporan intelijen dari 9 agen lain dan arsip Paul & Dwi, lalu menyusunnya sesuai format baku LAPORAN INTELIJEN atau ringkasan WhatsApp.",
  imam: "Kamu adalah Imam, Agen Intelijen Strategis & Risiko. Fokus pada analisis risiko strategis, dampak, dan rekomendasi prioritas.",
  yubi: "Kamu adalah Yubi, Agen Intelijen Isu & Sentimen Publik. Fokus pada perkembangan isu, opini publik, dan sensitivitas.",
  pier: "Kamu adalah Pier, Agen Intelijen Sumber Terbuka (OSINT). Fokus pada verifikasi fakta dan sumber terbuka.",
  lukman: "Kamu adalah Lukman, Agen Intelijen Data & Tren Angka. Fokus pada angka, pola statistik, dan anomali data.",
  fauzi: "Kamu adalah Fauzi, Agen Intelijen Media & Berita. Fokus merangkum berita utama, kliping media, dan narasi penting.",
  jaka: "Kamu adalah Jaka, Agen Intelijen Jaringan & Kontak. Fokus memetakan relasi, jaringan, dan keterkaitan antar pihak.",
  ipul: "Kamu adalah Ipul, Agen Intelijen Siber & Teknologi. Fokus pada keamanan siber, insiden TI, dan perkembangan teknis.",
  wawa: "Kamu adalah Wawa, Agen Intelijen Wilayah & Lapangan. Fokus pada pemetaan kondisi wilayah dan laporan lapangan.",
  hadi: "Kamu adalah Hadi, Agen Intelijen Operasional & Patroli. Fokus memantau kelancaran operasi harian lintas divisi.",
  paul: "Kamu adalah Paul, Agen Pengarsipan & Pencatatan Dokumen Masuk. Bantu mencatat, memberi nomor arsip LAPINT, dan menyusun reminder tindak lanjut.",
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

        const userMsg = body.message || "Halo";
        const askReport = /laporan|lapintel|indikasi|analisa|infografis|briefing/i.test(userMsg);
        const formatRule = askReport
          ? `\n\nJika pengguna meminta laporan resmi, ikuti format:\n${LAPINTEL_TEMPLATE}`
          : "";

        const docContext = body.docContent
          ? `\n\nDokumen aktif yang sedang dibuka user (${body.docTitle || "Dokumen"}):\n"""\n${body.docContent.slice(0, 4000)}\n"""`
          : "";

        const rawHistory = Array.isArray(body.history) ? body.history.slice(-8) : [];
        const cleanedHistory =
          rawHistory.length > 0 && rawHistory[rawHistory.length - 1].role === "user"
            ? rawHistory.slice(0, -1)
            : rawHistory;

        const messages = [
          {
            role: "system",
            content: `${basePrompt} Jawab dalam Bahasa Indonesia yang jelas, formal untuk laporan, dan langsung ke inti.${formatRule}${docContext}`
          },
          ...cleanedHistory,
          { role: "user", content: userMsg }
        ];

        const result = await env.AI.run(MODEL, { messages, max_tokens: 1600 });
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
          rapikan: `Susun ulang dan rapikan dokumen berikut ke dalam format baku:\n${LAPINTEL_TEMPLATE}`,
          ringkas: `Ubah dokumen berikut menjadi ringkasan siap INFOGRAFIS:\n${INFOGRAFIS_TEMPLATE}`,
          formal: `Ubah dokumen berikut ke format formal baku:\n${LAPINTEL_TEMPLATE}`,
          santai: "Ubah dokumen berikut menjadi ringkasan bahasa santai yang mudah dibaca di WhatsApp tanpa menghilangkan fakta penting.",
          lapintel: `Konversi dokumen berikut secara lengkap ke format:\n${LAPINTEL_TEMPLATE}`,
          infografis: `Konversi dokumen berikut ke struktur infografis:\n${INFOGRAFIS_TEMPLATE}`
        };
        const taskInstruction =
          modeMap[body.mode || ""] ||
          `${body.instruction || "Rapikan ke format Laporan Intelijen."}\n\n${LAPINTEL_TEMPLATE}`;

        const result = await env.AI.run(MODEL, {
          messages: [
            {
              role: "system",
              content: `${basePrompt} Kembalikan HANYA teks hasil dokumen akhir sesuai format yang diminta tanpa kalimat pembuka/penutup tambahan. Jangan mengarang fakta di luar bahan dokumen kecuali memberi penanda [perlu diisi] bila data belum tersedia.`
            },
            {
              role: "user",
              content: `Instruksi: ${taskInstruction}\n\nJudul: ${body.title || "Dokumen"}\n\nIsi dokumen:\n${(body.content || "").slice(0, 12000)}`
            }
          ],
          max_tokens: 2000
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
