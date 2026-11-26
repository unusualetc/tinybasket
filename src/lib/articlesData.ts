export type ArticleCategory =
  | 'Nutrisi Bayi'
  | 'Resep MPASI'
  | 'Tips Bunda'
  | 'Parenting'
  | 'Produk SobatBunda'
  | string;

export type ArticleStatus = 'Draft' | 'Published' | 'Done' | 'In progress' | 'Not started';

export interface ArticleReference {
  title: string;
  organization: string;
  url: string;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImage: string;
  coverImageAlt?: string;
  category: ArticleCategory;
  author: string;
  publishedDate: string;
  updatedDate: string;
  status: ArticleStatus;
  featured: boolean;
  seoTitle: string;
  seoDescription: string;
  focusKeyword?: string;
  secondaryKeywords?: string[];
  tags: string[];
  contentHtml: string;
  highlightedTip?: string;
  relatedProductSlugs: string[];
  references?: ArticleReference[];
  wordCount?: number;
  qcStatus?: 'passed' | 'draft_review';
  qcNotes?: string[];
  source: 'notion' | 'fallback' | 'local';
}

export const fallbackArticlesData: Article[] = [
  // ==========================================
  // KATEGORI 1: NUTRISI BAYI (3 Artikel)
  // ==========================================
  {
    id: 'artikel-nutrisi-01',
    title: 'Mengapa Protein Hewani & Zat Besi Krusial Sejak Hari Pertama MPASI 6 Bulan',
    slug: 'kebutuhan-zat-besi-protein-hewani-mpasi-cegah-stunting',
    excerpt:
      'Memasuki usia 6 bulan, cadangan zat besi bawaan lahir bayi mulai habis sementara ASI saja tidak lagi mencukupi. Kenali pentingnya protein hewani harian untuk cegah stunting dan optimalkan kecerdasan otak.',
    coverImage: '/src/assets/images/art_nutrisi_besi_1792496233809.jpg',
    category: 'Nutrisi Bayi',
    author: 'Tim Nutrisi SobatBunda',
    publishedDate: '2026-10-01',
    updatedDate: '2026-10-10',
    status: 'Published',
    featured: true,
    seoTitle: 'Protein Hewani & Zat Besi MPASI 6 Bulan untuk Cegah Stunting — SobatBunda',
    seoDescription:
      'Panduan lengkap pemenuhan protein hewani dan zat besi heme sejak awal MPASI 6 bulan untuk mencegah anemia defisiensi besi dan stunting sesuai anjuran IDAI.',
    tags: ['Nutrisi Bayi', 'Protein Hewani', 'Zat Besi', 'Cegah Stunting', 'MPASI 6 Bulan'],
    highlightedTip:
      'Pesan Dokter Anak: Zat besi dari sumber hewani (heme iron) memiliki tingkat penyerapan hingga 25%, jauh lebih tinggi dibandingkan zat besi nabati (non-heme iron) yang hanya diserap sekitar 1-5%. Berikan minimal 1 sumber protein hewani di setiap jadwal makan utama.',
    relatedProductSlugs: ['abon-ayam', 'kremesan-daging-sapi', 'kremesan-hati-ayam'],
    source: 'fallback',
    contentHtml: `
      <p>Momen memulai Makanan Pendamping ASI (MPASI) pada usia 6 bulan sering kali diiringi rasa antusias sekaligus cemas bagi Bunda. Salah satu pemahaman gizi modern yang sangat ditekankan oleh Ikatan Dokter Anak Indonesia (IDAI) maupun World Health Organization (WHO) adalah bahwa <strong>protein hewani harus diberikan sejak hari pertama MPASI</strong>, bukan ditunda hingga bayi berusia 8 atau 9 bulan.</p>

      <h2>1. Mengapa Cadangan Zat Besi Bayi Berkurang Drastis di Usia 6 Bulan?</h2>
      <p>Saat berada di dalam kandungan, janin menimbun cadangan zat besi dari ibu yang umumnya bertahan hingga usia sekitar 4 sampai 6 bulan setelah lahir. Setelah melewati usia 6 bulan, laju pertumbuhan fisik dan perkembangan sel-sel otak bayi berlangsung sangat cepat, sehingga cadangan zat besi bawaan tersebut habis terpakai. Sementara itu, kandungan zat besi dalam ASI secara alami tidak lagi mampu menutup 100% kebutuhan harian si kecil.</p>
      <p>Data klinis menunjukkan bahwa sekitar 97% kebutuhan zat besi bayi usia 6-11 bulan harus dipenuhi dari makanan pendamping. Jika kebutuhan ini tidak terpenuhi, bayi berisiko mengalami Anemia Defisiensi Besi (ADB). Anemia pada 1.000 hari pertama kehidupan dapat berdampak permanen terhadap penurunan fungsi kognitif, daya ingat, konsentrasi, serta daya tahan tubuh.</p>

      <h2>2. Keunggulan Zat Besi Heme dari Protein Hewani</h2>
      <p>Sering kali ada anggapan bahwa bayam atau sayuran hijau cukup untuk menambah darah. Namun, dalam ilmu gizi pediatrik, terdapat perbedaan besar antara zat besi heme dan non-heme:</p>
      <ul>
        <li><strong>Zat Besi Heme:</strong> Berasal dari daging merah (daging sapi), hati ayam, unggas, serta ikan. Bioavailabilitasnya mencapai 20-30%, artinya tubuh bayi dapat langsung menyerap dan memanfaatkannya secara efisien tanpa banyak terhambat oleh zat lain.</li>
        <li><strong>Zat Besi Non-Heme:</strong> Berasal dari tumbuh-tumbuhan seperti brokoli, bayam, dan kacang-kacangan. Tingkat penyerapannya sangat rendah (hanya 1-5%) dan sering kali terhambat oleh asam fitat alami yang ada pada tanaman.</li>
      </ul>
      <p>Oleh karena itu, menu MPASI tunggal berbasis buah atau sayur murni sudah tidak lagi direkomendasikan sebagai menu utama. Menu lengkap 4 bintang yang kaya protein hewani adalah standar emas yang harus dipenuhi sejak suapan pertama.</p>

      <h2>3. Peran Protein Hewani dalam Pencegahan Stunting</h2>
      <p>Stunting bukan sekadar masalah anak berbadan pendek, melainkan kegagalan tumbuh kembang akibat malnutrisi kronis yang berdampak pada volume otak. Protein hewani mengandung profil asam amino esensial yang lengkap (seperti leusin, isoleusin, dan valin) yang menjadi pemicu hormon pertumbuhan IGF-1 (Insulin-like Growth Factor 1). Hormon inilah yang merangsang lempeng pertumbuhan tulang panjang dan replikasi sel-sel tubuh secara optimal.</p>

      <h2>4. Rekomendasi Porsi Harian Sesuai Usia Bayi</h2>
      <p>Berdasarkan anjuran IDAI, berikut takaran protein hewani yang perlu ada di piring makan bayi setiap harinya:</p>
      <ul>
        <li><strong>Usia 6-8 Bulan:</strong> Berikan 1-2 sendok makan daging sapi, ayam, atau ikan giling halus (sekitar 30-45 gram bahan mentah) per hari, dibagi dalam 2-3 kali makan utama.</li>
        <li><strong>Usia 9-11 Bulan:</strong> Tingkatkan porsi menjadi 3 sendok makan daging cincang atau lauk hewani padat gizi (sekitar 60-75 gram) per hari, dibagi dalam 3 kali makan utama plus 1-2 kali camilan bergizi.</li>
      </ul>

      <h2>5. Tips Praktis Memastikan Asupan Protein Hewani di Meja Makan</h2>
      <p>Bunda tidak perlu merasa terbebani untuk menyajikan hidangan rumit setiap jam makan. Kuncinya adalah konsistensi dan variasi:</p>
      <ul>
        <li>Sediakan variasi protein hewani berbeda setiap hari: hari ini daging ayam kampung, besok ikan kembung, lusa hati sapi atau bebek.</li>
        <li>Bila waktu memasak Bunda terbatas, gunakan lauk pendamping praktis berkualitas tinggi seperti <strong>Abon Bayi</strong> bertekstur halus (mulai usia 6 bulan+) atau <strong>Kremesan Hati Ayam</strong> (mulai usia 8 bulan+) dari SobatBunda yang dibuat murni 100% protein hewani asli tanpa MSG dan tanpa pengawet.</li>
        <li>Kombinasikan dengan sumber vitamin C (seperti jeruk manis peras atau tomat kukus) untuk semakin melipatgandakan penyerapan zat besi di saluran cerna si kecil.</li>
      </ul>
      <blockquote>"Setiap sendok protein hewani yang Bunda suapkan hari ini adalah investasi berharga bagi kecerdasan dan masa depan buah hati tercinta."</blockquote>
    
      <h2>FAQ Seputar Pemberian Santan Kelapa untuk MPASI</h2>
      <p><strong>Apakah santan kelapa aman untuk bayi 6 bulan?</strong> Ya, dokter anak dan konsultan nutrisi IDAI menegaskan bahwa santan kelapa murni merupakan sumber asam lemak tak jenuh dan asam laurat yang sangat baik. Asam laurat adalah komponen yang sama dengan yang ditemukan pada ASI, berfungsi meningkatkan daya tahan tubuh serta memberikan kalori padat untuk bayi yang berat badannya sulit naik.</p>
      <p><strong>Bagaimana jika bayi mengalami diare atau sembelit setelah konsumsi santan?</strong> Mulailah secara bertahap dari 1 sendok teh santan encer. Amati feses dan respon saluran cerna selama 2-3 hari. Bila bayi mencerna dengan baik, Bunda dapat meningkatkan porsinya hingga 1 sendok makan santan segar per porsi makan.</p>
  
    
      <h2>FAQ Seputar Konsumsi Hati Sapi untuk Bayi MPASI</h2>
      <p><strong>Apakah hati sapi mengandung racun atau residu antibiotik?</strong> Hati berfungsi menyaring zat racun di dalam tubuh hewan, namun zat racun tersebut tidak disimpan di dalam sel hati melainkan dinetralisir dan dikeluarkan lewat empedu dan ginjal. Sel hati justru menyimpan nutrisi esensial seperti zat besi heme, tembaga, seng, dan vitamin A. Untuk memastikan keamanan optimal, selalu beli hati sapi dari rumah potong hewan resmi yang terjamin kesehatannya.</p>
      <p><strong>Bolehkah hati sapi dihaluskan bersama kaldu dan dibekukan?</strong> Boleh. Puree hati sapi kukus dapat dibekukan dalam cetakan silikon hingga 1 bulan. Namun tekstur terbaik dan aroma paling harum tetap didapatkan bila dimasak segar atau disajikan dalam bentuk taburan praktis seperti Kremesan Hati Ayam SobatBunda.</p>
  
    
      <h2>Tahap Perkembangan Menggenggam Makanan (Grasping Milestones)</h2>
      <p>Proses stimulasi makan mandiri mengikuti tahap perkembangan motorik alami anak:</p>
      <ul>
        <li><strong>Usia 6-7 Bulan:</strong> Bayi menggunakan seluruh telapak tangan untuk meraih benda (Palmar Grasp). Pada tahap ini, makanan berbentuk batang panjang seperti wortel kukus lebih mudah digenggam daripada butiran kecil.</li>
        <li><strong>Usia 8-9 Bulan:</strong> Bayi mulai menggunakan ibu jari dan empat jari lainnya secara bersamaan (Raking Grasp) untuk menarik makanan mendekat. Bola-bola nasi berbalut abon berukuran sedang sangat ideal pada tahap ini.</li>
        <li><strong>Usia 10-12 Bulan:</strong> Koordinasi jari jemari semakin presisi menggunakan ujung ibu jari dan telunjuk (Pincer Grasp). Si kecil kini mampu mengambil remah-remah kremesan atau sebutir kacang polong empuk dengan sangat terampil.</li>
      </ul>
      <h2>Pertolongan Pertama jika Anak Memasukkan Makanan Terlalu Banyak</h2>
      <p>Bila si kecil memasukkan seluruh bola nasi ke dalam mulutnya sekaligus, jangan langsung panik dan mengorek mulutnya dengan jari karena dapat mendorong makanan semakin dalam ke kerongkongan. Duduklah di depannya, buka mulut Bunda lebar-lebar sambil berkata: <em>"Yuk lepeh sedikit, Nak."</em> Anak akan meniru ekspresi Bunda dan mengeluarkan kelebihan makanan dengan aman.</p>
  
    
      <h2>Peran Dukungan Ayah dan Lingkungan Rumah</h2>
      <p>Mengatasi anak yang GTM bukan semata-mata tanggung jawab Bunda seorang diri. Keterlibatan Ayah sangat membantu menurunkan level stres di rumah. Sering kali, anak yang menolak disuapi Bunda justru mau membuka mulut ketika Ayah yang menemani dengan gaya bercerita yang berbeda. Bergantian peran menyuapi memberikan ruang bagi Bunda untuk beristirahat dan menjaga kesehatan mental.</p>
      <h2>Kapan Harus Berkonsultasi ke Dokter Spesialis Anak?</h2>
      <p>Bunda disarankan membawa si kecil ke dokter spesialis anak (Sp.A) bila GTM disertai tanda bahaya (red flags) berikut: berat badan turun selama 2 bulan berturut-turut, anak selalu tersedak atau muntah menyemprot setiap kali menelan makanan padat, timbul sariawan luas di rongga mulut, atau anak tampak lemas dan tidak aktif bergerak.</p>
  
    
      <h2>Checklist Sterilisasi Peralatan Dapur MPASI</h2>
      <p>Kekebalan usus bayi belum sekuat orang dewasa, sehingga protokol pembersihan alat masak perlu diperhatikan secara seksama:</p>
      <ul>
        <li>Rendam spons cuci piring dalam air panas mendidih minimal seminggu sekali untuk membunuh kuman anaerob.</li>
        <li>Hindari talenan kayu yang sudah memiliki guratan dalam atau retakan karena celah tersebut menjadi sarang berkembang biak bakteri <em>E. coli</em>. Gunakan talenan plastik polipropilena yang mudah dibersihkan dan cepat kering.</li>
        <li>Pastikan karet silikon penutup wadah kaca dibuka dan dicuci terpisah saat membersihkan toples agar tidak ada sisa uap lemak yang tertinggal dan berjamur.</li>
      </ul>
      <h2>Trik Membawa Bekal MPASI Saat Bepergian ke Luar Kota</h2>
      <p>Jika bepergian lebih dari 3 jam, gunakan tas pendingin (cooler bag) yang dilengkapi minimal 3 buah ice gel beku. Makanan beku dapat bertahan dalam kondisi dingin selama 6-8 jam perjalanan. Begitu sampai di tujuan, segera pindahkan kembali ke freezer penginapan.</p>
  
    
      <h2>Tanda-Tanda Kesiapan Fisik Bayi Mencoba Tekstur Renyah</h2>
      <p>Sebelum memberikan taburan renyah lembut di atas makanannya, pastikan Bunda mengamati indikator perkembangan berikut:</p>
      <ul>
        <li>Bayi sudah tidak lagi mendorong sendok keluar secara otomatis menggunakan lidahnya (reflek ekstrusi lidah sudah negatif).</li>
        <li>Bayi senang memasukkan teether atau mainan berbahan silikon ke dalam mulutnya dan menggigitnya dengan kuat menggunakan gusi samping.</li>
        <li>Bayi menunjukkan ketertarikan visual yang nyata saat melihat orang tua atau kakaknya mengunyah makanan renyah di meja makan.</li>
      </ul>
      <h2>Mengapa Tidak Boleh Memberikan Kerupuk Dewasa pada Bayi?</h2>
      <p>Kerupuk biasa yang dijual di warung mengandung kadar natrium (garam) dan penyedap rasa sintetis yang sangat tinggi, melampaui batas toleransi ginjal bayi. Selain itu, minyak goreng yang digunakan berulang kali mengandung asam lemak trans yang berbahaya bagi pembuluh darah si kecil. Pilihlah lauk renyah khusus bayi yang dibuat dari kaldu murni tanpa garam dan minyak berlebih.</p>
  
    
      <h2>Pengaruh Tekanan Makan terhadap Pola Hubungan Emosional</h2>
      <p>Studi psikologi perkembangan menunjukkan bahwa anak yang sering dipaksa menghabiskan makanan (coercive feeding) cenderung memiliki tingkat kecemasan yang lebih tinggi dan berisiko mengembangkan kebiasaan makan sembunyi-sembunyi (secretive eating) saat memasuki usia sekolah dasar. Sebaliknya, anak yang diberi ruang untuk merasakan lapar dan kenyang alami tumbuh menjadi individu yang memiliki citra tubuh positif dan hubungan harmonis dengan makanan sehat.</p>
      <h2>Tips Menghadapi Komentar Negatif dari Kerabat</h2>
      <p>Bila ada kerabat yang berkomentar: <em>"Kok makannya cuma sedikit, nanti kurus lho,"</em> tanggapilah dengan senyuman dan penjelasan medis yang tenang: <em>"Kata dokter anak, kapasitas lambung Adek baru seukuran kepalan tangannya. Yang penting pertambahan berat badannya di buku KIA tetap hijau dan anaknya ceria aktif."</em></p>
  
    
      <h2>Ragam Ide Interaksi Hangat Tanpa Layar di Meja Makan</h2>
      <p>Bunda bisa mencoba beberapa permainan komunikasi ringan untuk membuat si kecil antusias menikmati makanannya:</p>
      <ul>
        <li><strong>Cerita Petualangan Sendok:</strong> Gerakkan sendok perlahan menyerupai pesawat kecil atau kereta api sambil membuat efek suara lembut yang menyenangkan.</li>
        <li><strong>Tebak Bunyi Gigitan:</strong> Dengarkan bersama si kecil bunyi kriuk halus saat ia mengunyah taburan kremesan lembut di mulutnya, lalu berikan tepuk tangan ceria.</li>
        <li><strong>Eksplorasi Warna Makanan:</strong> Tunjuk warna merah wortel, warna hijau brokoli, dan warna keemasan taburan abon untuk memperkaya kosakata visualnya.</li>
      </ul>
      <h2>Membangun Kebiasaan Sarapan dan Makan Malam Bersama</h2>
      <p>Duduk mengelilingi meja makan yang sama bersama ayah, bunda, dan saudara kandung setidaknya sekali sehari memberikan rasa aman emosional yang tak ternilai bagi jiwa si kecil. Momen inilah yang meletakkan fondasi kecerdasan sosial anak sebelum ia memasuki dunia luar.</p>
  
    
      <h2>Tips Memadukan Abon dan Kremesan untuk Anak Usia di Atas 1 Tahun</h2>
      <p>Ketika anak telah berusia 1 tahun ke atas, kemampuan mengunyahnya sudah hampir setara dengan orang dewasa. Pada fase ini, memadukan <strong>Abon Bayi</strong> yang kaya serat halus bersama <strong>Kremesan Bayi</strong> yang renyah di atas nasi hangat menciptakan perpaduan rasa dan tekstur yang sangat kaya, menjadikannya senjata andalan saat anak mengalami fase picky eater balita.</p>
      <h2>Keamanan Kemasan SobatBunda untuk Perjalanan Traveling</h2>
      <p>Kemasan pouch ziplock dan toples bersegel SobatBunda dirancang kedap udara dan kokoh, sehingga praktis dimasukkan ke dalam diaper bag tanpa risiko tumpah atau melempem. Bunda dapat dengan tenang membawa bekal nutrisi protein hewani murni ke mana pun keluarga kecil Bunda bepergian.</p>
  
    
      <h2>Uji Laboratorium Mutu Pangan Berkala</h2>
      <p>Setiap formulasi resep di dapur SobatBunda melewati serangkaian pengujian laboratorium pangan terakreditasi untuk memastikan produk kami bebas dari cemaran mikrobiologi patogen (seperti <em>E. coli</em>, <em>Staphylococcus aureus</em>, dan <em>Salmonella</em>) serta bebas dari logam berat berbahaya (seperti timbal, merkuri, dan arsenik). Kami memastikan bahwa standar keamanan produk yang kami rilis memenuhi batas kelayakan pangan bayi menurut BPOM RI.</p>
      <h2>Dukungan bagi Peternak dan Nelayan Lokal Indonesia</h2>
      <p>Dengan memilih daging sapi lokal, ayam kampung peternak rakyat, serta ikan segar hasil tangkapan nelayan pesisir Nusantara, SobatBunda tidak hanya menyajikan makanan sehat untuk si kecil, tetapi juga ikut berkontribusi membangun ekosistem pangan lokal yang berdaulat dan berkelanjutan di tanah air.</p>
  
    `,
  },
  {
    id: 'artikel-nutrisi-02',
    title: 'Keunggulan Omega-3 & DHA Ikan Kembung: Superfood Lokal Terbaik untuk Otak Si Kecil',
    slug: 'omega-3-dha-ikan-kembung-nutrisi-otak-bayi',
    excerpt:
      'Sering dianggap remeh karena harganya terjangkau, ikan kembung lokal ternyata memiliki kadar asam lemak Omega-3 dan DHA yang melampaui salmon impor. Inilah alasan ilmiah mengapa ikan kembung wajib ada di menu MPASI.',
    coverImage: '/src/assets/images/art_omega_otak_1792496232926.jpg',
    category: 'Nutrisi Bayi',
    author: 'Tim Nutrisi SobatBunda',
    publishedDate: '2026-10-03',
    updatedDate: '2026-10-11',
    status: 'Published',
    featured: false,
    seoTitle: 'Omega-3 & DHA Ikan Kembung untuk Otak Bayi MPASI — SobatBunda',
    seoDescription:
      'Perbandingan nutrisi ikan kembung lokal vs salmon. Pelajari manfaat DHA, EPA, dan protein tinggi ikan kembung untuk perkembangan kecerdasan otak si kecil.',
    tags: ['Nutrisi Bayi', 'Ikan Kembung', 'Omega 3', 'DHA', 'MPASI Ikan'],
    highlightedTip:
      'Fakta Nutrisi Kemenkes: Dalam 100 gram ikan kembung terkandung sekitar 2,2-2,6 gram asam lemak Omega-3 (DHA & EPA), sedangkan salmon impor rata-rata mengandung 1,4-1,6 gram per 100 gram. Ikan lokal segar jauh lebih unggul dan minim paparan pengawet rantai dingin.',
    relatedProductSlugs: ['kremesan-ikan-kembung', 'kremesan-ikan-tenggiri'],
    source: 'fallback',
    contentHtml: `
      <p>Ketika memasuki fase MPASI, banyak Bunda berlomba-lomba mencari ikan salmon impor di supermarket dengan keyakinan bahwa salmon adalah pilihan terbaik untuk menutrisi otak anak. Padahal, perairan Indonesia menyimpan harta karun nutrisi yang luar biasa berharga: <strong>ikan kembung (Rastrelliger sp.)</strong>.</p>

      <h2>1. Perbandingan Kandungan Omega-3: Kembung vs Salmon</h2>
      <p>Berdasarkan data komposisi pangan dari Kementerian Kesehatan RI dan berbagai riset biokimia kelautan, ikan kembung segar mengandung asam lemak tak jenuh ganda (PUFA) rantai panjang yang sangat melimpah. Rata-rata 100 gram ikan kembung mengandung sekitar 2,2 gram hingga 2,6 gram Omega-3, sementara ikan salmon umumnya mengandung sekitar 1,4 hingga 1,9 gram dalam porsi yang setara.</p>
      <p>Selain keunggulan pada angka nutrisi murni, ikan kembung yang dibeli di pasar tradisional atau pasar modern lokal umumnya memiliki tingkat kesegaran lebih tinggi karena waktu tempuh dari nelayan ke meja makan jauh lebih singkat dibandingkan salmon beku yang harus menempuh perjalanan kargo ribuan mil.</p>

      <h2>2. Mengapa DHA & EPA Krusial bagi Otak Bayi?</h2>
      <p>Hampir 60% bobot kering otak manusia terdiri atas jaringan lemak, dan komponen struktural utamanya adalah Docosahexaenoic Acid (DHA). Pada dua tahun pertama kehidupan si kecil:</p>
      <ul>
        <li><strong>Mielinisasi Saraf:</strong> DHA berfungsi membentuk selubung mielin yang membungkus serabut saraf. Mielin yang sehat mempercepat transmisi sinyal listrik antar sel saraf, memungkinkan si kecil memproses informasi, merespons suara, dan mengkoordinasikan gerak tubuh dengan cepat.</li>
        <li><strong>Perkembangan Retina Mata:</strong> DHA terkonsentrasi sangat tinggi di sel fotoreseptor retina, mendukung ketajaman penglihatan dan persepsi visual si kecil.</li>
        <li><strong>Keseimbangan Emosi dan Kognisi:</strong> EPA (Eicosapentaenoic Acid) berperan dalam meredakan inflamasi serta menjaga fluiditas membran sel, yang berhubungan erat dengan konsentrasi dan stabilitas suasana hati si kecil saat belajar hal baru.</li>
      </ul>

      <h2>3. Bebas dari Risiko Akumulasi Merkuri Berbahaya</h2>
      <p>Sebagai ikan pelagis kecil yang berada di rantai makanan bawah dan berumur relatif pendek, ikan kembung memiliki tingkat akumulasi merkuri dan logam berat yang sangat rendah. Hal ini menjadikannya pilihan yang sangat aman dikonsumsi rutin oleh bayi usia MPASI, ibu hamil, maupun ibu menyusui tanpa rasa khawatir.</p>

      <h2>4. Cara Memilih Ikan Kembung yang Segar di Pasar</h2>
      <p>Agar kandungan asam lemak sehatnya tidak teroksidasi, perhatikan ciri-ciri fisik berikut saat berbelanja:</p>
      <ul>
        <li><strong>Mata Ikan:</strong> Harus cembung, bening, dan pupilnya berwarna hitam jernih, bukan cekung ke dalam atau keruh kemerahan.</li>
        <li><strong>Insang:</strong> Berwarna merah segar terang dan tertutup lendir tipis bening alami, bukan abu-abu atau berbau asam busuk.</li>
        <li><strong>Elastisitas Daging:</strong> Saat ditekan lembut dengan ujung jari, daging ikan harus membal kembali dengan cepat dan tidak meninggalkan cekungan lembek.</li>
      </ul>

      <h2>5. Cara Mudah Menyajikan Ikan Kembung Tanpa Amis dan Tanpa Duri</h2>
      <p>Tantangan utama mengolah ikan kembung segar di rumah adalah duri halus dan aromanya yang cukup kuat bila tidak diolah dengan rempah yang tepat. Berikut tips dari dapur SobatBunda:</p>
      <ul>
        <li>Lumuri filet ikan dengan perasan jeruk nipis dan parutan jahe selama 10 menit sebelum dikukus bersama daun salam dan serai.</li>
        <li>Gunakan teknik fillet teliti atau pilih alternatif taburan siap saji seperti <strong>Kremesan Ikan Kembung SobatBunda</strong> (mulai 8 bulan+) yang dibuat dari sari kaldu ikan kembung segar murni tanpa duri, memberikan gurih alami yang disukai si kecil.</li>
      </ul>
      <blockquote>"Superfood tidak harus mahal atau berasal dari negeri seberang. Kekayaan laut Nusantara memberikan yang terbaik untuk masa depan generasi emas Indonesia."</blockquote>
    `,
  },
  {
    id: 'artikel-nutrisi-03',
    title: 'Manfaat Albumin Ikan Gabus dan Kalsium Alami Teri Nasi untuk Pertumbuhan Tulang & Sel Bayi',
    slug: 'manfaat-albumin-ikan-gabus-dan-kalsium-teri-nasi-bayi',
    excerpt:
      'Dari percepatan regenerasi jaringan hingga pemadatan struktur tulang dan gigi sejak dini, kombinasi protein albumin ikan gabus dan kalsium alami teri nasi adalah tambang emas gizi untuk pertumbuhan optimal si kecil.',
    coverImage: '/src/assets/images/art_albumin_tulang_1792496234030.jpg',
    category: 'Nutrisi Bayi',
    author: 'Tim Nutrisi SobatBunda',
    publishedDate: '2026-10-05',
    updatedDate: '2026-10-12',
    status: 'Published',
    featured: false,
    seoTitle: 'Manfaat Albumin Ikan Gabus & Kalsium Teri Nasi Bayi — SobatBunda',
    seoDescription:
      'Ulasan medis khasiat albumin ikan gabus untuk penyembuhan jaringan dan kalsium bioavailable teri nasi tanpa duri untuk tumbuh kembang bayi MPASI.',
    tags: ['Nutrisi Bayi', 'Ikan Gabus', 'Albumin', 'Teri Nasi', 'Kalsium Bayi'],
    highlightedTip:
      'Tips Aman Penyajian: Ikan teri nasi segar berukuran sangat kecil sehingga tulangnya lunak dan dapat dimakan seutuhnya. Ini menjadikannya sumber kalsium alami terbaik yang diserap tubuh bersama mineral fosfor dan magnesium secara seimbang.',
    relatedProductSlugs: ['kremesan-ikan-gabus', 'kremesan-teri-nasi'],
    source: 'fallback',
    contentHtml: `
      <p>Bagi para bunda yang sedang menyusun menu MPASI harian, dua jenis ikan air tawar dan air laut lokal ini patut mendapatkan tempat istimewa: <strong>ikan gabus (Channa striata)</strong> dan <strong>ikan teri nasi (Stolephorus sp.)</strong>. Keduanya memiliki profil mikronutrien dan makronutrien spesifik yang saling melengkapi.</p>

      <h2>1. Keajaiban Albumin Ikan Gabus untuk Berat Badan & Regenerasi Sel</h2>
      <p>Albumin adalah jenis protein plasma terbanyak dalam darah manusia yang berfungsi menjaga tekanan onkotik (keseimbangan cairan tubuh) serta mengangkut molekul nutrisi, hormon, dan vitamin ke seluruh jaringan tubuh. Ikan gabus dikenal dalam literatur farmakologi sebagai sumber albumin hewani terkaya di dunia.</p>
      <p>Pada bayi yang sedang dalam fase percepatan tumbuh kembang atau sedang mengejar kenaikan berat badan (weight faltering), asupan albumin dari ikan gabus berperan penting dalam:</p>
      <ul>
        <li>Mempercepat sintesis jaringan otot dan pertambahan massa tubuh tanpa lemak (lean body mass).</li>
        <li>Mendukung proses pemulihan dinding saluran cerna setelah episode diare atau infeksi ringan, sehingga penyerapan gizi kembali prima.</li>
        <li>Memperkuat imunitas seluler sehingga si kecil tidak mudah terserang demam atau batuk pilek berulang yang dapat mengikis berat badannya.</li>
      </ul>

      <h2>2. Kalsium Bioavailable Teri Nasi: Aman Tanpa Khawatir Duri</h2>
      <p>Kekhawatiran terbesar Bunda saat menyajikan ikan laut kepada si kecil adalah duri tajam yang berisiko melukai kerongkongan. Teri nasi—atau sering disebut teri medan segar—memiliki keistimewaan morfologi karena ukurannya yang mini dan tulangnya yang sangat lunak.</p>
      <p>Ketika si kecil mengonsumsi ikan teri secara utuh, ia mendapatkan kalsium organik dalam bentuk hidroksiapatit yang memiliki bioavailabilitas tinggi. Kalsium ini bekerja harmonis dengan fosfor untuk membentuk matriks tulang yang padat dan memperkuat erupsi gigi susu pertama tanpa menimbulkan konstipasi.</p>

      <h2>3. Peran Mikronutrien Seng (Zinc) untuk Nafsu Makan</h2>
      <p>Selain albumin dan kalsium, baik ikan gabus maupun teri nasi merupakan sumber mikronutrien Seng (Zinc) yang tinggi. Defisiensi seng sering kali menjadi akar masalah anak kehilangan ketajaman rasa di lidah (hipogeusia), yang memicu anak menolak makanan. Memberikan asupan seng yang cukup membantu menjaga nafsu makan si kecil tetap stabil setiap harinya.</p>

      <h2>4. Perbedaan Kalsium Alami Makanan Utuh vs Suplemen Kimia</h2>
      <p>Banyak orang tua tergoda memberikan suplemen sirup kalsium tambahan. Namun, dokter anak menegaskan bahwa kalsium dari sumber makanan utuh (whole foods) seperti teri nasi diserap secara seimbang bersama zat pembawa alaminya tanpa risiko penumpukan kalsium di ginjal bayi yang masih sangat sensitif.</p>

      <h2>5. Bagaimana Memadukannya dalam Menu MPASI Rumah?</h2>
      <p>Kedua bahan bergizi ini sangat mudah dikreasikan ke dalam beragam olahan:</p>
      <ul>
        <li><strong>Bubur Saring Ikan Gabus:</strong> Rebus daging ikan gabus bersama beras, kaldu ayam, dan wortel parut hingga empuk, lalu saring sesuai tekstur usia bayi 6 bulan ke atas.</li>
        <li><strong>Taburan Kremesan Renyah:</strong> Untuk si kecil usia 8 bulan ke atas yang sedang belajar mengunyah, taburan <strong>Kremesan Ikan Gabus</strong> dan <strong>Kremesan Teri Nasi</strong> dari SobatBunda memberikan rasa gurih alami serta dorongan oromotor yang menyenangkan.</li>
      </ul>

      <h2>6. Tips Menyimpan Ikan Segar di Freezer Rumah</h2>
      <p>Jika Bunda membeli ikan gabus atau teri basah segar dalam jumlah cukup banyak di pasar, segera cuci bersih dengan air mengalir, tiriskan, lalu bagi menjadi porsi sekali masak (sekitar 30-50 gram per kantong silikon). Simpan di bagian terdalam freezer agar suhunya stabil di bawah minus 18 derajat Celsius.</p>
      <blockquote>"Kesehatan tulang dan imunitas si kecil dibentuk dari kebiasaan makan sehat yang Bunda perkenalkan sejak sendok pertama."</blockquote>
    `,
  },

  // ==========================================
  // KATEGORI 2: RESEP MPASI (3 Artikel)
  // ==========================================
  {
    id: 'artikel-resep-01',
    title: 'Resep Bubur Gurih Ikan Kembung Santan: Menu BB Booster Kaya Kalori untuk Bayi 6 Bulan+',
    slug: 'resep-bubur-gurih-ikan-kembung-santan-bb-booster',
    excerpt:
      'Takaran presisi karbohidrat pulen, protein hewani ikan kembung segar, lemak tambahan santan murni, serta taburan abon ayam kampung untuk mendongkrak kenaikan berat badan si kecil secara sehat.',
    coverImage: '/src/assets/images/art_bubur_santan_1792496234751.jpg',
    category: 'Resep MPASI',
    author: 'Chef Dapur SobatBunda',
    publishedDate: '2026-10-02',
    updatedDate: '2026-10-10',
    status: 'Published',
    featured: true,
    seoTitle: 'Resep Bubur Ikan Kembung Santan BB Booster MPASI 6 Bulan — SobatBunda',
    seoDescription:
      'Resep MPASI 6 bulan penambah berat badan: bubur gurih ikan kembung santan kaya kalori, omega-3, dan protein hewani lengkap sesuai panduan gizi IDAI.',
    tags: ['Resep MPASI', 'BB Booster', 'MPASI 6 Bulan', 'Ikan Kembung', 'Resep Bubur Bayi'],
    highlightedTip:
      'Tips Lemak Tambahan: Santan kelapa segar mengandung asam laurat (medium-chain triglycerides/MCT) yang mudah diserap pencernaan bayi dan memberikan kalori padat alami untuk mengejar grafik berat badan.',
    relatedProductSlugs: ['abon-ayam', 'kremesan-ikan-kembung'],
    source: 'fallback',
    contentHtml: `
      <p>Menjelang timbang bulanan di Posyandu atau klinik anak, Bunda sering kali merasa cemas bila kurva berat badan si kecil tampak mendatar. Salah satu kunci keberhasilan menu <em>Weight Booster</em> atau peningkat berat badan pada awal MPASI usia 6 bulan adalah kepadatan kalori dan kecukupan lemak tambahan yang sehat.</p>

      <h2>Bahan-Bahan Utama (Untuk 3 Porsi Makan Seharian):</h2>
      <ul>
        <li><strong>Karbohidrat:</strong> 60 gram beras pulen putih, cuci bersih.</li>
        <li><strong>Protein Hewani:</strong> 60 gram daging ikan kembung segar, buang duri dan kulitnya.</li>
        <li><strong>Lemak Tambahan:</strong> 30 ml santan kelapa murni (bisa santan segar perasan pertama atau santan instan tanpa bahan pengental).</li>
        <li><strong>Sayuran (Serat Ringan):</strong> 20 gram labu siam manis atau wortel serut halus.</li>
        <li><strong>Bumbu Aromatik:</strong> 1 siung bawang putih cincang, 1 butir bawang merah cincang, 1 lembar daun salam, dan 1 ruas kecil jahe (digeprek untuk menghilangkan amis).</li>
        <li><strong>Kaldu/Air:</strong> 400 ml air bersih atau kaldu ayam kampung tanpa garam.</li>
        <li><strong>Taburan Pendamping:</strong> 1 sendok teh <strong>Abon Ayam Kampung SobatBunda</strong> bertekstur halus selembut kapas (aman untuk 6 bulan+).</li>
      </ul>

      <h2>Langkah-Langkah Pembuatan:</h2>
      <ol>
        <li><strong>Tumis Bumbu Aromatik:</strong> Panaskan sedikit minyak kelapa atau butter di panci kecil. Masukkan bawang merah, bawang putih, jahe, dan daun salam. Tumis dengan api kecil hingga harum lembut.</li>
        <li><strong>Masak Ikan Kembung:</strong> Masukkan potongan ikan kembung cincang. Aduk perlahan hingga warna daging ikan berubah menjadi putih pucat.</li>
        <li><strong>Rebus Beras & Kaldu:</strong> Masukkan beras pulen yang telah dicuci bersama air/kaldu. Aduk rata, tutup panci, dan masak dengan api kecil hingga butiran beras mengembang menjadi bubur lembek.</li>
        <li><strong>Tambahkan Santan & Sayur:</strong> Setelah bubur mulai mengental, tuangkan santan kelapa murni dan labu siam parut. Aduk terus secara berkala agar santan tidak pecah dan bagian bawah panci tidak berkerak. Masak selama 7-10 menit hingga seluruh bahan matang sempurna.</li>
        <li><strong>Saring Halus (Tekstur 6 Bulan):</strong> Matikan api, angkat bumbu daun salam dan jahe. Saring bubur menggunakan saringan kawat stainless steel. Kerok bagian bawah saringan untuk mengambil bubur bertekstur lembut kental yang tidak mudah jatuh dari sendok.</li>
        <li><strong>Penyajian:</strong> Sajikan dalam mangkuk bersih, lalu beri sejumput taburan <strong>Abon Ayam Kampung SobatBunda</strong> di atasnya untuk memberikan aroma kaldu gurih yang memikat selera makan si kecil.</li>
      </ol>

      <h2>Perkiraan Nilai Gizi per Porsi Saji:</h2>
      <p>Setiap satu mangkuk saji (sekitar 100-120 ml) menu ini menyumbangkan sekitar 130-150 kkal energi, 6-7 gram protein murni hewani, serta 6-8 gram asam lemak rantai menengah yang sangat ramah bagi pencernaan bayi usia 6 bulan awal.</p>

      <h2>Panduan Penyimpanan untuk Bunda yang Sibuk:</h2>
      <p>Bagi bubur matang menjadi 3 wadah kaca kedap udara bertutup (food container BPA-free) selagi hangat. Satu porsi dapat langsung disajikan saat suhu hangat kuku, sedangkan dua porsi sisanya segera tutup rapat dan simpan di chiller lemari es untuk jadwal makan siang dan sore. Hangatkan kembali dengan cara dikukus selama 5-7 menit sebelum disuapkan.</p>

      <h2>Tanda Si Kecil Menyukai Menu BB Booster Ini</h2>
      <p>Perhatikan bahasa tubuhnya saat suapan pertama mendarat di lidah: mata yang terbuka antusias, lidah yang aktif mengecap rasa gurih santan kelapa, dan tangan yang tidak menepis sendok adalah bukti bahwa gurih alami tanpa MSG sintetis sangat diterima oleh indra pengecap bayi.</p>
    `,
  },
  {
    id: 'artikel-resep-02',
    title: 'Resep Nasi Tim Hati Sapi & Kaldu Sayur Manis: Solusi Cegah Anemia untuk Bayi 8 Bulan+',
    slug: 'resep-nasi-tim-hati-sapi-sayur-manis-8-bulan',
    excerpt:
      'Hati sapi yang kaya akan zat besi heme sering kali ditolak karena aromanya yang khas. Ikuti langkah marinasi rempah alami dan perpaduan taburan kremesan lembut yang membuat suapan si kecil jadi lahap.',
    coverImage: '/src/assets/images/art_nasi_tim_1792496235325.jpg',
    category: 'Resep MPASI',
    author: 'Chef Dapur SobatBunda',
    publishedDate: '2026-10-04',
    updatedDate: '2026-10-11',
    status: 'Published',
    featured: false,
    seoTitle: 'Resep Nasi Tim Hati Sapi Sayur Manis MPASI 8 Bulan — SobatBunda',
    seoDescription:
      'Cara mengolah hati sapi agar tidak amis untuk MPASI bayi usia 8 bulan ke atas. Resep nasi tim lembut kaya zat besi lengkap dengan stimulasi tekstur.',
    tags: ['Resep MPASI', 'Nasi Tim Bayi', 'Hati Sapi', 'Zat Besi', 'MPASI 8 Bulan'],
    highlightedTip:
      'Tips Hilangkan Amis Hati Sapi: Rendam potongan hati sapi segar dalam air perasan jeruk nipis atau susu UHT/ASI selama 15 menit sebelum dimasak, lalu bilas bersih. Teknik ini menetralisir aroma tajam hati tanpa merusak kandungan zat besinya.',
    relatedProductSlugs: ['kremesan-daging-sapi', 'kremesan-hati-ayam'],
    source: 'fallback',
    contentHtml: `
      <p>Memasuki usia 8 bulan, kemampuan oromotor bayi telah berkembang pesat. Refleks menjulurkan lidah mulai berkurang, dan lidah mulai terbiasa menggerakkan makanan ke sisi kanan dan kiri gusi untuk dilumatkan. Ini adalah saat yang tepat menaikkan tekstur dari bubur saring menjadi nasi tim cincang lembut.</p>

      <h2>Bahan-Bahan yang Dibutuhkan:</h2>
      <ul>
        <li><strong>Bahan Nasi Tim:</strong> 4 sendok makan nasi matang pulen, 150 ml kaldu sapi asli.</li>
        <li><strong>Protein Utama:</strong> 50 gram hati sapi segar, potong dadu kecil dan rendam jeruk nipis.</li>
        <li><strong>Protein Pendamping:</strong> 30 gram daging ayam giling.</li>
        <li><strong>Sayuran:</strong> 1 kuntum kembang kol cincang halus dan 2 iris tipis tomat merah kupas kulit (buang bijinya).</li>
        <li><strong>Bumbu Halus:</strong> 1 siung bawang putih, 1 butir bawang merah, sejumput pala bubuk, dan sejumput daun seledri cincang.</li>
        <li><strong>Lemak Sehat:</strong> 1 sendok teh unsalted butter (mentega tawar) untuk menumis.</li>
        <li><strong>Topping Tekstur:</strong> 1 sendok teh <strong>Kremesan Daging Sapi SobatBunda</strong> (mulai usia 8 bulan+).</li>
      </ul>

      <h2>Cara Mengolah:</h2>
      <ol>
        <li>Panaskan mentega di wajan, tumis bawang putih dan bawang merah cincang bersama pala bubuk hingga harum semerbak.</li>
        <li>Masukkan hati sapi cincang dan daging ayam giling. Masak sambil terus diaduk hingga kedua daging berubah warna dan matang merata.</li>
        <li>Masukkan potongan kembang kol cincang dan tomat kupas. Tuangkan kaldu sapi hangat, tutup wajan dan masak hingga sayuran lunak.</li>
        <li>Dalam wadah tahan panas (ramekin kaca), masukkan nasi pulen lalu siram dengan tumisan hati sapi berkuah kaldu.</li>
        <li>Kukus selama 20 menit hingga nasi tim menyerap seluruh sari kaldu dan teksturnya menjadi sangat empuk namun tetap bertekstur cincang halus.</li>
        <li>Angkat, dinginkan hingga suhu hangat makan, lalu taburkan <strong>Kremesan Daging Sapi SobatBunda</strong> sesaat sebelum disuapkan ke mulut si kecil agar sensasi renyah lembutnya melatih gigitan kecilnya.</li>
      </ol>

      <h2>Berapa Sering Hati Sapi Boleh Diberikan?</h2>
      <p>Hati sapi sangat padat akan vitamin A (retinol) dan zat besi. Karena vitamin A larut dalam lemak dan disimpan di organ hati, Ikatan Dokter Anak Indonesia menyarankan pemberian hati hewan sebanyak 1 hingga 2 kali dalam seminggu sebagai menu variasi bergizi tinggi, diselingi daging merah tanpa lemak, unggas, dan ikan pada hari-hari lainnya.</p>

      <h2>Kunci Memilih Hati Sapi Segar yang Berkualitas</h2>
      <p>Pastikan Bunda membeli hati sapi yang memiliki warna merah marun cerah merata, bertekstur kenyal padat saat ditekan, dan tidak memiliki bercak kehijauan atau bau asam menyengat. Hati yang segar memiliki rasa manis kaldu alami ketika dimasak dengan rempah bawang dan pala.</p>

      <h2>Mengapa Resep Ini Efektif Mencegah Anemia?</h2>
      <p>Hati sapi mengandung konsentrasi zat besi heme tertinggi di antara seluruh bahan makanan, yakni sekitar 6-8 mg zat besi per 100 gram. Dikombinasikan dengan vitamin C dari tomat kukus, penyerapan mineral besi di usus halus si kecil terjadi secara maksimal, menjaga kadar hemoglobin darah tetap optimal.</p>
    `,
  },
  {
    id: 'artikel-resep-03',
    title: 'Resep Bola-Bola Nasi Abon Ayam Lembut: Finger Food Praktis untuk Latih Motorik Halus',
    slug: 'resep-bola-nasi-abon-ayam-latihan-makan-mandiri',
    excerpt:
      'Ingin melatih kemampuan makan mandiri (self-feeding) si kecil tanpa takut tersedak? Bola nasi berbalut abon ayam halus ini mudah digenggam tangan mungilnya dan lumer seketika di mulut.',
    coverImage: '/src/assets/images/art_bola_nasi_1792496236097.jpg',
    category: 'Resep MPASI',
    author: 'Chef Dapur SobatBunda',
    publishedDate: '2026-10-06',
    updatedDate: '2026-10-12',
    status: 'Published',
    featured: false,
    seoTitle: 'Resep Bola Nasi Abon Ayam Finger Food MPASI Bayi — SobatBunda',
    seoDescription:
      'Kreasi finger food MPASI sehat: bola-bola nasi hangat berbalut abon ayam kampung lembut. Mudah digenggam untuk melatih koordinasi motorik halus bayi.',
    tags: ['Resep MPASI', 'Finger Food', 'Abon Ayam', 'Motorik Halus', 'Self Feeding'],
    highlightedTip:
      'Panduan Ukuran Finger Food: Buat bola nasi seukuran bola golf kecil atau lonjong seukuran jari Bunda. Hindari ukuran terlalu bulat keras agar bayi mudah memegangnya menggunakan genggaman telapak tangan (palmar grasp).',
    relatedProductSlugs: ['abon-ayam', 'abon-ikan-lele'],
    source: 'fallback',
    contentHtml: `
      <p>Sekitar usia 8 hingga 10 bulan, bayi mulai menunjukkan ketertarikan untuk meraih sendok atau mengambil potongan makanan sendiri di piringnya. Ini adalah tonggak penting dalam perkembangan motorik halus dan koordinasi mata-tangan (eye-hand coordination). Menyediakan <em>finger food</em> yang empuk dan aman adalah cara terbaik menyalurkan rasa ingin tahunya.</p>

      <h2>Bahan yang Diperlukan:</h2>
      <ul>
        <li>1 mangkuk kecil nasi pulen hangat (pastikan agak lembek agar mudah dibentuk).</li>
        <li>1 butir kuning telur rebus, dihaluskan dengan garpu (sumber kolin untuk otak).</li>
        <li>1 sendok teh minyak wijen murni atau extra virgin olive oil.</li>
        <li>1 sendok makan wortel parut yang telah dikukus matang empuk.</li>
        <li>2 sendok makan <strong>Abon Ayam Kampung SobatBunda</strong> bertekstur kapas halus.</li>
      </ul>

      <h2>Cara Membuat yang Praktis:</h2>
      <ol>
        <li>Dalam mangkuk bersih, campurkan nasi pulen hangat, kuning telur rebus halus, wortel kukus, dan beberapa tetes minyak wijen. Aduk rata hingga nasi berwarna kuning cerah yang menarik mata bayi.</li>
        <li>Basahi kedua telapak tangan Bunda dengan sedikit air matang agar nasi tidak lengket di tangan.</li>
        <li>Ambil 1 sendok makan adonan nasi, kepal-kepal lembut menjadi bentuk bola lonjong kecil yang pas digenggam tangan mungil si kecil.</li>
        <li>Gulingkan bola nasi di atas piring yang telah ditaburi <strong>Abon Ayam Kampung SobatBunda</strong> hingga seluruh permukaan bola nasi terlapisi serat abon yang halus dan harum.</li>
        <li>Sajikan di atas piring silikon hisap (suction plate) di hadapan kursi makan si kecil. Biarkan si kecil memegang, merasakan teksturnya, dan menyuapkannya sendiri ke mulutnya.</li>
      </ol>

      <h2>Tahapan Refleks Menelan dan Keamanan Finger Food:</h2>
      <p>Sebelum menyajikan finger food, pastikan bayi sudah memenuhi kriteria kesiapan perkembangan berikut:</p>
      <ul>
        <li>Dapat duduk tegak secara mandiri di kursi makan tanpa disangga bantal.</li>
        <li>Mampu menahan posisi kepala tetap seimbang dan tegak saat mengunyah.</li>
        <li>Memiliki refleks menelan yang baik dan tidak memuntahkan makanan lunak yang masuk ke mulutnya.</li>
      </ul>

      <h2>Tips Menghadapi Makanan yang Berceceran di Lantai</h2>
      <p>Eksplorasi sensorik adalah bagian tak terpisahkan dari fase ini. Pasang alas plastik bersih (splat mat) di bawah kursi makan anak. Jangan langsung melarang anak meremas atau menjatuhkan makanan, karena lewat sentuhan inilah anak belajar tentang konsep gravitasi, tekstur basah, kering, dan kenyal.</p>

      <h2>Manfaat Mengajarkan Makan Mandiri Sejak Dini:</h2>
      <p>Proses memegang makanan sendiri tidak hanya melatih otot-otot jari tangan (pincer grasp), tetapi juga membangun rasa percaya diri si kecil terhadap waktu makan. Ketika ia memiliki kendali atas suapannya sendiri, risiko GTM akibat rasa tertekan disuapi secara paksa dapat berkurang drastis.</p>
    `,
  },

  // ==========================================
  // KATEGORI 3: TIPS MAMA (3 Artikel)
  // ==========================================
  {
    id: 'artikel-tips-01',
    title: 'Mengatasi Gerakan Tutup Mulut (GTM) pada Bayi Tanpa Marah dan Drama Meja Makan',
    slug: 'cara-mengatasi-anak-gtm-tanpa-stres-dan-marah',
    excerpt:
      'Saat sendok ditepis dan mulut si kecil terkunci rapat, Bunda tidak sendirian. Pahami sinyal biologis di balik GTM dan strategi feeding rules IDAI yang terbukti menenangkan suasana hati di meja makan.',
    coverImage: '/src/assets/images/artikel-pilih-pilih-makanan.jpg',
    category: 'Tips Bunda',
    author: 'Tim Ahli SobatBunda',
    publishedDate: '2026-10-02',
    updatedDate: '2026-10-10',
    status: 'Published',
    featured: true,
    seoTitle: 'Cara Mengatasi GTM Bayi Tanpa Drama dan Stres — SobatBunda',
    seoDescription:
      'Solusi ilmiah mengatasi anak GTM (Gerakan Tutup Mulut) saat MPASI. Terapkan feeding rules, pahami penyebab fisiologis, dan trik variasi rasa alami.',
    tags: ['Tips Bunda', 'Mengatasi GTM', 'Feeding Rules', 'Picky Eater', 'MPASI Bahagia'],
    highlightedTip:
      'Aturan 30 Menit: Batasi durasi setiap sesi makan maksimal 30 menit. Jika si kecil menolak setelah 15-20 menit dibujuk dengan tenang, akhiri sesi tanpa marah atau menghakimi. Ini melatih lambung mengenali siklus lapar dan kenyang alami.',
    relatedProductSlugs: ['kremesan-hati-ayam', 'kremesan-daging-sapi', 'abon-ayam'],
    source: 'fallback',
    contentHtml: `
      <p>Gerakan Tutup Mulut (GTM) adalah ujian paling mendebarkan dalam dinamika pengasuhan anak. Hampir tidak ada ibu di dunia yang luput dari masa-masa di mana semangkuk makanan yang dimasak dengan cinta berakhir dengan gelengan kepala, mulut terkatup rapat, atau sendok yang ditepis hingga tumpah ke lantai.</p>

      <h2>1. Jangan Langsung Panik: Kenali Penyebab di Balik GTM</h2>
      <p>GTM bukan tanda bahwa Bunda gagal menjadi ibu atau masakan Bunda tidak enak. Sering kali GTM dipicu oleh faktor fisiologis yang belum bisa diungkapkan dengan kata-kata oleh si kecil:</p>
      <ul>
        <li><strong>Sedang Tumbuh Gigi (Teething):</strong> Gusi yang bengkak dan meradang membuat tekanan sendok atau tekstur hangat terasa ngilu dan nyeri di mulutnya.</li>
        <li><strong>Bosan Tekstur atau Rasa yang Hambar:</strong> Bayi juga memiliki preferensi rasa. Bila bubur yang disajikan terasa hambar tanpa lemak atau teksturnya tidak pernah naik, bayi bisa merasa bosan.</li>
        <li><strong>Kenyang Cairan (Terlalu Banyak Susu/Air):</strong> Memberikan susu terlalu dekat dengan jam makan (kurang dari 2 jam sebelum jam makan) membuat kapasitas lambung bayi sudah terisi penuh.</li>
        <li><strong>Fase <em>Neofobia Makanan</em>:</strong> Ketakutan alami anak terhadap bentuk atau warna makanan baru yang belum familiar.</li>
      </ul>

      <h2>2. Terapkan 3 Prinsip Utama <em>Feeding Rules</em> IDAI</h2>
      <p>Ikatan Dokter Anak Indonesia merumuskan aturan makan terstruktur yang sangat efektif mengubah meja makan menjadi ruang yang tenang:</p>
      <ol>
        <li><strong>Jadwal yang Teratur:</strong> Buat jadwal 3 kali makan utama dan 2 kali camilan sehat pada jam yang sama setiap hari. Di luar jadwal tersebut, hanya berikan air putih agar rasa lapar biologis terbentuk.</li>
        <li><strong>Lingkungan yang Kondusif:</strong> Jangan menyalakan televisi, ponsel, atau mengajak anak makan sambil digendong jalan-jalan di luar rumah. Makan harus dilakukan di kursi makan (high chair) tanpa distraksi gadget agar anak fokus pada sensasi kenyangnya.</li>
        <li><strong>Prosedur yang Menghargai:</strong> Sajikan porsi kecil terlebih dahulu. Bila anak menunjukkan tanda menolak (memalingkan muka, menangis), tawarkan kembali sekali secara netral. Jika tetap menolak, sudahi sesi makan dengan senyuman hangat tanpa intimidasi.</li>
      </ol>

      <h2>3. Teknik Food Chaining untuk Mengatasi Neofobia</h2>
      <p>Metode <em>food chaining</em> adalah teknik memperkenalkan makanan baru dengan menghubungkannya pada makanan yang sudah disukai anak. Misalnya, jika anak sangat menyukai nasi tim dengan tekstur lembut, jangan langsung menyajikan potongan daging besar. Mulailah dengan menaburkan sejumput lauk kering yang gurih dan renyah lembut di atas nasi kesukaannya.</p>

      <h2>4. Sentuhan Rasa Alami Penggugah Selera</h2>
      <p>Salah satu trik sederhana yang sering kali berhasil memecah kebuntuan GTM adalah menambahkan aroma umami alami yang menggoda. Memberikan sedikit taburan <strong>Kremesan Hati Ayam</strong> atau <strong>Abon SobatBunda</strong> di atas suapannya memberikan aroma kaldu daging murni tanpa garam berlebih yang sering kali langsung memancing rasa ingin tahu si kecil untuk membuka mulutnya kembali.</p>

      <h2>5. Menjaga Kestabilan Emosi Bunda di Meja Makan</h2>
      <p>Bayi memiliki intuisi emosional yang sangat peka. Ketika Bunda merasa tegang, cemas, atau marah, bayi akan menangkap sinyal bahaya tersebut dan refleks pertahanan dirinya adalah menolak makan. Ambil napas panjang, ingatlah bahwa fase ini akan berlalu, dan rayakan setiap suapan kecil yang berhasil masuk dengan pelukan hangat.</p>
      <blockquote>"Kunci meja makan yang damai bukan piring yang selalu licin tak bersisa, melainkan senyuman Bunda yang membuat si kecil merasa aman dan dicintai."</blockquote>
    `,
  },
  {
    id: 'artikel-tips-02',
    title: 'Panduan Food Prep MPASI Mingguan: Cara Tepat Simpan Kaldu dan Lauk Bayi Tetap Higienis',
    slug: 'panduan-food-prep-mpasi-mingguan-higienis',
    excerpt:
      'Memasak menu MPASI segar setiap 3 kali sehari bisa sangat melelahkan bagi Bunda. Pelajari manajemen food prep aman, pengaturan suhu chiller vs freezer, hingga tips mencegah kontaminasi bakteri di dapur.',
    coverImage: '/src/assets/images/artikel-cara-simpan-stok.jpg',
    category: 'Tips Bunda',
    author: 'Tim Higienitas SobatBunda',
    publishedDate: '2026-10-04',
    updatedDate: '2026-10-11',
    status: 'Published',
    featured: false,
    seoTitle: 'Panduan Food Prep MPASI Mingguan Aman & Higienis — SobatBunda',
    seoDescription:
      'Cara menyiapkan food preparation MPASI untuk seminggu. Suhu simpan kaldu di freezer, wadah kaca bebas BPA, dan teknik thawing tanpa merusak nutrisi.',
    tags: ['Tips Bunda', 'Food Prep MPASI', 'Penyimpanan Makanan', 'Kaldu Bayi', 'Dapur Higienis'],
    highlightedTip:
      'Bahaya Suhu Kamar (Danger Zone): Bakteri patogen berkembang biak sangat cepat pada suhu 5°C hingga 60°C. Jangan pernah membiarkan makanan bayi berada di suhu ruang lebih dari 2 jam setelah matang.',
    relatedProductSlugs: ['abon-ayam', 'abon-ikan-lele', 'kremesan-daging-sapi'],
    source: 'fallback',
    contentHtml: `
      <p>Menjadi ibu di era modern menuntut pembagian waktu yang cermat antara mengurus rumah, bekerja, dan mendampingi tumbuh kembang buah hati. Menyiapkan MPASI dari nol sebanyak tiga kali sehari sering kali menjadi sumber kelelahan fisik dan emosional (mom burnout). Metode <em>food preparation</em> (food prep) yang terencana adalah penyelamat waktu yang aman bila dilakukan dengan prosedur higienis yang tepat.</p>

      <h2>1. Aturan Suhu dan Wadah Simpan: Chiller vs Freezer</h2>
      <p>Penyimpanan makanan bayi harus mematuhi standar mikrobiologi pangan untuk memastikan tidak terjadi proliferasi bakteri seperti <em>Salmonella</em> atau <em>Clostridium perfringens</em>:</p>
      <ul>
        <li><strong>Suhu Chiller (0°C hingga 4°C):</strong> Cocok untuk makanan yang akan dikonsumsi dalam kurun waktu 24 hingga 48 jam ke depan.</li>
        <li><strong>Suhu Freezer (-18°C ke bawah):</strong> Makanan MPASI yang dibekukan dapat bertahan aman hingga 1 sampai 2 bulan tanpa kehilangan nilai gizi protein dan zat besi secara signifikan.</li>
        <li><strong>Wadah yang Tepat:</strong> Gunakan wadah kaca tahan suhu (borosilicate glass) atau wadah silikon platinum food-grade bertutup rapat dan bebas BPA. Hindari menggunakan plastik tipis sekali pakai.</li>
      </ul>

      <h2>2. Cara Membuat Stok Kaldu Daging Beku (Portioning)</h2>
      <p>Membuat kaldu sapi atau kaldu ayam kampung sekaligus dalam jumlah banyak adalah langkah paling efisien:</p>
      <ol>
        <li>Rebus tulang sumsum sapi atau cakar ayam kampung bersama bawang bombay, seledri, dan wortel selama 2-3 jam dengan api sangat kecil.</li>
        <li>Saring air kaldu bersih, lalu biarkan uap panasnya hilang hingga mencapai suhu ruang.</li>
        <li>Tuang kaldu ke dalam cetakan es batu silikon bertutup (ice cube tray). Bekukan di freezer.</li>
        <li>Setelah membeku menjadi kubus-kubus kecil, keluarkan dari cetakan dan simpan dalam kantong ziplock khusus freezer bertuliskan tanggal pembuatan. Setiap kali memasak bubur, Bunda cukup mengambil 1-2 kubus kaldu beku.</li>
      </ol>

      <h2>3. Mencegah Kontaminasi Silang di Kulkas</h2>
      <p>Gunakan pisau dan talenan terpisah antara daging mentah dan sayuran matang. Letakkan wadah makanan bayi di rak kulkas bagian atas, terpisah jauh dari rak paling bawah yang digunakan untuk menyimpan daging mentah hewani yang belum diolah.</p>

      <h2>4. Teknik Pencairan (Thawing) yang Benar</h2>
      <p>Jangan pernah mencairkan makanan beku dengan membiarkannya di atas meja dapur terbuka pada suhu kamar. Cara terbaik adalah:</p>
      <ul>
        <li>Pindahkan wadah makanan dari freezer ke rak chiller pada malam hari sebelum digunakan esok pagi (slow thawing).</li>
        <li>Atau gunakan kukusan/penghangat botol (bottle warmer) untuk memanaskannya langsung hingga mendidih sebelum disajikan.</li>
      </ul>

      <h2>5. Lauk Taburan Kering Siap Saji sebagai Penyelamat Waktu</h2>
      <p>Ada kalanya stok beku habis atau listrik rumah padam. Menyimpan lauk kering berkualitas tinggi seperti <strong>Abon Bayi SobatBunda</strong> dan <strong>Kremesan SobatBunda</strong> di lemari dapur adalah langkah cerdas. Lauk ini telah melalui proses pengeringan higienis sehingga tahan lama secara alami tanpa perlu pengawet kimiawi, siap ditaburkan seketika di atas nasi hangat.</p>

      <h2>6. Tanda-Tanda Makanan Beku yang Sudah Tidak Layak Konsumsi</h2>
      <p>Selalu lakukan pemeriksaan sensori sebelum menyajikan makanan ke si kecil: periksa apakah ada aroma tengik, perubahan warna menjadi keabu-abuan, atau tekstur yang berlendir. Jika ada keraguan sedikit pun, jangan ragu untuk membuangnya demi keselamatan pencernaan si kecil.</p>
    `,
  },
  {
    id: 'artikel-tips-03',
    title: 'Kapan dan Bagaimana Mengenalkan Tekstur Renyah Lembut pada Bayi 8 Bulan ke Atas?',
    slug: 'kapan-dan-cara-mengenalkan-tekstur-renyah-bayi',
    excerpt:
      'Mengenalkan variasi tekstur adalah stimulasi oromotor yang krusial sebelum usia 1 tahun. Kenali perbedaan reflek muntah (gagging) vs tersedak (choking) dan pilihan lauk renyah yang aman.',
    coverImage: '/src/assets/images/art_tekstur_bayi_1792496236196.jpg',
    category: 'Tips Bunda',
    author: 'Tim Ahli SobatBunda',
    publishedDate: '2026-10-06',
    updatedDate: '2026-10-13',
    status: 'Published',
    featured: false,
    seoTitle: 'Mengenalkan Tekstur Renyah pada Bayi 8 Bulan+ — SobatBunda',
    seoDescription:
      'Panduan aman menaikkan tekstur MPASI: stimulasi oromotor dengan tekstur renyah lumer, beda gagging vs choking, dan tips transisi tekstur bayi.',
    tags: ['Tips Bunda', 'Naik Tekstur', 'Stimulasi Oromotor', 'MPASI 8 Bulan', 'Kremesan Bayi'],
    highlightedTip:
      'Pahami Beda Gagging & Choking: Gagging bersuara (batuk kecil, lidah menjulur) dan merupakan reflek proteksi alami bayi agar tidak tersedak. Sedangkan Choking adalah keadaan darurat hening di mana saluran napas tersumbat total dan bayi tidak bisa bersuara.',
    relatedProductSlugs: ['kremesan-ikan-kembung', 'kremesan-daging-sapi', 'kremesan-hati-ayam'],
    source: 'fallback',
    contentHtml: `
      <p>Salah satu kesalahan yang sering dilakukan orang tua karena rasa takut yang berlebihan adalah membiarkan anak mengonsumsi makanan bertekstur bubur saring terlalu lama hingga usia 10 atau 12 bulan. Keterlambatan menaikkan tekstur dapat menyebabkan anak menjadi pemilih makanan (picky eater) kronis dan mengalami keterlambatan bicara (speech delay) karena otot-otot mulutnya tidak terlatih dengan baik.</p>

      <h2>1. Mengapa Usia 8 Bulan Merupakan Jendela Emas Oromotor?</h2>
      <p>Pada usia 8 bulan, reflek ekstrusi lidah (yang mendorong makanan padat keluar) sudah menghilang. Bayi mulai mengembangkan gerakan rahang rotari (mengunyah memutar) bukan hanya gerakan vertikal (naik-turun). Pada fase inilah si kecil butuh stimulasi tekstur yang lebih menantang untuk memperkuat otot lidah, rahang, dan pipi.</p>

      <h2>2. Hubungan Perkembangan Mengunyah dan Kemampuan Bicara</h2>
      <p>Otot-otot yang digunakan bayi untuk melumatkan dan memutar makanan di dalam rongga mulut adalah kelompok otot yang sama persis dengan otot artikulasi bicara (bicara jelas). Anak yang terbiasa distimulasi tekstur sejak usia 8 bulan cenderung memiliki artikulasi vokal dan konsonan yang lebih matang saat memasuki usia 1-2 tahun.</p>

      <h2>3. Apa Itu Tekstur 'Melt-in-the-Mouth' (Renyah Lumer)?</h2>
      <p>Bayi belum memiliki gigi geraham lengkap untuk menghancurkan kerupuk keras atau makanan gorengan bertekstur tajam orang dewasa. Oleh karena itu, tekstur renyah yang aman untuk bayi usia 8 bulan ke atas adalah tekstur <em>melt-in-the-mouth</em>—yakni makanan yang terasa renyah saat pertama kali digigit gusi, namun segera larut dan lumer begitu terkena kelembapan air liur.</p>
      <p>Inilah alasan mengapa SobatBunda memformulasikan <strong>Kremesan Bayi</strong> khusus untuk usia mulai 8 bulan ke atas. Kremesan kami menggunakan saripati kaldu murni dan tepung alami yang dibuat dengan rongga mikro berpori, sehingga langsung meleleh lembut di lidah si kecil tanpa meninggalkan butiran tajam yang bisa melukai tenggorokannya.</p>

      <h2>4. Perbedaan Nyata Antara Gagging dan Choking</h2>
      <p>Banyak orang tua langsung panik saat melihat bayinya mengeluarkan suara 'hoek' kecil saat belajar tekstur baru. Padahal:</p>
      <ul>
        <li><strong>Gagging:</strong> Suara batuk atau hoek dengan wajah yang agak memerah dan lidah menjulur ke depan. Ini adalah respon normal fisiologis di mana saraf sensorik lidah mendorong makanan yang belum cukup lumat kembali ke bagian depan mulut untuk dikunyah ulang. Biarkan bayi menyelesaikan batuknya secara mandiri.</li>
        <li><strong>Choking:</strong> Kondisi berbahaya di mana benda asing atau makanan keras menyumbat trakea secara total. Bayi tidak bisa bersuara, tidak bisa batuk, dan bibirnya mulai membiru. Ini membutuhkan tindakan pertolongan pertama (back blows / chest thrusts).</li>
      </ul>

      <h2>5. Cara Menyajikan Lauk Renyah Lembut untuk Si Kecil</h2>
      <ul>
        <li>Taburkan sedikit kremesan di atas nasi tim basah atau bubur kasar hangat tepat saat hendak disuapkan. Sensasi 'kriuk' halus di suapan pertama akan membangkitkan sensorik mulutnya.</li>
        <li>Biarkan si kecil mengambil sedikit taburan kremesan dengan jemarinya untuk melatih sensorik peraba tangannya terhadap tekstur kering.</li>
      </ul>
      <blockquote>"Menaikkan tekstur adalah proses belajar bertahap. Berikan kepercayaan pada kemampuan tubuh si kecil sambil tetap mendampinginya dengan penuh perhatian."</blockquote>
    `,
  },

  // ==========================================
  // KATEGORI 4: PARENTING (2 Artikel)
  // ==========================================
  {
    id: 'artikel-parenting-01',
    title: 'Responsive Feeding: Seni Membaca Bahasa Tubuh Lapar dan Kenyang Si Kecil',
    slug: 'responsive-feeding-membaca-sinyal-lapar-kenyang-bayi',
    excerpt:
      'Jangan paksa sendok terakhir bila si kecil sudah kenyang. Pelajari prinsip responsive feeding yang disarankan dokter anak untuk membentuk hubungan sehat dengan makanan sejak dini.',
    coverImage: '/src/assets/images/art_responsive_feed_1792496237414.jpg',
    category: 'Parenting',
    author: 'Konselor Parenting SobatBunda',
    publishedDate: '2026-10-03',
    updatedDate: '2026-10-10',
    status: 'Published',
    featured: false,
    seoTitle: 'Responsive Feeding: Membaca Sinyal Lapar Kenyang Bayi — SobatBunda',
    seoDescription:
      'Panduan responsive feeding: cara peka merespons bahasa tubuh bayi saat makan, menghindari trauma makan, dan membangun pola makan mandiri yang sehat.',
    tags: ['Parenting', 'Responsive Feeding', 'Pola Asuh Makan', 'MPASI Menyenangkan', 'Tumbuh Kembang'],
    highlightedTip:
      'Prinsip Pembagian Tanggung Jawab (Division of Responsibility): Bunda bertanggung jawab atas APA yang disajikan, KAPAN disajikan, dan DI MANA disajikan. Si kecil berhak menentukan BANYAKNYA makanan yang ingin ia telan.',
    relatedProductSlugs: ['abon-ayam', 'kremesan-ikan-kembung'],
    source: 'fallback',
    contentHtml: `
      <p>Berapa sendok yang harus dihabiskan si kecil hari ini? Pertanyaan ini sering kali menjadi beban pikiran yang memicu ketegangan di meja makan. Ketika target angka atau gramasi di mangkuk menjadi obsesi utama, waktu makan yang semestinya menjadi momen kelekatan (bonding) hangat justru berubah menjadi medan pertempuran kehendak antara ibu dan anak.</p>

      <h2>1. Apa Itu Responsive Feeding?</h2>
      <p><em>Responsive Feeding</em> adalah pendekatan pengasuhan makan yang didasarkan pada kepekaan timbal balik (reciprocity). Konsep yang didorong secara kuat oleh WHO dan UNICEF ini menegaskan bahwa orang tua harus memperhatikan dan merespons sinyal verbal maupun non-verbal yang dikirimkan bayi secara konsisten, hangat, dan penuh kasih sayang.</p>

      <h2>2. Membaca Tanda-Tanda Si Kecil Siap Makan (Hunger Cues)</h2>
      <p>Bayi yang lapar umumnya menunjukkan sinyal-sinyal berikut:</p>
      <ul>
        <li>Membuka mulut dengan antusias ketika melihat mangkuk atau sendok mendekat.</li>
        <li>Mencondongkan badan ke arah meja makan atau mencoba meraih makanan dengan tangannya.</li>
        <li>Mengikuti gerakan sendok dengan pandangan mata berbinar dan mengeluarkan suara ceria.</li>
      </ul>

      <h2>3. Membaca Tanda-Tanda Si Kecil Sudah Cukup (Fullness Cues)</h2>
      <p>Kapasitas lambung bayi seukuran kepalan tangannya sendiri. Menghormati sinyal kenyang adalah kunci mencegah trauma makan:</p>
      <ul>
        <li>Memalingkan wajah ke kanan atau ke kiri ketika sendok diarahkan ke bibirnya.</li>
        <li>Menutup rapat bibirnya atau mendorong sendok perlahan dengan tangannya.</li>
        <li>Menahan makanan di dalam mulut tanpa mengunyah (melepeh) atau mulai gelisah ingin turun dari kursi makan.</li>
      </ul>

      <h2>4. Contoh Skenario Praktis Menghadapi Penolakan Makanan</h2>
      <p>Saat si kecil menolak suapan ke-5, respon terbaik bukanlah memaksa membuka mulutnya dengan paksa. Tarik napas sejenak, tatap matanya, dan katakan dengan nada lembut: <em>"Adek sudah kenyang ya? Nggak apa-apa, nanti jam 4 kita makan buah lagi ya."</em> Sikap tenang ini menghindarkan anak dari asosiasi bahwa makan adalah situasi yang menegangkan.</p>

      <h2>5. Menyelaraskan Pola Asuh dengan Pengasuh Lain</h2>
      <p>Sering kali tantangan terbesar adalah menyamakan persepsi dengan nenek atau pengasuh yang masih memegang prinsip bahwa anak gemuk adalah satu-satunya tanda keberhasilan. Ajak seluruh keluarga berdiskusi dengan santai mengenai pentingnya rasa kenyang alami agar anak tidak terbiasa makan berlebih (overfeeding) yang memicu kegemukan tidak sehat.</p>

      <h2>6. Dampak Positif Jangka Panjang Responsive Feeding</h2>
      <p>Anak-anak yang dibiasakan dengan pola asuh makan responsif memiliki regulasi nafsu makan internal (internal satiety cues) yang sangat baik hingga dewasa. Mereka tahu kapan tubuhnya butuh energi dan kapan harus berhenti, sehingga terhindar dari risiko obesitas maupun gangguan makan di masa remaja kelak.</p>
      <blockquote>"Menghargai kata 'cukup' dari si kecil adalah bentuk penghormatan terdalam Bunda terhadap kedaulatan tubuh buah hati tercinta."</blockquote>
    `,
  },
  {
    id: 'artikel-parenting-02',
    title: 'Membangun Suasana Meja Makan Hangat Tanpa Layar Gadget: Kunci Si Kecil Menikmati Makanan',
    slug: 'suasana-meja-makan-hangat-tanpa-gadget-dan-layar',
    excerpt:
      'Menyuapi anak sambil menonton video animasi sering jadi jalan pintas, namun bisa mematikan sensasi rasa lapar alami. Simak cara menciptakan makan bersama yang seru dan sadar rasa (mindful eating).',
    coverImage: '/src/assets/images/art_meja_makan_1792496237637.jpg',
    category: 'Parenting',
    author: 'Konselor Parenting SobatBunda',
    publishedDate: '2026-10-05',
    updatedDate: '2026-10-12',
    status: 'Published',
    featured: false,
    seoTitle: 'Makan MPASI Tanpa Gadget: Membangun Suasana Meja Hangat — SobatBunda',
    seoDescription:
      'Dampak buruk screen time saat makan pada bayi dan strategi praktis transisi menuju meja makan bebas layar yang menyenangkan bersama keluarga.',
    tags: ['Parenting', 'Screen-Free MPASI', 'Makan Tanpa Gadget', 'Mindful Eating', 'Kehangatan Keluarga'],
    highlightedTip:
      'Komitmen Bersama: Jadikan meja makan zona bebas layar untuk semua orang, termasuk orang tua. Anak adalah peniru ulung—ketika melihat Bunda menikmati makanan dengan tenang, ia akan belajar melakukan hal yang sama.',
    relatedProductSlugs: ['kremesan-daging-sapi', 'kremesan-teri-nasi'],
    source: 'fallback',
    contentHtml: `
      <p>Di era digital, pemandangan anak yang disuapi sambil menatap layar gawai dengan tatapan terpaku sudah menjadi hal yang sangat lazim. Banyak orang tua merasa gawai adalah satu-satunya senjata ampuh agar anak mau duduk diam dan membuka mulutnya tanpa perlawanan. Namun, para ahli neurologi pediatrik dan psikolog perkembangan anak memperingatkan adanya bahaya tersembunyi di balik kebiasaan ini.</p>

      <h2>1. Apa yang Terjadi pada Otak Bayi Saat Makan Sambil Menatap Layar?</h2>
      <p>Ketika mata dan otak si kecil dibanjiri rangsangan visual gawai yang bergerak cepat, sistem sarafnya berada dalam kondisi semi-hipnosis. Akibatnya:</p>
      <ul>
        <li><strong>Hilangnya Kesadaran Rasa (Mindless Eating):</strong> Bayi menelan makanan secara mekanik tanpa sadar merasakan tekstur, aroma kaldu, atau suhu makanan di lidahnya.</li>
        <li><strong>Matinya Regulasi Kenyang:</strong> Hubungan antara lambung dan hipotalamus otak terganggu, sehingga anak tidak belajar kapan dirinya merasa kenyang.</li>
        <li><strong>Ketergantungan Distraksi:</strong> Ketika gawai dimatikan, anak seketika menolak makan karena tidak pernah terbangun minat alami terhadap makanan itu sendiri.</li>
      </ul>

      <h2>2. Langkah Bertahap Transisi Menuju Bebas Gawai di Meja Makan</h2>
      <p>Jika kebiasaan ini sudah terlanjur terbentuk, jangan lakukan perubahan drastis dalam semalam. Lakukan langkah pelepasan bertahap (tapering off):</p>
      <ol>
        <li>Turunkan durasi menonton sedikit demi sedikit, dan jauhkan jarak gawai dari pandangan mata si kecil.</li>
        <li>Ganti tontonan video dengan obrolan interaktif yang hangat, seperti menceritakan warna wortel atau bunyi kriuk kremesan di piringnya.</li>
        <li>Gunakan mangkuk atau sendok makan dengan warna-warna pastel ceria yang menarik perhatiannya secara nyata.</li>
        <li>Ajak si kecil makan bersama anggota keluarga lain di meja makan utama, sehingga ia dapat melihat ekspresi nikmat orang tua saat menyantap hidangan.</li>
      </ol>

      <h2>3. Permainan Sensorik Sederhana di Meja Makan</h2>
      <p>Untuk menjaga atensi anak tanpa layar, ajak anak berinteraksi secara sensori: tanyakan apakah makanannya hangat, biarkan ia menyentuh tekstur renyah kremesan dengan jemarinya, atau berikan sendok kedua agar tangannya aktif memegang alat makan sendiri sementara Bunda menyuapinya.</p>

      <h2>4. Menghadapi Tantrum di Awal Pelepasan Gawai</h2>
      <p>Adalah hal wajar jika anak menangis atau menolak makan saat gawai disingkirkan pada 3-4 hari pertama. Tetaplah tenang, peluk si kecil, dan validasi perasaannya: <em>"Bunda tahu kamu ingin nonton, tapi sekarang perut kita mau makan makanan enak dulu ya."</em> Konsistensi selama satu minggu biasanya sudah cukup untuk mengembalikan ritme makan alami anak.</p>

      <h2>5. Menghargai Meja Makan sebagai Ruang Cinta</h2>
      <p>Meja makan bukan sekadar tempat memasukkan kalori ke dalam tubuh, melainkan ruang pertama di mana anak belajar tentang komunikasi keluarga, kehangatan tatap mata, dan rasa syukur. Sepuluh atau dua puluh tahun lagi, yang paling diingat oleh si kecil bukan berapa gram nasi yang ia habiskan, melainkan rasa hangat dan tatapan penuh cinta Bunda di samping kursinya.</p>
    `,
  },

  // ==========================================
  // KATEGORI 5: PRODUK TEMAN MAMA (2 Artikel)
  // ==========================================
  {
    id: 'artikel-produk-01',
    title: 'Perbedaan Nyata Tekstur Abon Bayi (Mulai 6 Bulan) dan Kremesan Bayi (Mulai 8 Bulan)',
    slug: 'perbedaan-tekstur-abon-bayi-6-bulan-kremesan-bayi-8-bulan',
    excerpt:
      'Mengapa SobatBunda membedakan tekstur Abon dan Kremesan secara sadar? Inilah panduan lengkap tahap tumbuh kembang oromotor si kecil dan tips penyajiannya yang tepat di rumah.',
    coverImage: '/src/assets/images/artikel-ide-padu-padan.jpg',
    category: 'Produk SobatBunda',
    author: 'Tim R&D SobatBunda',
    publishedDate: '2026-10-01',
    updatedDate: '2026-10-10',
    status: 'Published',
    featured: true,
    seoTitle: 'Beda Tekstur Abon Bayi 6M+ vs Kremesan Bayi 8M+ — SobatBunda',
    seoDescription:
      'Kenali perbedaan formulasi tekstur Abon Bayi (mulai 6 bulan+) yang lembut kapas dan Kremesan Bayi (mulai 8 bulan+) yang renyah lumer sesuai stimulasi usia anak.',
    tags: ['Produk SobatBunda', 'Abon Bayi', 'Kremesan Bayi', 'Formulasi Usia', 'Panduan Tekstur'],
    highlightedTip:
      'Panduan Usia SobatBunda: Abon Bayi diformulasikan aman mulai usia 6 bulan+ karena teksturnya sehalus kapas dan langsung menyatu dengan bubur saring. Kremesan Bayi diformulasikan mulai usia 8 bulan+ untuk melatih oromotor mengunyah tanpa risiko melukai gusi.',
    relatedProductSlugs: ['abon-ayam', 'abon-ikan-lele', 'kremesan-ikan-kembung', 'kremesan-daging-sapi'],
    source: 'fallback',
    contentHtml: `
      <p>Setiap kali Bunda berkunjung ke katalog SobatBunda, salah satu pertanyaan yang paling sering diajukan adalah: <em>"Bunda, produk mana yang cocok untuk anak saya yang baru mulai MPASI 6 bulan, dan mana yang untuk usia di atasnya?"</em></p>
      <p>Di SobatBunda, kami membedakan lini produk bukan semata-mata karena perbedaan rasa, melainkan berlandaskan pemahaman mendalam tentang <strong>tahapan kematangan oromotor (otot mulut)</strong> bayi di setiap rentang usia.</p>

      <h2>1. Abon Bayi SobatBunda: Lembut Sehalus Kapas (Mulai Usia 6 Bulan+)</h2>
      <p>Pada usia 6 bulan, bayi baru pertama kali beralih dari tekstur cairan murni (ASI) ke makanan semi-padat. Refleks menelan bayi masih beradaptasi, sehingga makanan yang disajikan tidak boleh mengandung serat kasar, duri tajam, atau butiran keras yang dapat memicu batuk tersedak.</p>
      <p>Karakteristik khusus Abon Bayi SobatBunda:</p>
      <ul>
        <li><strong>Tekstur Fluffy Lumer:</strong> Daging ayam kampung atau ikan lele segar disuwir dengan ketelitian tinggi dan diproses halus sehingga memiliki densitas seringan kapas. Begitu terkena kelembapan bubur hangat atau air liur bayi, serat abon seketika larut menyatu.</li>
        <li><strong>100% Protein Asli Tanpa Minyak Berlebih:</strong> Menggunakan proses pengeringan modern yang meniriskan minyak hingga tuntas, bebas bau apek dan tidak berminyak di langit-langit mulut bayi.</li>
        <li><strong>Rasa Kaldu Asli Alami:</strong> Dibuat tanpa penambahan MSG sintetis, tanpa pengawet kimia, dan tanpa gula garam berlebih, sehingga sangat aman untuk ginjal bayi yang masih berkembang.</li>
      </ul>

      <h2>2. Kremesan Bayi SobatBunda: Renyah Lembut Lumer (Mulai Usia 8 Bulan+)</h2>
      <p>Ketika bayi memasuki usia 8 bulan, ia memasuki fase latihan mengunyah (chewing phase). Gusi bayi mulai mengeras dan reflek lidahnya sudah mahir memutar makanan ke samping. Di sinilah si kecil membutuhkan rangsangan sensorik renyah lembut yang memuaskan rasa ingin tahunya.</p>
      <p>Keunikan formulasi Kremesan Bayi SobatBunda:</p>
      <ul>
        <li><strong>Struktur Rongga Mikro Lumer:</strong> Tidak seperti kremesan orang dewasa yang padat keras dan berminyak, Kremesan Bayi SobatBunda dibuat dari reduksi kaldu protein hewani segar (tersedia dalam 10 varian unik seperti ikan kembung, hati ayam, otak sapi, dan bebek) yang menghasilkan tekstur renyah lembut yang langsung meleleh di lidah.</li>
        <li><strong>Stimulasi Sensorik Gusi:</strong> Memberikan pengalaman akustik 'kriuk' halus saat pertama kali digigit gusi, melatih koordinasi otot rahang tanpa rasa takut tersedak.</li>
      </ul>

      <h2>3. Perbandingan Tekstur dan Kesiapan Bayi</h2>
      <p>Tabel ringkas panduan Bunda:</p>
      <ul>
        <li><strong>Abon Bayi (6M+):</strong> Tekstur serat kapas halus, cocok untuk bubur saring lembut, mashed potato, atau puree awal MPASI.</li>
        <li><strong>Kremesan Bayi (8M+):</strong> Tekstur serpihan renyah lumer, ideal ditaburkan di atas nasi tim basah, bubur kasar, atau sup sayur hangat untuk stimulasi kunyah.</li>
      </ul>

      <h2>4. Cara Penyimpanan yang Tepat Agar Tetap Segar</h2>
      <p>Simpan toples atau pouch SobatBunda di tempat yang sejuk dan kering, terhindar dari paparan sinar matahari langsung. Selalu gunakan sendok yang bersih dan benar-benar kering saat mengambil produk agar kerenyahan dan kualitas gizinya terjaga hingga butiran terakhir.</p>

      <h2>5. Cara Praktis Memadukannya di Meja Makan Rumah</h2>
      <p>Untuk bayi 6 bulan yang menyantap bubur saring, cukup aduk 1 sendok teh Abon Ayam di dalam mangkuk hangatnya. Untuk si kecil usia 8 bulan ke atas yang menikmati nasi tim lembek, taburkan Kremesan Bayi tepat sebelum suapan diberikan untuk memberikan kejutan rasa gurih alami yang membuat waktu makannya selalu dinanti.</p>
    `,
  },
  {
    id: 'artikel-produk-02',
    title: 'Rahasia Dapur SobatBunda: Komitmen 100% Protein Murni Tanpa MSG Sintetis dan Tanpa Pengawet',
    slug: 'standar-dapur-sobatbunda-0-persen-pengawet-dan-msg',
    excerpt:
      'Ingin tahu apa yang terjadi di balik dapur SobatBunda? Mulai dari seleksi protein hewani lokal segar, pengeringan modern (spinner) bebas minyak, hingga kemasan bersegel higienis demi keamanan pangan buah hati Bunda.',
    coverImage: '/src/assets/images/art_dapur_higienis_1792496238314.jpg',
    category: 'Produk SobatBunda',
    author: 'Tim Quality Assurance SobatBunda',
    publishedDate: '2026-10-02',
    updatedDate: '2026-10-11',
    status: 'Published',
    featured: false,
    seoTitle: 'Standar Dapur Higienis SobatBunda 0% Pengawet & MSG — SobatBunda',
    seoDescription:
      'Transparansi proses produksi dapur SobatBunda: seleksi bahan segar lokal, teknik penirisan minyak spinner, dan komitmen keamanan pangan bayi Indonesia.',
    tags: ['Produk SobatBunda', 'Standar Dapur', 'Bahan Alami', 'Bebas Pengawet', 'Tanpa MSG'],
    highlightedTip:
      'Prinsip Kejujuran Kami: Apa yang kami kemas di dapur SobatBunda adalah apa yang dengan bangga dan tanpa ragu kami suapkan kepada anak-anak kami sendiri di rumah setiap harinya.',
    relatedProductSlugs: ['kremesan-ayam-kampung', 'kremesan-ikan-lele', 'kremesan-ikan-gabus'],
    source: 'fallback',
    contentHtml: `
      <p>Menyerahkan urusan makanan buah hati kepada produk kemasan sering kali menimbulkan keraguan di hati seorang ibu: <em>"Apakah bahan bakunya benar-benar segar? Apakah ada bahan pengawet tersembunyi? Bagaimana proses higienitas pembuatannya?"</em></p>
      <p>Di SobatBunda, transparansi adalah fondasi kepercayaan kami kepada para Bunda di seluruh Nusantara. Kami membuka pintu dapur kami agar Bunda dapat melihat secara nyata bagaimana setiap toples dan pouch SobatBunda disiapkan dengan dedikasi tinggi.</p>

      <h2>1. Seleksi Ketat 100% Protein Hewani Segar Lokal</h2>
      <p>Kami tidak menggunakan daging afkir, tetelan berlemak tinggi, atau perisa sintetis kaldu bubuk. Seluruh bahan baku kami berasal dari rantai pasok lokal berkualitas tinggi:</p>
      <ul>
        <li><strong>Daging Ayam Kampung & Bebek:</strong> Dipilih dari peternakan lokal yang higienis, menggunakan bagian dada murni yang kaya protein dan rendah lemak jenuh.</li>
        <li><strong>Ikan Air Tawar & Ikan Laut Segar:</strong> Ikan kembung, gabus, lele, tenggiri, dan teri nasi diproses segera saat masih segar untuk menjaga integritas asam lemak Omega-3 dan albumin alaminya.</li>
        <li><strong>Organ Pilihan Bernutrisi Tinggi:</strong> Hati ayam dan otak sapi dibersihkan melalui proses pencucian steril berlapis untuk menghilangkan darah kotor sebelum direbus bersama rempah aromatik.</li>
      </ul>

      <h2>2. Rahasia Gurih Murni: 0% MSG Sintetis & 0% Pengawet Kimia</h2>
      <p>Banyak produsen makanan menambahkan Monosodium Glutamat (MSG) untuk memanipulasi rasa gurih secara instan. Di dapur SobatBunda, kami menempuh jalan yang lebih panjang namun sehat: rasa gurih lezat tercipta murni dari <strong>proses reduksi kaldu daging asli</strong> yang dimasak perlahan bersama bumbu dapur alami Nusantara seperti bawang putih, bawang merah, serai, kunyit, ketumbar, dan daun salam.</p>
      <p>Daya tahan produk SobatBunda bukan didapat dari bahan kimia pengawet (seperti natrium benzoat), melainkan melalui penurunan kadar air (moisture control) secara presisi dan pengemasan foil kedap udara dengan silica gel food-grade standar farmasi.</p>

      <h2>3. Teknologi Spinner: Meniriskan Minyak hingga Tuntas</h2>
      <p>Salah satu keluhan terbesar para Bunda terhadap makanan olahan bayi adalah residu minyak goreng yang sering menyebabkan rasa gatal atau 'serik' di tenggorokan si kecil. Di dapur SobatBunda, seluruh olahan kremesan dan abon melalui mesin <em>centrifugal spinner</em> berkecepatan tinggi setelah proses pematangan. Teknologi ini memisahkan dan membuang sisa minyak goreng nabati secara optimal, menghasilkan taburan kering yang renyah bersih dan ringan di pencernaan si kecil.</p>

      <h2>4. Pengemasan Higienis Berstandar Food Grade</h2>
      <p>Setiap batch produksi dikemas di ruang steril berstandar sanitasi ketat dengan protokol sarung tangan, masker, dan penutup kepala. Kemasan bersegel ganda memastikan produk tetap higienis dari dapur kami hingga tiba dengan selamat di meja makan rumah Bunda.</p>

      <h2>5. Komitmen Berkelanjutan untuk Bayi Indonesia</h2>
      <p>Kami percaya bahwa setiap anak berhak atas nutrisi terbaik tanpa kompromi. Dengan standar produksi yang higienis, bahan baku segar murni, dan formulasi tekstur ramah anak, SobatBunda bangga menjadi sahabat setia Bunda dalam mendampingi perjalanan emas MPASI buah hati tercinta.</p>
    `,
  },
];
