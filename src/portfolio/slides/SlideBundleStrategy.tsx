import React, { useEffect, useRef } from 'react';
import { bundlesData, resolveBundleProducts, type ProductBundle } from '../../data/bundles';
import { calculateBundleSimulation } from '../bundlePricing';
import {
  PORTFOLIO_TIKTOK_SHOP_PRICING,
  PORTFOLIO_VERIFIED_BUNDLE_PRICING,
  getPortfolioSupplierPrice,
  getPortfolioTikTokPrice,
} from '../productPricing';
import type { SlideRenderProps } from './EditorialShared';
import { useSyncedState } from '../SlideSyncContext';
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
    const price = getPortfolioTikTokPrice(product.slug, tier);
    return price === null ? '' : String(price);
  });
}

function defaultHpp(bundle: ProductBundle, tier: Tier): string[] {
  return resolveBundleProducts(bundle).map(({ product }) => {
    const supplier = getPortfolioSupplierPrice(product.slug, tier);
    return supplier === null ? '' : String(supplier);
  });
}

export const SlideBundleStrategy: React.FC<SlideRenderProps> = ({ isActive }) => {
  const [bundleId, setBundleId] = useSyncedState<string>('bundleId', bundlesData[0].id);
  const bundle = bundlesData.find((b) => b.id === bundleId) || bundlesData[0];
  const setBundle = (next: ProductBundle) => setBundleId(next.id);
  const [tier, setTier] = useSyncedState<Tier>('tier', '80g');
  const [panel, setPanel] = useSyncedState<Panel>('panel', null);
  const [prices, setPrices] = useSyncedState<string[]>('prices', () => defaultPrices(bundlesData[0], '80g'));
  const [sizes, setSizes] = useSyncedState<string[]>('sizes', () => resolveBundleProducts(bundlesData[0]).map(({ product }) => product.weightOptions.some(o => o.label === '80g') ? '80g' : ''));
  const [hpp, setHpp] = useSyncedState<string[]>('hpp', () => defaultHpp(bundlesData[0], '80g'));
  const [map, setMap] = useSyncedState<string[]>('map', ['', '', '']);
  const [discount, setDiscount] = useSyncedState('discount', '');
  const [fee, setFee] = useSyncedState('fee', '');
  const [packaging, setPackaging] = useSyncedState('packaging', '');
  const [voucher, setVoucher] = useSyncedState('voucher', '');
  const [advertising, setAdvertising] = useSyncedState('advertising', '');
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
    setHpp(defaultHpp(next, nextTier)); setMap(['', '', '']);
  };
  const chooseSize = (index: number, size: string) => {
    updateAt(setSizes, index, size);
    const slug = items[index].product.slug;
    const price = getPortfolioTikTokPrice(slug, size);
    const supplier = getPortfolioSupplierPrice(slug, size);
    updateAt(setPrices, index, price === null ? '' : String(price));
    updateAt(setHpp, index, supplier === null ? '' : String(supplier));
  };
  const openBundle = (next: ProductBundle) => { changeBundle(next, '80g'); setPanel('detail'); };
  return <div className="bundle-slide" data-interactive="true">
    <header className="bundle-header">
      <div>
        <span className="bundle-eyebrow">04 · Bundle &amp; Pricing Strategy</span>
        <h2>
          <span className="maskword"><span>Value Bundles</span></span>{' '}
          <span className="maskword"><span>for Daily MPASI</span></span>
        </h2>
      </div>
      <div className="bundle-header-actions">
        <button type="button" onClick={() => setPanel('evidence')}>Bukti &amp; Asumsi ↗</button>
        <button type="button" className="bundle-primary" onClick={() => setPanel('lab')}>Simulasi Margin ↗</button>
      </div>
    </header>

    {/* Full-width Photography-First Exhibition of the 6 Real Bundles */}
    <section className="bundle-exhibit" aria-label="Enam paket bundling website">
      <div className="bundle-grid">
        {bundlesData.map((entry, index) => {
          const price = entry.pricing['80g'];
          const savings = price.normalPrice - price.bundlePrice;
          const isFocused = bundle.id === entry.id;
          return (
            <button
              type="button"
              className={`bundle-card ${isFocused ? 'is-focused' : ''}`}
              key={entry.id}
              style={{ backgroundColor: entry.colors.cardBg, '--card-i': index } as React.CSSProperties}
              onClick={() => openBundle(entry)}
              aria-label={`Lihat detail ${entry.name}`}
            >
              <span className="bundle-card-no">{String(index + 1).padStart(2, '0')} · {entry.items.length} Varian</span>
              <span className="bundle-card-cue" aria-hidden="true">Detail ↗</span>
              <div className="bundle-pack-images">
                {resolveBundleProducts(entry).map(({ product }, pIdx) => (
                  <span
                    className="bundle-photo-frame"
                    key={product.slug}
                    style={{ '--pack-i': pIdx } as React.CSSProperties}
                  >
                    <img src={product.image} alt="" loading="lazy" referrerPolicy="no-referrer" />
                  </span>
                ))}
              </div>
              <div className="bundle-card-meta">
                <strong>{entry.name}</strong>
                <div className="bundle-card-prices">
                  <del>{idr(price.normalPrice)}</del>
                  <b>{idr(price.bundlePrice)}</b>
                  <small>Hemat {pct(savings / price.normalPrice * 100)}</small>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>

    {/* Sleek Horizontal Channel Comparison Strip (replaces dense right aside) */}
    <section className="bundle-channel-strip" aria-label="Perbandingan harga kanal dan batasan operasional">
      <div className="bundle-channel-item">
        <span className="bundle-strip-label">Satuan TikTok Shop</span>
        <strong>{idr(PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.smallPrice)} / {idr(PORTFOLIO_TIKTOK_SHOP_PRICING.kremesan.largePrice)}</strong>
        <small>Kremesan 80g/125g · Abon {idr(PORTFOLIO_TIKTOK_SHOP_PRICING.abon.smallPrice)} / {idr(PORTFOLIO_TIKTOK_SHOP_PRICING.abon.largePrice)}</small>
      </div>
      <div className="bundle-channel-item is-tiktok">
        <span className="bundle-strip-label">Bundling TikTok Shop · 3 Item</span>
        <strong>Mulai {idr(PORTFOLIO_VERIFIED_BUNDLE_PRICING.tiktokShopTulangKuat.listingStartPrice)}</strong>
        <small>Harga listing aktual terverifikasi · bukan jumlah satuan</small>
      </div>
      <div className="bundle-channel-item is-note">
        <span className="bundle-strip-label">Arsip Katalog Web</span>
        <strong>Rp99rb – Rp115rb</strong>
        <small>Tier 80g web lama · HPP Abon terbaru belum tersedia</small>
      </div>
    </section>

    <footer className="bundle-footer">
      Kartu paket di atas menampilkan arsip katalog web; harga satuan &amp; HPP Kremesan di simulator mengikuti pembaruan TikTok Shop &amp; MOMACY. Simulasi bukan laba bersih aktual.
    </footer>

    {panel && <div className="bundle-backdrop" onClick={() => setPanel(null)} onKeyDown={event => { event.stopPropagation(); if (event.key === 'Escape') setPanel(null); }}><div ref={panelRef} tabIndex={-1} className={`bundle-dialog ${panel === 'lab' ? 'bundle-dialog-wide' : ''}`} role="dialog" aria-modal="true" aria-label={panel === 'lab' ? 'Pricing and margin simulator' : panel === 'detail' ? 'Bundle details' : 'Execution evidence'} onClick={event => event.stopPropagation()}><header className="bundle-dialog-head"><div><span className="bundle-overline">{panel === 'lab' ? 'Simulasi Hipotetis · Bukan Laba Aktual' : panel === 'detail' ? 'Detail Paket Web' : 'Status Bukti & Transparansi'}</span><h3>{panel === 'lab' ? 'Simulasi Harga & Margin' : panel === 'detail' ? bundle.name : 'Bukti Katalog & Ekspor Tertunda'}</h3></div><button type="button" className="bundle-close" aria-label="Close panel" onClick={() => setPanel(null)}>×</button></header>
    {panel === 'detail' && <><div className="bundle-tier"><span>Tier paket website</span>{(['80g','125g'] as const).map(t => <button type="button" key={t} aria-pressed={tier === t} onClick={() => changeBundle(bundle,t)}>{t}</button>)}</div><div className="bundle-detail-items">{items.map(({product}) => <article key={product.slug}><img src={product.image} alt={product.name} referrerPolicy="no-referrer"/><div><b>{product.category === 'abon' ? 'Abon' : 'Kremesan'} {product.variantLabel}</b>{product.weightOptions.map(option => <small key={option.label}>{option.label} · {idr(getPortfolioTikTokPrice(product.slug, option.label) ?? option.price)} (TikTok Shop)</small>)}</div></article>)}</div><div className="bundle-detail-summary"><span>Arsip normal web <del>{idr(pricing.normalPrice)}</del></span><span>Arsip bundling web <b>{idr(pricing.bundlePrice)}</b></span><span>Hemat arsip web <b>{idr(pricing.normalPrice - pricing.bundlePrice)} / {pct((pricing.normalPrice - pricing.bundlePrice) / pricing.normalPrice * 100)}</b></span></div><p className="bundle-note">Harga satuan di atas menampilkan pembaruan TikTok Shop, sedangkan harga paket di kotak ringkasan berasal dari arsip katalog web lama (bukan penjumlahan otomatis harga satuan TikTok Shop). Varian Abon berukuran 50g / 100g.</p><button type="button" className="bundle-primary" onClick={() => setPanel('lab')}>Simulasikan margin paket ini →</button></>}
    {panel === 'evidence' && <div className="bundle-evidence"><article><span className="bundle-evidence-tag">TERVERIFIKASI DI KATALOG &amp; SCREENSHOT</span><h4>Koleksi 6 Paket Web &amp; TikTok Shop</h4><p>Enam kartu paket menampilkan arsip katalog website, sedangkan bundling TikTok Shop terverifikasi pada tangkapan layar listing Paket Tulang Kuat &amp; Tumbuh Gigi (Mulai Rp138.000 — bukan hasil penjumlahan 3 × Rp56.000). Harga satuan terbaru TikTok Shop: Kremesan Rp56.000/Rp72.000 dan Abon Rp62.000/Rp110.000.</p><div className="bundle-evidence-images">{bundlesData.slice(0,3).map(entry => <img key={entry.id} src={resolveBundleProducts(entry)[0]?.product.image} alt="" referrerPolicy="no-referrer" />)}</div></article><article><span className="bundle-evidence-tag pending">MENUNGGU EKSPOR SELLER CENTER</span><h4>Realisasi Orders, Revenue &amp; AOV ({salesData.during?.orders ?? 'Belum Tersedia'})</h4><p>AOV Sebelum ({idr(beforeAov)}), AOV Saat Promo ({idr(duringAov)}), Pertumbuhan AOV ({pct(aovGrowth)}), dan Porsi Bundling ({pct(bundleShare)}) belum tersedia sebagai hasil aktual sebelum ekspor resmi TikTok Seller Center dilampirkan.</p></article></div>}
    {panel === 'lab' && <div className="bundle-lab"><p className="bundle-note">Simulasi hipotetis lokal — tidak mengubah harga katalog live dan bukan catatan laba bersih aktual. Harga satuan &amp; HPP Kremesan terisi otomatis dari pembaruan MOMACY × TikTok Shop; HPP Abon dikosongkan karena harga supplier terbaru belum tersedia.</p><div className="bundle-lab-controls"><label>Paket<select value={bundle.id} onChange={e => { const next = bundlesData.find(item => item.id === e.target.value); if (next) changeBundle(next); }}>{bundlesData.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Tier website<select value={tier} onChange={e => changeBundle(bundle,e.target.value as Tier)}><option>80g</option><option>125g</option></select></label><div className="bundle-catalog-reference">Arsip web: {idr(pricing.normalPrice)} → <b>{idr(pricing.bundlePrice)}</b></div></div><div className="bundle-lab-scroll"><table><thead><tr><th>SKU Individual</th><th>Ukuran</th><th>Harga Jual</th><th>HPP</th><th>MAP</th><th>Alokasi Indikatif</th></tr></thead><tbody>{items.map(({product}, i) => {const check = simulation.mapChecks[i]; return <tr key={product.slug}><th>{product.category === 'abon' ? 'Abon' : 'Kremesan'} {product.variantLabel}</th><td><select value={sizes[i] || ''} onChange={e => chooseSize(i,e.target.value)}><option value="">Pilih ukuran</option>{product.weightOptions.map(option => <option key={option.label} value={option.label}>{option.label} · {idr(getPortfolioTikTokPrice(product.slug, option.label) ?? option.price)}</option>)}</select></td><td><input aria-label={`${product.variantLabel} selling price`} type="number" min="0" value={prices[i] || ''} onChange={e => updateAt(setPrices,i,e.target.value)} /></td><td><input aria-label={`${product.variantLabel} HPP`} type="number" min="0" placeholder="Belum tersedia" value={hpp[i] || ''} onChange={e => updateAt(setHpp,i,e.target.value)} /></td><td><input aria-label={`${product.variantLabel} MAP`} type="number" min="0" placeholder="Belum diisi" value={map[i] || ''} onChange={e => updateAt(setMap,i,e.target.value)} /></td><td>{check?.belowInput === null ? 'Belum diverifikasi' : `${idr(check.allocated)} · ${check.belowInput ? 'Di bawah input MAP' : 'Aman ≥ MAP'}`}</td></tr>})}</tbody></table><p className="bundle-note">Alokasi ini adalah simulasi proporsional, bukan audit resmi distributor.</p><div className="bundle-input-grid">{[["Diskon %",discount,setDiscount],["Admin Platform %",fee,setFee],["Kemasan / Operasional",packaging,setPackaging],["Voucher Toko",voucher,setVoucher],["Alokasi Iklan",advertising,setAdvertising]].map(([label,value,setter]) => <label key={label as string}>{label as string}<input type="number" min="0" max={String(label).includes('%') ? 100 : undefined} placeholder="Opsional" value={value as string} onChange={e => (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)} /></label>)}</div><div className="bundle-results">{[['Total normal SKU',idr(simulation.normal)],['Harga jual simulasi',idr(simulation.finalPrice)],['Hemat pelanggan',idr(simulation.savings)],['Total HPP',idr(simulation.hpp)],['Biaya platform',idr(simulation.fees)],['Profit kontribusi (simulasi)',idr(simulation.profit)],['Margin kontribusi (simulasi)',pct(simulation.margin)],['Harga break-even',idr(simulation.breakEven)],['Diskon maks (berdasar biaya)',simulation.maxDiscount !== null && simulation.maxDiscount < 0 ? 'Melebihi biaya' : pct(simulation.maxDiscount)]].map(([label,value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div></div></div>}
    </div></div>}
  </div>;
};
