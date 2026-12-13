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
    <header className="bundle-header"><div><span className="bundle-eyebrow">SOBATBUNDA / COMMERCE STRATEGY</span><h2><span className="maskword"><span>More Value</span></span>{' '}<span className="maskword"><span>in Every Basket.</span></span></h2><p>Bundling, Discount &amp; Pricing Strategy</p></div><div className="bundle-header-actions"><button type="button" onClick={() => setPanel('evidence')}>View evidence ↗</button><button type="button" className="bundle-primary" onClick={() => setPanel('lab')}>Pricing &amp; margin lab ↗</button></div></header>
    <div className="bundle-layout"><section className="bundle-showcase" aria-label="Six website bundles"><div className="bundle-section-title"><div><span>01 / WEBSITE PRODUCT BUNDLING</span><h3>Six thoughtful combinations.</h3></div><span className="bundle-live">Available on website</span></div><div className="bundle-grid">{bundlesData.map((entry, index) => { const price = entry.pricing['80g']; const savings = price.normalPrice - price.bundlePrice; return <button type="button" className="bundle-card" key={entry.id} style={{ backgroundColor: entry.colors.cardBg }} onClick={() => openBundle(entry)} aria-label={`View ${entry.name} details`}><span className="bundle-card-no">{String(index + 1).padStart(2, '0')} / {entry.items.length} PRODUCTS</span><div className="bundle-pack-images">{resolveBundleProducts(entry).map(({product}) => <span className="bundle-photo-frame" key={product.slug}><img src={product.image} alt="" loading="lazy" /></span>)}</div><strong>{entry.name}</strong><div className="bundle-card-prices"><del>{idr(price.normalPrice)}</del><b>{idr(price.bundlePrice)}</b></div><small>Ref. savings {idr(savings)} · {pct(savings / price.normalPrice * 100)}</small></button>; })}</div><p className="bundle-reference">Website bundle tier: “80g”. Mixed bundles include abon in different sizes; see details.</p></section>
    <aside className="bundle-story"><section className="bundle-promo"><span className="bundle-overline">02 / PROMOTIONAL DIRECTION</span><h3>Two channels,<br/><em>one considered offer.</em></h3><div><b>Website bundling</b><small>Six 3-item packages · approximately 15% off the catalog bundle reference.</small><span>Available</span></div><div><b>TikTok Shop discount</b><small>Approximately 15%, previously reported by the team.</small><span>Inactive · awaiting reactivation</span></div></section><section className="bundle-impact"><span className="bundle-overline">03 / AOV &amp; BUSINESS IMPACT</span><h3>Potential, awaiting proof.</h3><div className="bundle-aov"><span>Orders <b>{salesData.during?.orders ?? '—'}</b></span><span>AOV before <b>{idr(beforeAov)}</b></span><span>AOV during <b>{idr(duringAov)}</b></span><span>AOV growth <b>{pct(aovGrowth)}</b></span><span>Bundle share <b>{pct(bundleShare)}</b></span></div><p>Awaiting comparable Seller Center sales data.</p><p className="bundle-goals">Objectives: encourage multi-item purchases, increase potential basket value, simplify discovery, broaden cross-SKU exposure, and protect margins.</p></section></aside></div>
    <footer className="bundle-footer">Catalog prices are current source references · Sales outcomes and supplier terms await verification</footer>
    {panel && <div className="bundle-backdrop" onClick={() => setPanel(null)} onKeyDown={event => { event.stopPropagation(); if (event.key === 'Escape') setPanel(null); }}><div ref={panelRef} tabIndex={-1} className={`bundle-dialog ${panel === 'lab' ? 'bundle-dialog-wide' : ''}`} role="dialog" aria-modal="true" aria-label={panel === 'lab' ? 'Pricing and margin simulator' : panel === 'detail' ? 'Bundle details' : 'Execution evidence'} onClick={event => event.stopPropagation()}><header className="bundle-dialog-head"><div><span className="bundle-overline">{panel === 'lab' ? 'HYPOTHETICAL SIMULATION' : panel === 'detail' ? 'STOREFRONT BUNDLE' : 'IMPLEMENTATION EVIDENCE'}</span><h3>{panel === 'lab' ? 'Pricing & margin lab' : panel === 'detail' ? bundle.name : 'Proof, with context.'}</h3></div><button type="button" className="bundle-close" aria-label="Close panel" onClick={() => setPanel(null)}>×</button></header>
    {panel === 'detail' && <><div className="bundle-tier"><span>Website bundle tier</span>{(['80g','125g'] as const).map(t => <button type="button" key={t} aria-pressed={tier === t} onClick={() => changeBundle(bundle,t)}>{t}</button>)}</div><div className="bundle-detail-items">{items.map(({product}) => <article key={product.slug}><img src={product.image} alt={product.name}/><div><b>{product.category === 'abon' ? 'Abon' : 'Kremesan'} {product.variantLabel}</b>{product.weightOptions.map(option => <small key={option.label}>{option.label} · {idr(option.price)}</small>)}</div></article>)}</div><div className="bundle-detail-summary"><span>Catalog normal <del>{idr(pricing.normalPrice)}</del></span><span>Bundle price <b>{idr(pricing.bundlePrice)}</b></span><span>Savings vs catalog reference <b>{idr(pricing.normalPrice - pricing.bundlePrice)} / {pct((pricing.normalPrice - pricing.bundlePrice) / pricing.normalPrice * 100)}</b></span></div><p className="bundle-note">Website tier names are catalog labels. Abon is sold in 50g / 100g; the catalog does not specify how those sizes map to bundle tiers. Individual SKU prices can differ from the bundle’s normal-price reference.</p><button type="button" className="bundle-primary" onClick={() => setPanel('lab')}>Explore pricing assumptions →</button></>}
    {panel === 'evidence' && <div className="bundle-evidence"><article><span className="bundle-evidence-tag">AVAILABLE ON WEBSITE</span><h4>Website bundle collection</h4><p>The six cards on this slide reuse the storefront’s actual bundle records, product photos, and listed prices.</p><div className="bundle-evidence-images">{bundlesData.slice(0,3).map(entry => <img key={entry.id} src={resolveBundleProducts(entry)[0]?.product.image} alt="" />)}</div></article><article><span className="bundle-evidence-tag pending">AWAITING EVIDENCE</span><h4>TikTok Shop discount</h4><p>Team-reported prior discount of approximately 15%; currently inactive. Actual Seller Center screenshots have not been supplied.</p></article></div>}
    {panel === 'lab' && <div className="bundle-lab"><p className="bundle-note">Simulation only; edits stay in this browser and never change catalog prices. Select each SKU’s actual size. MAP compliance is not verified without the supplier’s allocation policy.</p><div className="bundle-lab-controls"><label>Bundle<select value={bundle.id} onChange={e => { const next = bundlesData.find(item => item.id === e.target.value); if (next) changeBundle(next); }}>{bundlesData.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Website tier<select value={tier} onChange={e => changeBundle(bundle,e.target.value as Tier)}><option>80g</option><option>125g</option></select></label><div className="bundle-catalog-reference">Actual catalog: {idr(pricing.normalPrice)} → <b>{idr(pricing.bundlePrice)}</b></div></div><div className="bundle-lab-scroll"><table><thead><tr><th>Individual SKU</th><th>Pack size</th><th>Selling price</th><th>HPP</th><th>MAP</th><th>Indicative allocation</th></tr></thead><tbody>{items.map(({product}, i) => {const check = simulation.mapChecks[i]; return <tr key={product.slug}><th>{product.category === 'abon' ? 'Abon' : 'Kremesan'} {product.variantLabel}</th><td><select value={sizes[i] || ''} onChange={e => chooseSize(i,e.target.value)}><option value="">Choose size</option>{product.weightOptions.map(option => <option key={option.label} value={option.label}>{option.label} · {idr(option.price)}</option>)}</select></td><td><input aria-label={`${product.variantLabel} selling price`} type="number" min="0" value={prices[i] || ''} onChange={e => updateAt(setPrices,i,e.target.value)} /></td><td><input aria-label={`${product.variantLabel} HPP`} type="number" min="0" placeholder="Not verified" value={hpp[i] || ''} onChange={e => updateAt(setHpp,i,e.target.value)} /></td><td><input aria-label={`${product.variantLabel} MAP`} type="number" min="0" placeholder="Not verified" value={map[i] || ''} onChange={e => updateAt(setMap,i,e.target.value)} /></td><td>{check?.belowInput === null ? 'Not verified' : `${idr(check.allocated)} · ${check.belowInput ? 'Below input MAP' : 'At/above input MAP'}`}</td></tr>})}</tbody></table><p className="bundle-note">Allocation shown is a proportional simulation, not a supplier-approved MAP test. Individual compliance remains not verified.</p><div className="bundle-input-grid">{[["Discount %",discount,setDiscount],["Marketplace fee %",fee,setFee],["Packaging / costs",packaging,setPackaging],["Seller voucher",voucher,setVoucher],["Ad allocation",advertising,setAdvertising]].map(([label,value,setter]) => <label key={label as string}>{label as string}<input type="number" min="0" max={String(label).includes('%') ? 100 : undefined} placeholder="Not verified" value={value as string} onChange={e => (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)} /></label>)}</div><div className="bundle-results">{[['SKU normal',idr(simulation.normal)],['Simulated selling price',idr(simulation.finalPrice)],['Customer savings',idr(simulation.savings)],['Total HPP',idr(simulation.hpp)],['Marketplace fees',idr(simulation.fees)],['Contribution profit',idr(simulation.profit)],['Contribution margin',pct(simulation.margin)],['Break-even price',idr(simulation.breakEven)],['Max discount · cost only',simulation.maxDiscount !== null && simulation.maxDiscount < 0 ? 'No break-even discount' : pct(simulation.maxDiscount)]].map(([label,value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div><p className="bundle-note">Break-even includes HPP, fees and all entered fixed costs. Maximum discount is cost-based only and excludes unverified MAP constraints. Fee is applied to simulated selling price; voucher and ad inputs are seller-funded fixed costs per bundle.</p></div></div>}
    </div></div>}
  </div>;
};
