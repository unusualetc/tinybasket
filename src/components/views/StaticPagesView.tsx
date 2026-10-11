import React, { useState } from 'react';
import { ChevronDown, Send, CheckCircle2 } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { Doodle } from '../ui/Doodle';

interface StaticPageProps {
  page: 'tentang-kami' | 'faq' | 'kontak' | 'kebijakan-privasi' | 'syarat-ketentuan';
  queryProduct?: string;
  onNavigate: (href: string) => void;
}

export const StaticPagesView: React.FC<StaticPageProps> = ({
  page,
  queryProduct = '',
  onNavigate,
}) => {
  const [selectedFaqCat, setSelectedFaqCat] = useState<string>('Semua');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');
  const [contactName, setContactName] = useState('');
  const [contactMessage, setContactMessage] = useState(
    queryProduct
      ? `Halo SobatBunda, saya ingin menanyakan ketersediaan dan cara pemesanan untuk: ${queryProduct}`
      : ''
  );
  const [contactSubmitted, setContactSubmitted] = useState(false);

  if (page === 'tentang-kami') {
    return (
      <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8]">
        <div className="max-w-[1140px] mx-auto space-y-12 pb-12">
          <Breadcrumbs
            items={[
              { name: 'Beranda', href: '/' },
              { name: 'Tentang SobatBunda', href: '/tentang-kami' },
            ]}
            onNavigate={onNavigate}
          />

          {/* Hero */}
          <section className="bg-[#FCC4C4]/50 organic-panel p-6 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-bold text-[#6B1F2B]">
                kenali SobatBunda
              </p>
              <h1 className="heading-section text-[#6B1F2B]">
                Menemani Bunda di setiap perjalanan MPASI si kecil.
              </h1>
              <p className="text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
                SobatBunda lahir dari keinginan sederhana: menjadi teman yang hangat, praktis, dan menenangkan bagi para Bunda saat menyiapkan waktu makan si kecil di rumah.
              </p>
            </div>
            <div className="lg:col-span-5">
              <img
                src={siteConfig.ugcMainImage}
                alt="Kebersamaan Bunda dan si kecil bersama SobatBunda"
                referrerPolicy="no-referrer"
                className="w-full h-64 sm:h-72 object-cover rounded-3xl shadow-sm"
              />
            </div>
          </section>

          {/* Brand Story & Mission */}
          <section id="cerita-kami" className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#FFFDF8] organic-card p-6 sm:p-8 space-y-3">
              <Doodle name="heart" size={36} />
              <h2 className="font-display text-2xl text-[#6B1F2B]">
                Cerita Kami
              </h2>
              <p className="text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
                Kami memahami bahwa menyiapkan MPASI setiap hari bukan hal yang selalu mudah. Ada kalanya Bunda merasa bingung mencari variasi menu, atau membutuhkan pendamping praktis yang tetap dibuat dengan penuh perhatian.
              </p>
            </div>

            <div id="filosofi" className="bg-[#E3F5FC] organic-card p-6 sm:p-8 space-y-3">
              <Doodle name="star" size={36} />
              <h2 className="font-display text-2xl text-[#052C65]">
                Misi &amp; Filosofi Kami
              </h2>
              <p className="text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
                Bagi SobatBunda, waktu makan adalah momen kebersamaan dan eksplorasi rasa. Kami ingin setiap Bunda merasa ditemani—baik lewat pilihan produk Kremesan Bayi &amp; Abon, maupun lewat artikel panduan yang ramah dan membumi.
              </p>
            </div>
          </section>

          {/* Ingredients Philosophy, Process & Quality */}
          <section
            id="bahan-proses"
            className="bg-[#FFFDF8] organic-panel p-6 sm:p-10 space-y-6"
          >
            <div className="max-w-2xl">
              <h2 className="heading-section text-[#6B1F2B]">
                bahan, proses dapur, dan komitmen kualitas
              </h2>
              <p className="text-sm sm:text-base text-[#4A2525]/80 mt-2">
                Prinsip kerja kami dalam menghadirkan 10 varian Kremesan Bayi dan 2 varian Abon SobatBunda:
              </p>
            </div>

            <div id="komitmen" className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl bg-[#FFF7E8] space-y-2">
                <Doodle name="carrot" size={36} />
                <h3 className="font-display text-lg font-bold text-[#6B1F2B]">
                  1. Pemilihan Bahan dengan Perhatian
                </h3>
                <p className="text-xs sm:text-sm text-[#4A2525]/80 leading-relaxed">
                  Setiap varian disiapkan menggunakan bahan-bahan yang dicantumkan secara transparan pada masing-masing halaman produk.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#FFF7E8] space-y-2">
                <Doodle name="bowl" size={36} />
                <h3 className="font-display text-lg font-bold text-[#6B1F2B]">
                  2. Proses Pengolahan Terjaga
                </h3>
                <p className="text-xs sm:text-sm text-[#4A2525]/80 leading-relaxed">
                  Diolah dengan menjaga kebersihan peralatan dapur serta memperhatikan tekstur taburan agar mudah disajikan bersama makanan hangat.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#FFF7E8] space-y-2">
                <Doodle name="spoon" size={36} />
                <h3 className="font-display text-lg font-bold text-[#6B1F2B]">
                  3. Kemasan Praktis untuk Bunda
                </h3>
                <p className="text-xs sm:text-sm text-[#4A2525]/80 leading-relaxed">
                  Dikemas secara rapi agar mudah disimpan di dapur rumah maupun dibawa saat bepergian bersama si kecil.
                </p>
              </div>
            </div>
          </section>

          {/* CTA */}
          <section className="bg-[#052C65] text-white organic-panel p-8 sm:p-10 text-center space-y-4">
            <h2 className="heading-section text-white">
              Kenali 12 Varian Produk SobatBunda
            </h2>
            <p className="text-sm sm:text-base text-white/85 max-w-xl mx-auto">
              Temukan varian Kremesan Bayi dan Abon yang paling pas untuk menemani meja makan si kecil hari ini.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="btn-playful px-7 py-3 bg-[#FFB81C] text-[#4A2525] font-display text-base font-bold cursor-pointer"
            >
              Lihat Semua Produk
            </button>
          </section>
        </div>
      </div>
    );
  }

  if (page === 'faq') {
    const faqCategories = [
      'Semua',
      'Produk',
      'Penyimpanan',
      'Cara Penyajian',
      'Pengiriman',
      'Pemesanan',
      'MPASI',
    ];

    const faqItems = [
      {
        id: 'faq-1',
        category: 'Produk',
        q: 'Apa saja pilihan varian produk dan ukuran kemasan yang tersedia di SobatBunda?',
        a: 'SobatBunda menghadirkan 12 produk berbahan dasar protein hewani asli: 10 varian Kremesan Bayi (Ikan Kembung, Hati Ayam, Daging Sapi, Otak Sapi, Bebek, Teri Nasi, Ikan Tenggiri, Ayam Kampung, Ikan Gabus, dan Ikan Lele) dalam kemasan 80g & 125g, serta 2 varian Abon Bayi (Abon Ayam Kampung & Abon Ikan Lele) dalam kemasan 50g & 100g.',
      },
      {
        id: 'faq-2',
        category: 'Cara Penyajian',
        q: 'Bagaimana cara menyajikan Kremesan Bayi dan Abon SobatBunda?',
        a: 'Kremesan Bayi dan Abon SobatBunda dapat langsung ditaburkan sebanyak 1–2 sendok makan (sekitar 10g) di atas nasi tim hangat, bubur bertekstur, atau menu makanan si kecil mulai usia 9 bulan ke atas (9M+). Teksturnya yang renyah lembut dan serat halusnya mudah menyatu di lidah si kecil.',
      },
      {
        id: 'faq-3',
        category: 'Penyimpanan',
        q: 'Bagaimana cara menyimpan produk setelah kemasannya dibuka?',
        a: 'Selalu gunakan sendok yang bersih dan kering saat mengambil produk. Setelah itu, tutup rapat kembali kemasan dan simpan di tempat yang sejuk, kering, serta terhindar dari sinar matahari langsung. Sebaiknya dihabiskan dalam waktu 30 hari setelah segel dibuka.',
      },
      {
        id: 'faq-4',
        category: 'Pemesanan',
        q: 'Bagaimana cara memilih ukuran kemasan saat memesan?',
        a: 'Pada setiap halaman produk, Bunda dapat memilih opsi ukuran kemasan yang diinginkan (kemasan 80g atau 125g untuk Kremesan Bayi, dan 50g atau 100g untuk Abon) sebelum menekan tombol "Tambah ke Tas" atau "Pesan via WhatsApp Bunda Care".',
      },
      {
        id: 'faq-5',
        category: 'Pengiriman',
        q: 'Bagaimana proses pengemasan dan pengiriman pesanan?',
        a: 'Pesanan dikirim setiap hari Senin–Sabtu dari dapur kami di Jakarta Selatan ke seluruh Indonesia. Setiap kemasan dilapisi bubble wrap tebal dan kardus pelindung agar kremesan serta abon tiba dalam kondisi utuh dan segar di rumah Bunda.',
      },
      {
        id: 'faq-6',
        category: 'MPASI',
        q: 'Untuk usia berapa produk SobatBunda dapat disajikan dan apa kandungan gizinya?',
        a: 'Seluruh varian Kremesan Bayi dan Abon SobatBunda direkomendasikan minimal untuk usia 9 bulan ke atas (9M+) saat si kecil mulai membutuhkan eksplorasi tekstur makanan pendamping ASI untuk melatih keterampilan mengunyah. Setiap varian kaya akan protein hewani asli, zat besi heme, asam lemak esensial (Omega-3 & DHA), kalsium, dan zinc tanpa MSG serta tanpa pengawet sintetik.',
      },
    ];

    const visibleFaqs =
      selectedFaqCat === 'Semua'
        ? faqItems
        : faqItems.filter((f) => f.category === selectedFaqCat);

    return (
      <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
        <div className="max-w-[960px] mx-auto pb-12">
          <Breadcrumbs
            items={[
              { name: 'Beranda', href: '/' },
              { name: 'Tanya Jawab (FAQ)', href: '/faq' },
            ]}
            onNavigate={onNavigate}
          />

          <div className="bg-[#FFF6CC] organic-panel p-6 sm:p-10 my-4">
            <h1 className="heading-section text-[#6B1F2B]">
              pertanyaan yang sering ditanyakan Bunda
            </h1>
            <p className="text-sm sm:text-base text-[#4A2525]/80 mt-2">
              Temukan informasi seputar produk, penyimpanan, cara penyajian, dan pemesanan SobatBunda.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 my-6">
            {faqCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedFaqCat(cat)}
                className={`btn-playful px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer ${
                  selectedFaqCat === cat
                    ? 'bg-[#6B1F2B] text-white'
                    : 'bg-[#FFFDF8] text-[#4A2525] hover:bg-[#FCC4C4]/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {visibleFaqs.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div
                  key={item.id}
                  className="bg-[#FFFDF8] organic-card border border-[#4A2525]/10 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#D9008B] block mb-0.5">
                        {item.category}
                      </span>
                      <span className="font-display text-base sm:text-lg font-bold text-[#6B1F2B]">
                        {item.q}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[#D9008B]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm sm:text-base text-[#4A2525]/85 leading-relaxed border-t border-[#4A2525]/8 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (page === 'kontak') {
    const handleContactSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      setContactSubmitted(true);
    };

    return (
      <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
        <div className="max-w-[1100px] mx-auto pb-12">
          <Breadcrumbs
            items={[
              { name: 'Beranda', href: '/' },
              { name: 'Hubungi Kami', href: '/kontak' },
            ]}
            onNavigate={onNavigate}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-4">
            {/* Left Contact Channels */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#BCE4F4]/60 organic-panel p-6 sm:p-8 space-y-4">
                <Doodle name="heart" size={40} />
                <h1 className="heading-section text-[#6B1F2B]">
                  sapa tim SobatBunda
                </h1>
                <p className="text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
                  Ada pertanyaan tentang varian Kremesan Bayi, Abon, atau ingin berkonsultasi mengenai pemesanan? Kami siap menemani Bunda.
                </p>

                <div className="space-y-3 pt-2 text-sm">
                  <a
                    href={siteConfig.socialLinks.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-4 rounded-2xl bg-[#FFFDF8] hover:bg-[#E2F7E1] transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#D9008B]">WhatsApp Bunda Care</span>
                      <span className="text-[11px] font-bold text-[#2E7D32] bg-[#E2F7E1] px-2 py-0.5 rounded-full group-hover:bg-[#2E7D32] group-hover:text-white transition-colors">
                        Chat Sekarang ↗
                      </span>
                    </div>
                    <div className="font-display text-base text-[#6B1F2B] mt-1 font-bold">
                      {siteConfig.contact.whatsapp}
                    </div>
                  </a>

                  <a
                    href={siteConfig.socialLinks.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-4 rounded-2xl bg-[#FFFDF8] hover:bg-[#E3F5FC] transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#D9008B]">TikTok SobatBunda</span>
                      <span className="text-[11px] font-bold text-[#052C65] bg-[#E3F5FC] px-2 py-0.5 rounded-full group-hover:bg-[#052C65] group-hover:text-white transition-colors">
                        Kunjungi ↗
                      </span>
                    </div>
                    <div className="font-display text-base text-[#6B1F2B] mt-1 font-bold">
                      {siteConfig.contact.tiktok}
                    </div>
                  </a>

                  <div className="p-4 rounded-2xl bg-[#FFFDF8]">
                    <div className="text-xs font-bold text-[#D9008B]">Email Resmi</div>
                    <div className="font-display text-base text-[#6B1F2B] mt-0.5">
                      {siteConfig.contact.email}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FFFDF8]">
                    <div className="text-xs font-bold text-[#D9008B]">Jam Operasional</div>
                    <div className="text-xs sm:text-sm text-[#4A2525] mt-0.5">
                      {siteConfig.contact.operationalHours}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Interactive Message Form */}
            <div className="lg:col-span-7 bg-[#FFFDF8] organic-panel p-6 sm:p-10 shadow-2xs">
              <h2 className="font-display text-2xl text-[#6B1F2B] mb-2">
                Kirim Pesan untuk SobatBunda
              </h2>
              <p className="text-xs sm:text-sm text-[#4A2525]/75 mb-6">
                Seluruh informasi kontak di samping dapat dikonfigurasi melalui <code>src/data/siteConfig.ts</code>.
              </p>

              {contactSubmitted ? (
                <div className="p-6 rounded-3xl bg-[#E2F7E1] text-[#4A2525] space-y-3">
                  <CheckCircle2 className="w-8 h-8 text-[#55A64B]" />
                  <h3 className="font-display text-xl text-[#6B1F2B]">
                    Terima kasih, Bunda {contactName || 'SobatBunda'}!
                  </h3>
                  <p className="text-sm leading-relaxed">
                    Pesan Bunda telah dicatat. Bila nomor WhatsApp resmi telah diisi pada <code>PUBLIC_WHATSAPP_NUMBER</code> atau <code>siteConfig.ts</code>, formulir ini dapat langsung meneruskan pesan ke WhatsApp Bunda Care.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSubmitted(false)}
                    className="btn-playful px-5 py-2 bg-[#FFD84D] text-[#4A2525] text-xs font-bold cursor-pointer"
                  >
                    Tulis Pesan Lain
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="bunda-name"
                      className="block text-xs font-bold text-[#6B1F2B] mb-1.5"
                    >
                      Nama Bunda
                    </label>
                    <input
                      id="bunda-name"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Contoh: Bunda Nadia"
                      className="w-full px-4 py-3 rounded-2xl bg-[#FFF7E8] border border-[#4A2525]/15 text-sm text-[#4A2525]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bunda-msg"
                      className="block text-xs font-bold text-[#6B1F2B] mb-1.5"
                    >
                      Pesan / Produk yang Ingin Ditanyakan
                    </label>
                    <textarea
                      id="bunda-msg"
                      rows={4}
                      required
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tulis pertanyaan Bunda mengenai varian Kremesan Bayi, Abon, atau pemesanan..."
                      className="w-full px-4 py-3 rounded-2xl bg-[#FFF7E8] border border-[#4A2525]/15 text-sm text-[#4A2525]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-playful px-7 py-3.5 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] font-display text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Kirim Pesan</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Legal Pages: Kebijakan Privasi & Syarat Ketentuan
  const isPrivacy = page === 'kebijakan-privasi';
  return (
    <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 bg-[#FFF7E8] min-h-screen">
      <div className="max-w-[880px] mx-auto pb-12">
        <Breadcrumbs
          items={[
            { name: 'Beranda', href: '/' },
            {
              name: isPrivacy ? 'Kebijakan Privasi' : 'Syarat & Ketentuan',
              href: isPrivacy ? '/kebijakan-privasi' : '/syarat-ketentuan',
            },
          ]}
          onNavigate={onNavigate}
        />

        <article className="bg-[#FFFDF8] organic-panel p-6 sm:p-10 shadow-2xs space-y-5 mt-4">
          <h1 className="heading-section text-[#6B1F2B]">
            {isPrivacy ? 'Kebijakan Privasi SobatBunda' : 'Syarat & Ketentuan SobatBunda'}
          </h1>
          <p className="text-xs text-[#4A2525]/70">
            Dokumen Placeholder Resmi • Dapat disesuaikan dengan kebijakan hukum perusahaan SobatBunda.
          </p>

          {isPrivacy ? (
            <div className="space-y-4 text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
              <h2 className="font-display text-xl text-[#6B1F2B]">
                1. Informasi yang Kami Kumpulkan
              </h2>
              <p>
                SobatBunda menghormati privasi setiap Bunda yang mengunjungi situs ini. Informasi yang Bunda berikan secara sukarela saat menghubungi kami (seperti nama, nomor kontak, dan alamat pengiriman) hanya digunakan untuk memproses pesanan dan layanan pelanggan.
              </p>
              <h2 className="font-display text-xl text-[#6B1F2B]">
                2. Penggunaan &amp; Keamanan Data
              </h2>
              <p>
                Kami tidak memperjualbelikan data pribadi pelanggan kepada pihak ketiga. Kredensial sistem internal seperti integrasi CMS disimpan secara aman di sisi server.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm sm:text-base text-[#4A2525]/85 leading-relaxed">
              <h2 className="font-display text-xl text-[#6B1F2B]">
                1. Ketentuan Umum Penggunaan Situs
              </h2>
              <p>
                Seluruh konten informasi produk dan artikel panduan MPASI di situs SobatBunda disediakan sebagai informasi umum dan pendamping perjalanan makan si kecil di rumah.
              </p>
              <h2 className="font-display text-xl text-[#6B1F2B]">
                2. Informasi Produk &amp; Pemesanan
              </h2>
              <p>
                Rincian varian, komposisi bahan, berat bersih, dan harga mengacu pada informasi resmi yang tertera pada kemasan produk SobatBunda saat transaksi dilakukan.
              </p>
            </div>
          )}
        </article>
      </div>
    </div>
  );
};
