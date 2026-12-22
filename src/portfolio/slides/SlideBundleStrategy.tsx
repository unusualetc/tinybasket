import React, { useEffect, useRef, useState } from 'react';
import { bundlesData, resolveBundleProducts, type ProductBundle } from '../../data/bundles';
import { calculateBundleSimulation, priceForExactPack } from '../bundlePricing';
import type { SlideRenderProps } from './EditorialShared';
import './bundleStrategy.css';

type Tier = '80g' | '125g';
type Panel = 'detail' | 'lab' | 'evidence' | null;
type SalesPeriod = { revenue: number | null; orders: number | null; start: string | null; end: string | null };
// Reserved for a future verified Seller Center source. No sales data has been supplied.
const salesData: { before: SalesPeriod | null; during: SalesPeriod | null; bundleOrders: number | null } = { before: null, during: null, bundleOrders: null };
const idr = (value: number | null) => value === null || !Number.isFinite(value) ? '—' : `Rp${Math.round(value).toLocaleString('id-ID')}`;
const pct = (value: number | null) => value === null || !Number.isFinite(value) ? '—' : `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
const parse = (value: string): number | null => value.trim() === '' || !Number.isFinite(Number(value)) || Number(value) < 0 ? null : Number(value);
const aov = (period: SalesPeriod | null) => period && period.revenue !== null && period.orders !== null && period.orders > 0 ? period.revenue / period.orders : null;
const beforeAov = aov(salesData.before), duringAov = aov(salesData.during);
const aovGrowth = beforeAov !== null && beforeAov > 0 && duringAov !== null ? (duringAov - beforeAov) / beforeAov * 100 : null;
const bundleShare = salesData.bundleOrders !== null && salesData.during?.orders && salesData.during.orders > 0 ? salesData.bundleOrders / salesData.during.orders * 100 : null;

function defaultPrices(bundle: ProductBundle, tier: Tier): string[] {
  return resolveBundleProducts(bundle).map(({ product }) => {
    const price = priceForExactPack(product.weightOptions, tier);
    return price === null ? '' : String(price);
  });
}

export const SlideBundleStrategy: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [bundle, setBundle] = useState(bundlesData[0]);
  const [tier, setTier] = useState<Tier>('80g');
  const [panel, setPanel] = useState<Panel>(null);
  const [prices, setPrices] = useState<string[]>(() => defaultPrices(bundlesData[0], '80g'));
  const [sizes, setSizes] = useState<string[]>(() => resolveBundleProducts(bundlesData[0]).map(({ product }) => product.weightOptions.some(o => o.label === '80g') ? '80g' : ''));
  const [hpp, setHpp] = useState<string[]>(['', '', '']);
  const [map, setMap] = useState<string[]>(['', '', '']);
  const [discount, setDiscount] = useState('');
  const [fee, setFee] = useState('');
  const [packaging, setPackaging] = useState('');
  const [voucher, setVoucher] = useState('');
  const [advertising, setAdvertising] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (panel) panelRef.current?.focus(); }, [panel]);
  useEffect(() => { if (!isActive) setPanel(null); }, [isActive]);
  useEffect(() => {
    if (!panel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation(); setPanel(null);
      } else if (event.key === 'Tab' && panelRef.current) {
        const controls = Array.from(panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), select:not([disabled]), input:not([disabled]), a[href]'));
        const first = controls[0], last = controls[controls.length - 1];
        if (first && last && (!panelRef.current.contains(document.activeElement) || (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last))) {
          event.preventDefault(); (event.shiftKey ? last : first).focus();
        }
      } else if (['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key) && !(event.target instanceof HTMLElement && event.target.matches('input, select, textarea'))) {
        event.preventDefault(); event.stopImmediatePropagation();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [panel]);
  const items = resolveBundleProducts(bundle);
  const pricing = bundle.pricing[tier];
  const simulation = calculateBundleSimulation({ sellingPrices: prices.map(parse), hpp: hpp.map(parse), map: map.map(parse), discountPercent: parse(discount), feePercent: parse(fee), packaging: parse(packaging), voucher: parse(voucher), advertising: parse(advertising) });
  const updateAt = (setter: React.Dispatch<React.SetStateAction<string[]>>, index: number, value: string) => setter(current => current.map((entry, i) => i === index ? value : entry));
  const changeBundle = (next: ProductBundle, nextTier: Tier = tier) => {
    setBundle(next); setTier(nextTier); setPrices(defaultPrices(next, nextTier));
    setSizes(resolveBundleProducts(next).map(({ product }) => product.weightOptions.some(o => o.label === nextTier) ? nextTier : ''));
    setHpp(['', '', '']); setMap(['', '', '']);
  };
  const chooseSize = (index: number, size: string) => {
    updateAt(setSizes, index, size);
    const price = items[index].product.weightOptions.find(option => option.label === size)?.price;
    updateAt(setPrices, index, price === undefined ? '' : String(price));
  };
  const openBundle = (next: ProductBundle) => { changeBundle(next, '80g'); setPanel('detail'); };
  return <div className="bundle-slide" data-interactive="true">
    <header className="bundle-header"><div><span className="bundle-eyebrow">04 / STRATEGI BUNDLING &amp; HARGA</span><h2><span className="maskword"><span>Value Bundles</span></span>{' '}<span className="maskword"><span>for Daily MPASI</span></span></h2><p>Strategi Bundling Paket, Perlindungan MAP &amp; Simulasi Margin</p></div><div className="bundle-header-actions"><button type="button" onClick={() => setPanel('evidence')}>Bukti &amp; Asumsi ↗</button><button type="button" className="bundle-primary" onClick={() => setPanel('lab')}>Simulasi Harga &amp; Margin ↗</button></div></header>
    <div className="bundle-layout"><section className="bundle-showcase" aria-label="Enam paket bundling website"><div className="bundle-section-title"><div><span>01 / PAKET BUNDLING KATALOG WEB</span><h3>Enam kombinasi kebutuhan si kecil</h3></div><span className="bundle-live">Tersedia di Web</span></div><div className="bundle-grid">{bundlesData.map((entry, index) => { const price = entry.pricing['80g']; const savings = price.normalPrice - price.bundlePrice; return <button type="button" className="bundle-card" key={entry.id} style={{ backgroundColor: entry.colors.cardBg }} onClick={() => openBundle(entry)} aria-label={`Lihat detail ${entry.name}`}><span className="bundle-card-no">{String(index + 1).padStart(2, '0')} / {entry.items.length} PRODUK</span><div className="bundle-pack-images">{resolveBundleProducts(entry).map(({product}) => <span className="bundle-photo-frame" key={product.slug}><img src={product.image} alt="" loading="lazy" /></span>)}</div><strong>{entry.name}</strong><div className="bundle-card-prices"><del>{idr(price.normalPrice)}</del><b>{idr(price.bundlePrice)}</b></div><small>Hemat ref. {idr(savings)} · {pct(savings / price.normalPrice * 100)}</small></button>; })}</div><p className="bundle-reference">Harga referensi tier “80g”. Klik kartu paket untuk melihat rincian SKU atau buka kalkulator simulasi margin.</p></section>
    <aside className="bundle-story"><section className="bundle-promo"><span className="bundle-overline">02 / KOMPARASI KANAL</span><h3>Harga Bundling yang Adil<br/><em>di Kedua Toko</em></h3><div><b>Website Bundling</b><small>6 paket 3-item (Rp99rb–Rp115rb · hemat ~15% untuk rotasi rasa).</small><span className="bundle-status bundle-status-live">Aktif di Web</span></div><div><b>TikTok Shop Bundle</b><small>Paket Tulang Kuat &amp; Tumbuh Gigi · Mulai Rp138.000 · Hemat 8% Bonus + Gratis Ongkir.</small><span className="bundle-status bundle-status-live">Terlampir</span></div></section><section className="bundle-impact"><span className="bundle-overline">03 / LOGIKA AOV &amp; MARGIN</span><h3>Kenapa bundling, bukan diskon satuan?</h3><ul className="bundle-logic-list"><li><strong>Rotasi 3 Varian:</strong> Membantu orang tua mencoba variasi rasa tanpa stok berlebih.</li><li><strong>Gratis Ongkir ≥ Rp120rb:</strong> Mengajak tambahan SKU guna memaksimalkan nilai keranjang.</li><li><strong>Patuh MAP Produsen:</strong> Menjaga harga eceran satuan sesuai daftar resmi Momacy.</li></ul><p className="bundle-goals">Catatan transparansi: angka orders &amp; AOV Seller Center berada pada modal Bukti &amp; Asumsi hingga ekspor data tersedia.</p></section></aside></div>
    <footer className="bundle-footer">Harga katalog berasal dari produk &amp; tangkapan layar aktual · Margin bersih diuji pada Simulasi Harga &amp; Margin</footer>
    {panel && <div className="bundle-backdrop" onClick={() => setPanel(null)} onKeyDown={event => { event.stopPropagation(); if (event.key === 'Escape') setPanel(null); }}><div ref={panelRef} tabIndex={-1} className={`bundle-dialog ${panel === 'lab' ? 'bundle-dialog-wide' : ''}`} role="dialog" aria-modal="true" aria-label={panel === 'lab' ? 'Pricing and margin simulator' : panel === 'detail' ? 'Bundle details' : 'Execution evidence'} onClick={event => event.stopPropagation()}><header className="bundle-dialog-head"><div><span className="bundle-overline">{panel === 'lab' ? 'SIMULASI HIPOTETIS' : panel === 'detail' ? 'DETAIL PAKET WEB' : 'BUKTI & KONTEKS DATA'}</span><h3>{panel === 'lab' ? 'Simulasi Harga & Margin' : panel === 'detail' ? bundle.name : 'Status Bukti & Transparansi'}</h3></div><button type="button" className="bundle-close" aria-label="Close panel" onClick={() => setPanel(null)}>×</button></header>
    {panel === 'detail' && <><div className="bundle-tier"><span>Tier paket website</span>{(['80g','125g'] as const).map(t => <button type="button" key={t} aria-pressed={tier === t} onClick={() => changeBundle(bundle,t)}>{t}</button>)}</div><div className="bundle-detail-items">{items.map(({product}) => <article key={product.slug}><img src={product.image} alt={product.name}/><div><b>{product.category === 'abon' ? 'Abon' : 'Kremesan'} {product.variantLabel}</b>{product.weightOptions.map(option => <small key={option.label}>{option.label} · {idr(option.price)}</small>)}</div></article>)}</div><div className="bundle-detail-summary"><span>Harga normal <del>{idr(pricing.normalPrice)}</del></span><span>Harga bundling <b>{idr(pricing.bundlePrice)}</b></span><span>Hemat referensi <b>{idr(pricing.normalPrice - pricing.bundlePrice)} / {pct((pricing.normalPrice - pricing.bundlePrice) / pricing.normalPrice * 100)}</b></span></div><p className="bundle-note">Label “80g” / “125g” adalah nama tier katalog paket. Varian Abon dijual dalam ukuran 50g / 100g sehingga total harga eceran SKU dapat berbeda dari angka referensi paket.</p><button type="button" className="bundle-primary" onClick={() => setPanel('lab')}>Simulasikan margin paket ini →</button></>}
    {panel === 'evidence' && <div className="bundle-evidence"><article><span className="bundle-evidence-tag">TERVERIFIKASI DI KODE &amp; SCREENSHOT</span><h4>Koleksi 6 Paket Web &amp; TikTok Shop</h4><p>Enam kartu paket menggunakan data katalog aktual website, sedangkan bundling TikTok Shop terverifikasi pada tangkapan layar listing Paket Tulang Kuat &amp; Tumbuh Gigi (Mulai Rp138.000).</p><div className="bundle-evidence-images">{bundlesData.slice(0,3).map(entry => <img key={entry.id} src={resolveBundleProducts(entry)[0]?.product.image} alt="" />)}</div></article><article><span className="bundle-evidence-tag pending">MENUNGGU EKSPOR SELLER CENTER</span><h4>Realisasi Orders &amp; AOV ({salesData.during?.orders ?? 'Belum Tersedia'})</h4><p>AOV Sebelum ({idr(beforeAov)}), AOV Saat Promo ({idr(duringAov)}), Pertumbuhan AOV ({pct(aovGrowth)}), dan Porsi Bundling ({pct(bundleShare)}) belum ditampilkan sebagai klaim hasil sebelum ekspor resmi TikTok Seller Center dilampirkan.</p></article></div>}
    {panel === 'lab' && <div className="bundle-lab"><p className="bundle-note">Simulasi lokal di browser — tidak mengubah harga katalog live. Masukkan HPP dan MAP supplier aktual untuk melihat titik impas serta batas diskon aman.</p><div className="bundle-lab-controls"><label>Paket<select value={bundle.id} onChange={e => { const next = bundlesData.find(item => item.id === e.target.value); if (next) changeBundle(next); }}>{bundlesData.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Tier website<select value={tier} onChange={e => changeBundle(bundle,e.target.value as Tier)}><option>80g</option><option>125g</option></select></label><div className="bundle-catalog-reference">Referensi katalog: {idr(pricing.normalPrice)} → <b>{idr(pricing.bundlePrice)}</b></div></div><div className="bundle-lab-scroll"><table><thead><tr><th>SKU Individual</th><th>Ukuran</th><th>Harga Jual</th><th>HPP</th><th>MAP</th><th>Alokasi Indikatif</th></tr></thead><tbody>{items.map(({product}, i) => {const check = simulation.mapChecks[i]; return <tr key={product.slug}><th>{product.category === 'abon' ? 'Abon' : 'Kremesan'} {product.variantLabel}</th><td><select value={sizes[i] || ''} onChange={e => chooseSize(i,e.target.value)}><option value="">Pilih ukuran</option>{product.weightOptions.map(option => <option key={option.label} value={option.label}>{option.label} · {idr(option.price)}</option>)}</select></td><td><input aria-label={`${product.variantLabel} selling price`} type="number" min="0" value={prices[i] || ''} onChange={e => updateAt(setPrices,i,e.target.value)} /></td><td><input aria-label={`${product.variantLabel} HPP`} type="number" min="0" placeholder="Belum diisi" value={hpp[i] || ''} onChange={e => updateAt(setHpp,i,e.target.value)} /></td><td><input aria-label={`${product.variantLabel} MAP`} type="number" min="0" placeholder="Belum diisi" value={map[i] || ''} onChange={e => updateAt(setMap,i,e.target.value)} /></td><td>{check?.belowInput === null ? 'Belum diverifikasi' : `${idr(check.allocated)} · ${check.belowInput ? 'Di bawah input MAP' : 'Aman ≥ MAP'}`}</td></tr>})}</tbody></table><p className="bundle-note">Alokasi ini adalah simulasi proporsional, bukan audit resmi distributor.</p><div className="bundle-input-grid">{[["Diskon %",discount,setDiscount],["Admin Platform %",fee,setFee],["Kemasan / Operasional",packaging,setPackaging],["Voucher Toko",voucher,setVoucher],["Alokasi Iklan",advertising,setAdvertising]].map(([label,value,setter]) => <label key={label as string}>{label as string}<input type="number" min="0" max={String(label).includes('%') ? 100 : undefined} placeholder="Opsional" value={value as string} onChange={e => (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)} /></label>)}</div><div className="bundle-results">{[['Total normal SKU',idr(simulation.normal)],['Harga jual simulasi',idr(simulation.finalPrice)],['Hemat pelanggan',idr(simulation.savings)],['Total HPP',idr(simulation.hpp)],['Biaya platform',idr(simulation.fees)],['Profit kontribusi',idr(simulation.profit)],['Margin kontribusi',pct(simulation.margin)],['Harga break-even',idr(simulation.breakEven)],['Diskon maks (berdasar biaya)',simulation.maxDiscount !== null && simulation.maxDiscount < 0 ? 'Melebihi biaya' : pct(simulation.maxDiscount)]].map(([label,value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div></div></div>}
    </div></div>}
  </div>;
};
