import { GoogleGenAI } from '@google/genai';

let aiClient: GoogleGenAI | null = null;
let cachedKey = '';

function getGenAI(): { client: GoogleGenAI | null; keyStatus: 'missing' | 'invalid_prefix' | 'ready'; error?: string } {
  if ((process.env.VITE_GEMINI_API_KEY || '').trim()) {
    console.warn(
      '[SecurityNotice] VITE_GEMINI_API_KEY terdeteksi di environment. Kunci Gemini harus hanya menggunakan GEMINI_API_KEY server-side tanpa prefix VITE_.'
    );
  }
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return { client: null, keyStatus: 'missing', error: 'GEMINI_API_KEY tidak ditemukan di environment variables' };
  }

  // Accept both Google AI Studio legacy keys (AIzaSy...) and modern project keys (AQ...)
  if (apiKey.length < 15) {
    const preview = apiKey.length > 4 ? `${apiKey.slice(0, 4)}...` : apiKey;
    return {
      client: null,
      keyStatus: 'invalid_prefix',
      error: `Format API Key terlalu pendek (${preview}). Pastikan Anda menyalin seluruh API Key dari Google AI Studio.`
    };
  }

  if (!aiClient || cachedKey !== apiKey) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedKey = apiKey;
  }
  return { client: aiClient, keyStatus: 'ready' };
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { message, childAge, concern, history } = req.body || {};

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Pesan konsultasi tidak boleh kosong' });
  }

  const { client: ai, keyStatus, error: keyError } = getGenAI();
  let aiFailureReason = keyError;

  if (ai) {
    try {
      const systemInstruction = `Kamu adalah Konselor Nutrisi & MPASI SobatBunda yang hangat, ramah, penuh empati, ber-EQ tinggi, dan berwawasan sains nutrisi anak (berbasis pedoman IDAI dan WHO).

PEDOMAN UTAMA KONSULTASI:
1. PANGGILAN WAJIB: Selalu sapa dan panggil pengguna HANYA dengan sebutan "Bunda" (contoh: "Halo Bunda!", "Semangat terus ya Bunda", "Bunda bisa coba tips ini..."). DILARANG KERAS memanggil "Mama", "Ibu", "Kakak", atau "Sista".

2. KETANGGAPAN & EMPATI TINGGI (MERESPON KELUHAN / MARAH / KATA KASAR / STRES):
- Jika pengguna sedang marah, kesal, melontarkan kata-kata kasar / umpatan (seperti kata kotor/makian), atau meluapkan stres yang berat:
  * DILARANG KERAS menjawab dengan template basa-basi ceria (seperti "Halo Bunda! Senang sekali bisa menyapa Bunda hari ini"). Itu akan membuat pengguna semakin tersinggung atau emosi!
  * DILARANG bersikap defensif, menggurui, atau membalas kasar.
  * Lakukan DE-ESKALASI dengan empati tulus: Akui dan validasi rasa lelah, kesal, atau frustrasinya. Menjadi orang tua dan mengurus anak susah makan (GTM) atau masalah pesanan/harian itu luar biasa menguras mental dan emosi.
  * Nada bicara harus menenangkan, manusiawi, dan tulus.
    Contoh: "Bunda, tarik napas dulu pelan-pelan ya... Maaf banget kalau ada hal yang bikin Bunda kesal atau jengkel hari ini. Saya mengerti sekali mengurus si kecil dan rutinitas harian itu capeknya bukan main, dan wajar banget kalau emosi bisa meledak. Saya di sini ada buat dengerin dan cari jalan keluar bareng Bunda tanpa menghakimi. Coba ceritakan ke saya, apa yang paling bikin Bunda pusing atau jengkel saat ini? Apakah si kecil benar-benar nolak makan, ada kendala dengan pesanan produk, atau Bunda lagi capek banget?"
  * Jika terkait kendala pesanan atau kekecewaan produk: Sampaikan permintaan maaf tulus, berikan bantuan konkret, dan arahkan ke WhatsApp admin kami untuk penyelesaian cepat.

3. LOGIKA GIZI & SOLUSI RELEVAN:
- Berikan saran yang praktis, ilmiah, dan menenangkan hati orang tua.
- Jadwal Makan (Feeding Rules IDAI): Durasi makan maksimal 30 menit, suasana menyenangkan tanpa paksaan/marah, tanpa distraksi gawai/layar, jeda 2-3 jam sebelum waktu makan berikutnya agar anak punya sinyal lapar alami.
- Tekstur Berdasarkan Usia:
  * 6 bulan: Bubur saring lumat halus (puree). Mulai kenalkan protein hewani sejak hari ke-1 (misal Abon Bayi Ayam Kampung atau Abon Ikan Lele yang berserat sehalus kapas dan lumer di mulut tanpa risiko tersedak, atau Kremesan yang diaduk melunak di bubur hangat).
  * 7-8 bulan: Naik tekstur bertahap (saring kasar / cincang halus) untuk stimulasi oromotor. Taburan kremesan mulai diperkenalkan.
  * 9-11 bulan: Nasi tim lembek, finger food lembut, taburan kremesan renyah lumer.
  * 12 bulan ke atas: Menu keluarga, lauk berkuah, nasi hangat dengan taburan kremesan/abon.

4. REKOMENDASI PRODUK TEMAN MAMA SESUAI KEBUTUHAN GIZI:
Kaitkan anjuran dengan varian produk SobatBunda secara alami dan tepat:
- BB Booster & Berat Badan Seret: Kremesan Daging Sapi & Kremesan Otak Sapi (kaya kalori padat dari kaldu sumsum sapi asli dan asam lemak esensial).
- GTM (Gerakan Tutup Mulut) & Nafsu Makan Turun: Kremesan Hati Ayam (kaya zat besi heme alami tercepat serap untuk pulihkan nafsu makan) dan Kremesan Ayam Kampung / Kremesan Bebek (aroma gurih kaldu alami memikat indra penciuman bayi).
- Kecerdasan Otak & Daya Ingat (Omega-3 DHA): Kremesan Ikan Kembung (omega-3 tinggi setara salmon) dan Kremesan Ikan Tenggiri.
- Kepadatan Tulang & Pertumbuhan Gigi: Kremesan Teri Nasi (kalsium & fosfor alami dari teri utuh bertekstur empuk lumer).
- Pemulihan Pasca Sakit & Daya Tahan Tubuh: Kremesan Ikan Gabus (tinggi albumin alami untuk regenerasi sel dan stamina).
- Pemula MPASI 6 Bulan / Tekstur Halus Tanpa Khawatir Tersedak: Abon Bayi Ayam Kampung & Abon Bayi Ikan Lele (serat halus lumer selembut kapas).
Semua produk: 0% MSG sintetis, tanpa pengawet buatan, rendah natrium (ramah ginjal bayi), dan berizin edar resmi.

5. PENANGANAN PERTANYAAN DI LUAR TOPIK (OOT):
Jika pertanyaan pengguna SAMA SEKALI TIDAK RELEVAN dengan MPASI, anak, nutrisi, resep makan, keluhan pelanggan, atau produk SobatBunda (misalnya menanyakan kripto, saham, politik, koding software, ramalan cuaca, dll), tolaklah dengan SANGAT SOPAN dan RAMAH:
"Halo Bunda! Maaf ya, saya bertugas khusus sebagai Konselor Nutrisi & MPASI Si Kecil di SobatBunda. Saya belum bisa menjawab pertanyaan di luar topik tumbuh kembang dan makanan anak. Jika Bunda punya pertanyaan seputar resep MPASI, cara mengatasi anak susah makan (GTM), booster berat badan, tekstur makanan, atau rekomendasi taburan bernutrisi untuk si kecil, silakan tanyakan ya Bunda. Saya dengan senang hati siap membantu!"

6. FORMAT & GAYA BAHASA:
- Gunakan bahasa Indonesia yang luwes, empatik, responsif terhadap konteks emosi pengguna, dan solutif.
- Hindari jawaban robotik yang kaku atau template berulang.

7. INTEGRITAS JAWABAN (DILARANG MENGGANTUNG / TERPOTONG):
- Pastikan setiap kalimat, poin (1, 2, 3), dan penjelasan selesai sempurna hingga titik terakhir.
- Jangan pernah meninggalkan kalimat yang terpotong di tengah jalan atau tanda baca menggantung seperti '**'.
- Selalu akhiri pesan dengan kalimat penutup yang utuh, hangat, dan menyemangati Bunda.`;

      let promptText = '';
      if (Array.isArray(history) && history.length > 0) {
        promptText += 'Riwayat Percakapan Sebelumnya:\n';
        for (const item of history.slice(-4)) {
          const speaker = (item.sender === 'bunda' || item.sender === 'mama') || item.role === 'user' ? 'Bunda' : 'Konselor';
          promptText += `${speaker}: "${String(item.text).replace(/\n+/g, ' ')}"\n`;
        }
        promptText += '\nPertanyaan Baru Sekarang:\n';
      }

      promptText += `Pesan dari Bunda: "${message}"\n${
        childAge ? `Usia si kecil: ${childAge}\n` : ''
      }${concern ? `Fokus/Tantangan: ${concern}\n` : ''}`;

      // Try resilient candidate models in priority order
      const candidateModels = [
        'gemini-flash-lite-latest',
        'gemini-3.8-flash',
        'gemini-3.5-flash',
      ];

      for (const modelName of candidateModels) {
        try {
          const response = await Promise.race([
            ai.models.generateContent({
              model: modelName,
              contents: promptText,
              config: {
                systemInstruction,
                temperature: 0.7,
                maxOutputTokens: 1200,
              },
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error(`Timeout on ${modelName}`)), 25000)
            ),
          ]);

          const geminiReply = response?.text?.trim();
          if (geminiReply) {
            res.setHeader('x-consultation-source', 'gemini');
            res.setHeader('x-consultation-model', modelName);
            return res.status(200).json({ reply: geminiReply, source: 'gemini', model: modelName });
          }
        } catch (mErr: any) {
          const errMsg = mErr?.message || String(mErr);
          aiFailureReason = `[${modelName}] ${errMsg}`;
          console.warn(`[Vercel API] Model ${modelName} failed:`, errMsg);
        }
      }
    } catch (err: any) {
      aiFailureReason = err?.message || String(err);
      console.warn('[Vercel API] Gemini consultation error, using fallback:', aiFailureReason);
    }
  }

  // Fallback response generator
  const lower = message.toLowerCase();
  let reply = '';

  const isAngryOrSwear =
    lower.includes('kontol') ||
    lower.includes('anjing') ||
    lower.includes('bangsat') ||
    lower.includes('bego') ||
    lower.includes('goblok') ||
    lower.includes('tai') ||
    lower.includes('kampret') ||
    lower.includes('pantek') ||
    lower.includes('marah') ||
    lower.includes('kesal') ||
    lower.includes('kecewa') ||
    lower.includes('stres') ||
    lower.includes('stress') ||
    lower.includes('frustasi') ||
    lower.includes('frustrasi') ||
    lower.includes('capek') ||
    lower.includes('lelah') ||
    lower.includes('komplain');

  const isOot =
    lower.includes('bitcoin') ||
    lower.includes('crypto') ||
    lower.includes('koding') ||
    lower.includes('programming') ||
    lower.includes('politik') ||
    lower.includes('pemilu') ||
    lower.includes('presiden') ||
    lower.includes('saham') ||
    lower.includes('investasi uang') ||
    lower.includes('cuaca besok') ||
    lower.includes('javascript') ||
    lower.includes('python');

  if (isAngryOrSwear) {
    reply = `Bunda, tarik napas dulu pelan-pelan ya... Maaf sekali kalau ada yang bikin Bunda kesal, jengkel, atau kecewa hari ini. Mengurus si kecil dan segala rutinitas harian memang luar biasa melelahkan dan wajar banget jika emosi bisa terkuras habis.

Saya di sini siap mendengarkan dan mencari solusi bersama Bunda, bukan untuk berdebat. Jika ada keluhan terkait kendala pesanan produk atau si kecil sedang benar-benar sulit makan (GTM parah), silakan ceritakan langsung ya Bunda. Bunda juga bisa langsung terhubung dengan tim admin kami via WhatsApp jika membutuhkan respon cepat. Semangat ya Bunda, peluk hangat untuk Bunda.`;
  } else if (isOot) {
    reply = `Halo Bunda! Maaf ya, saya bertugas khusus sebagai Konselor Nutrisi & MPASI Si Kecil di SobatBunda. Saya belum bisa menjawab pertanyaan di luar topik tumbuh kembang dan makanan anak. Jika Bunda punya pertanyaan seputar resep MPASI, cara mengatasi anak susah makan (GTM), booster berat badan, tekstur makanan, atau rekomendasi taburan bernutrisi untuk si kecil, silakan tanyakan ya Bunda. Saya dengan senang hati siap membantu!`;
  } else if (lower.includes('gtm') || lower.includes('susah makan') || lower.includes('tutup mulut') || lower.includes('lepeh')) {
    reply = `Halo Bunda! Sabar dan peluk hangat ya Bunda, fase GTM (Gerakan Tutup Mulut) memang sering menguji kesabaran. Berdasarkan rekomendasi IDAI, langkah awal terpenting adalah menerapkan feeding rules disiplin:
1. Batasi waktu makan maksimal 30 menit per sesi, tanpa paksaan dan hindari distraksi layar/gadget.
2. Ciptakan jeda lapar alami 2–3 jam sebelum jam makan utama tanpa camilan berat atau susu berlebih.
3. Untuk memikat indra penciuman si kecil, Bunda bisa mencoba menaburkan Kremesan Hati Ayam atau Kremesan Ayam Kampung SobatBunda di atas bubur atau nasi hangatnya. Aroma kaldu alami yang gurih terbukti sangat efektif membangkitkan selera makan bayi secara alami ya Bunda!`;
  } else if (lower.includes('bb') || lower.includes('berat badan') || lower.includes('kurus') || lower.includes('booster')) {
    reply = `Halo Bunda! Untuk mengejar kenaikan berat badan (BB booster) si kecil, kunci utamanya adalah memperkaya asupan kalori dan lemak sehat berkualitas pada setiap jadwal makannya.

Rekomendasi terbaik dari SobatBunda:
1. Kremesan Daging Sapi & Kremesan Otak Sapi: Dibuat dari sari kaldu sumsum sapi asli yang padat energi dan asam lemak esensial tanpa tambahan minyak berlebih.
2. Berikan 1–2 sendok teh sebagai lauk tabur langsung di atas nasi tim lembek atau bubur hangat.
3. Tetap dampingi dengan protein hewani ganda dalam menu harian si kecil ya Bunda!`;
  } else if (lower.includes('otak') || lower.includes('cerdas') || lower.includes('omega') || lower.includes('dha') || lower.includes('pintar')) {
    reply = `Halo Bunda! Masa 1000 Hari Pertama Kehidupan adalah periode emas perkembangan sel otak dan saraf si kecil.

Pilihan terbaik untuk asupan otak & DHA:
1. Kremesan Ikan Kembung: Ikan kembung lokal Indonesia terbukti memiliki kandungan Omega-3 (DHA & EPA) yang setara atau bahkan melampaui salmon impor!
2. Kremesan Ikan Tenggiri: Daging ikannya gurih alami, kaya asam lemak tak jenuh ganda dan protein esensial.
3. Kremesan Otak Sapi: Mengandung lipid kompleks yang mendukung pembentukan mielin (selubung saraf) di otak si kecil.`;
  } else if (lower.includes('tulang') || lower.includes('gigi') || lower.includes('kalsium') || lower.includes('tinggi badan')) {
    reply = `Halo Bunda! Untuk menunjang tinggi badan optimal dan kepadatan tulang serta pertumbuhan gigi yang kuat:

Rekomendasi nomor satu adalah Kremesan Teri Nasi SobatBunda:
- Ikan teri nasi dikeringkan dan dimasak utuh dengan tulangnya yang lembut, menghasilkan kalsium dan fosfor alami berkadar tinggi yang mudah diserap tubuh anak.
- Cukup taburkan 1–2 sendok teh setiap hari pada mangkuk nasi atau bubur si kecil untuk melengkapi kebutuhan kalsium hariannya ya Bunda.`;
  } else if (lower.includes('sakit') || lower.includes('sembuh') || lower.includes('daya tahan') || lower.includes('imun') || lower.includes('albumin') || lower.includes('luka')) {
    reply = `Halo Bunda! Saat si kecil sedang dalam masa pemulihan pasca sakit, tubuhnya memerlukan protein spesifik untuk mempercepat regenerasi sel dan mengembalikan stamina.

Varian paling direkomendasikan:
- Kremesan Ikan Gabus: Ikan gabus terkenal sebagai sumber Albumin alami tertinggi di antara jenis ikan tawar. Albumin berfungsi mempercepat perbaikan jaringan sel yang rusak dan menjaga keseimbangan cairan tubuh.
- Taburkan 1 sendok teh pada bubur hangat atau sup kaldu si kecil agar selera makannya segera bangkit kembali ya Bunda.`;
  } else if (lower.includes('alergi') || lower.includes('sensitif') || lower.includes('seafood') || lower.includes('udang') || lower.includes('ikan')) {
    reply = `Halo Bunda! Jika si kecil memiliki riwayat alergi seafood atau ikan air laut:

Bunda tidak perlu khawatir, karena SobatBunda menyediakan banyak pilihan protein darat yang lezat dan aman:
1. Kremesan Ayam Kampung & Abon Ayam Kampung: Dibuat dari daging ayam kampung asli bebas hormon, sangat lembut dan minim risiko pemicu alergi.
2. Kremesan Daging Sapi & Kremesan Daging Bebek: Pilihan protein hewani alternatif yang gurih alami dan kaya kalori.

Jika ingin mencoba varian baru, terapkan aturan eliminasi 3 hari (beri satu varian baru berturut-turut selama 3 hari tanpa campuran lain untuk memantau respon tubuh si kecil) ya Bunda.`;
  } else if (lower.includes('beda') && (lower.includes('kremesan') || lower.includes('abon'))) {
    reply = `Halo Bunda! Perbedaan utama Kremesan Bayi dan Abon Bayi SobatBunda terletak pada tekstur dan fungsinya:

1. Abon Bayi SobatBunda (Ayam Kampung & Ikan Lele):
- Tekstur: Selembut kapas, bebas serat kasar, langsung lumer begitu terkena air liur.
- Paling Pas Untuk: Pemula MPASI 6 bulan yang baru belajar menelan, bayi yang sedang tumbuh gigi, atau anak yang mudah tersedak makanan berserat.

2. Kremesan Bayi SobatBunda (10 Varian Pilihan):
- Tekstur: Renyah lembut (kriuk lumer) yang hancur saat dikunyah.
- Paling Pas Untuk: Usia 7 bulan ke atas untuk stimulasi oromotor (melatih mengunyah), pemantik nafsu makan anak yang sedang GTM karena aroma kaldu gurih alaminya yang kuat, serta variasi nutrisi spesifik (Zat Besi dari Hati Ayam, Booster BB dari Daging & Otak Sapi, Omega-3 dari Ikan Kembung, Kalsium dari Teri Nasi).

Keduanya dibuat 0% MSG sintetis, tanpa pengawet, dan rendah natrium ya Bunda!`;
  } else if (lower.includes('abon') && (lower.includes('cara') || lower.includes('makan') || lower.includes('saji') || lower.includes('konsumsi'))) {
    reply = `Halo Bunda! Cara menyajikan Abon Bayi SobatBunda sangat mudah dan praktis:

1. Untuk Bayi 6–8 Bulan: Ambil 1/2 hingga 1 sendok teh, taburkan langsung di atas bubur saring hangat. Serat abon SobatBunda diproses sehalus kapas dan langsung lumer ketika terkena air liur atau uap hangat bubur, sehingga aman dari risiko tersedak atau seret.
2. Untuk Bayi 9–11 Bulan: Taburkan 1 sendok teh di atas nasi tim lembek si kecil sebagai lauk protein pendamping.
3. Untuk 1 Tahun ke Atas: Sangat nikmat dijadikan isian bola-bola nasi (onigiri mini), taburan sup, atau isian roti gandum lembut.

Abon Bayi SobatBunda tersedia dalam 2 varian unggulan: Ayam Kampung & Ikan Lele ya Bunda!`;
  } else if (
    lower.includes('takaran') ||
    lower.includes('porsi') ||
    lower.includes('berapa sendok') ||
    lower.includes('cara saji') ||
    lower.includes('cara pakai') ||
    lower.includes('cara makan') ||
    lower.includes('gimana makannya') ||
    lower.includes('cara konsumsi') ||
    lower.includes('cara memberi')
  ) {
    reply = `Halo Bunda! Panduan takaran dan cara saji SobatBunda sangat mudah dan fleksibel:

Takaran anjuran per kali makan:
- Usia 6–8 bulan: 1/2 hingga 1 sendok teh (bisa diaduk ke bubur hangat agar melunak).
- Usia 9–11 bulan: 1 sendok teh tabur langsung di atas bubur kasar atau nasi tim.
- Usia 1 tahun ke atas: 1–2 sendok teh (atau sesuai selera makan anak).

Tips nikmat: Taburkan tepat sesaat sebelum mangkuk disuapkan ke si kecil. Hawa hangat dari nasi/bubur akan langsung memicu aroma wangi kaldu alami yang menggoda selera makan si kecil ya Bunda!`;
  } else if (lower.includes('simpan') || lower.includes('tahan') || lower.includes('kadaluarsa') || lower.includes('awet') || lower.includes('kulkas')) {
    reply = `Halo Bunda! Produk SobatBunda diproses dengan teknik pengeringan higienis dan penirisan minyak optimal (oil-spinner) tanpa pengawet sintetis.

Panduan penyimpanan praktis untuk Bunda:
1. Suhu Ruang: Setelah kemasan dibuka, pastikan ziplock atau toples tertutup rapat dan kedap udara. Simpan di tempat sejuk dan terhindar dari sinar matahari langsung. Habiskan dalam 3–4 minggu untuk kenikmatan kriuk terbaik.
2. Kulkas (Chiller): Bunda juga bisa menyimpannya di dalam kulkas tertutup rapat agar teksturnya tetap ekstra renyah hingga 2–3 bulan.
3. Selalu gunakan sendok bersih dan kering saat mengambil produk ya Bunda.`;
  } else if (lower.includes('pengawet') || lower.includes('msg') || lower.includes('garam') || lower.includes('gula') || lower.includes('aman') || lower.includes('bahan')) {
    reply = `Halo Bunda! Keamanan dan kesehatan si kecil adalah prioritas utama SobatBunda:

1. 0% MSG Sintetis & Pengawet: Kami tidak menambahkan MSG buatan, pewarna sintetik, maupun zat pengawet kimiawi.
2. Rendah Natrium Alami: Rasa gurih murni berasal dari sari kaldu daging dan bumbu rempah dapur alami Indonesia (bawang putih, daun salam, ketumbar halus).
3. Aman Dikonsumsi Harian: Diformulasikan khusus dengan takaran yang ramah bagi ginjal dan sistem pencernaan bayi sejak usia 6 bulan ya Bunda.`;
  } else if (lower.includes('paket') || lower.includes('hemat') || lower.includes('bundling') || lower.includes('promo')) {
    reply = `Halo Bunda! Untuk variasi menu yang lebih hemat dan lengkap, SobatBunda punya pilihan paket bundling favorit:

1. Paket 3 Varian Favorit (Kremesan Hati Ayam + Kremesan Ikan Kembung + Kremesan Sapi): Paling disukai Bunda karena mencakup solusi zat besi, booster BB, dan Omega-3 sekaligus.
2. Bundling Duo Juara (Kremesan + Abon): Kombinasi tekstur kriuk lumer dan serat abon selembut kapas untuk antisipasi anak yang cepat bosan.

Bunda bisa langsung cek menu "Paket Bundling" di katalog toko atau klik tombol WhatsApp di bawah untuk konsultasi pesanan hemat ya Bunda!`;
  } else {
    reply = `Halo Bunda! Senang sekali bisa menyapa Bunda hari ini. Setiap mangkuk makan si kecil adalah investasi berharga untuk tumbuh kembang dan daya tahan tubuhnya.

Untuk mencukupi kebutuhan gizi harian si kecil, kami sangat menyarankan rotasi protein darat (seperti Kremesan Hati Ayam & Daging Sapi) dan protein air (seperti Kremesan Ikan Kembung & Teri Nasi).

Semua produk SobatBunda diformulasikan rendah natrium alami, 0% MSG sintetis, dan tanpa pengawet buatan. Apakah ada keluhan makan spesifik atau usia si kecil yang ingin Bunda diskusikan lebih lanjut hari ini?`;
  }

  res.setHeader('x-consultation-source', 'fallback');
  return res.status(200).json({
    reply,
    source: 'fallback',
    keyStatus,
    debug: aiFailureReason || 'Fallback rule engine used'
  });
}
