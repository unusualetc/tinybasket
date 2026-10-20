import React, { useState } from 'react';
import { X, Calculator, Plus, CheckCircle2, ShoppingBag, ArrowRight } from 'lucide-react';
import { getAllProducts } from '../../lib/products';
import type { Product } from '../../data/products';
import { formatPrice } from '../../lib/utils';
import { Doodle } from './Doodle';

interface NutritionCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, quantity?: number, size?: string) => void;
  onNavigate: (href: string) => void;
}

interface BaseMenu {
  id: string;
  name: string;
  desc: string;
  baseCalories: number;
  baseProtein: number; // in grams
}

const BASE_MENUS: BaseMenu[] = [
  { id: 'bubur-beras', name: 'Bubur Beras Putih', desc: 'Menu dasar karbohidrat lembut', baseCalories: 60, baseProtein: 1.2 },
  { id: 'nasi-tim', name: 'Nasi Tim Lembek', desc: 'Untuk si kecil yang mulai naik tekstur', baseCalories: 95, baseProtein: 2.1 },
  { id: 'mashed-potato', name: 'Puree Kentang & Wortel', desc: 'Tekstur lembut kaya vitamin A', baseCalories: 75, baseProtein: 1.5 },
  { id: 'oatmeal', name: 'Bubur Oat Bayi', desc: 'Tinggi serat beta-glukan', baseCalories: 80, baseProtein: 2.4 },
];

export const NutritionCalculatorModal: React.FC<NutritionCalculatorModalProps> = ({
  isOpen,
  onClose,
  onAddToCart,
  onNavigate,
}) => {
  const [selectedAge, setSelectedAge] = useState<'6-8m' | '9-11m' | '12m+'>('9-11m');
  const [selectedMenuId, setSelectedMenuId] = useState<string>('bubur-beras');
  const [selectedProductSlug, setSelectedProductSlug] = useState<string>('kremesan-ikan-kembung');
  const [portion, setPortion] = useState<number>(10); // grams: 5, 10, 15
  const [added, setAdded] = useState(false);

  if (!isOpen) return null;

  const allProducts = getAllProducts();
  const selectedProduct = allProducts.find((p) => p.slug === selectedProductSlug) || allProducts[0];
  const selectedMenu = BASE_MENUS.find((m) => m.id === selectedMenuId) || BASE_MENUS[0];

  // Daily Recommended Dietary Allowance (AKG Kemenkes/IDAI approx)
  const akgMap = {
    '6-8m': { protein: 15, iron: 11, calcium: 260, omega3: 500 },
    '9-11m': { protein: 18, iron: 11, calcium: 270, omega3: 700 },
    '12m+': { protein: 20, iron: 7, calcium: 650, omega3: 700 },
  };
  const targetAkg = akgMap[selectedAge];

  // Nutritional values per 100g of the specific Teman Mama product
  const getProductNutrition = (slug: string) => {
    switch (slug) {
      case 'kremesan-hati-ayam':
        return { proteinPer100g: 28, ironPer100g: 14, calciumPer100g: 45, omega3Per100g: 120, keyHighlight: 'Sangat Tinggi Zat Besi (Fe) Heme' };
      case 'kremesan-teri-nasi':
        return { proteinPer100g: 32, ironPer100g: 4, calciumPer100g: 950, omega3Per100g: 480, keyHighlight: 'Juara Kalsium Alami untuk Tulang & Gigi' };
      case 'kremesan-ikan-kembung':
        return { proteinPer100g: 26, ironPer100g: 3.5, calciumPer100g: 120, omega3Per100g: 1850, keyHighlight: 'Kandungan Omega-3 & DHA Alami Tertinggi' };
      case 'kremesan-daging-sapi':
        return { proteinPer100g: 30, ironPer100g: 5.8, calciumPer100g: 60, omega3Per100g: 150, keyHighlight: 'Padat Kalori & Protein Booster BB' };
      case 'kremesan-otak-sapi':
        return { proteinPer100g: 22, ironPer100g: 3.2, calciumPer100g: 50, omega3Per100g: 980, keyHighlight: 'Kaya Fosfolipid & Asam Lemak Otak' };
      case 'kremesan-ikan-gabus':
        return { proteinPer100g: 34, ironPer100g: 3.0, calciumPer100g: 90, omega3Per100g: 320, keyHighlight: 'Kaya Albumin untuk Imunitas' };
      case 'abon-ayam':
        return { proteinPer100g: 35, ironPer100g: 4.2, calciumPer100g: 40, omega3Per100g: 90, keyHighlight: 'Protein Ekstra Halus Mudah Cerna' };
      case 'abon-ikan-lele':
        return { proteinPer100g: 31, ironPer100g: 3.8, calciumPer100g: 80, omega3Per100g: 420, keyHighlight: 'Serat Lembut Kaya Lemak Sehat' };
      default:
        return { proteinPer100g: 26, ironPer100g: 3.0, calciumPer100g: 80, omega3Per100g: 350, keyHighlight: 'Protein Hewani Berkualitas' };
    }
  };

  const currentNutr = getProductNutrition(selectedProduct.slug);
  const factor = portion / 100;

  // Added by Teman Mama
  const addedProtein = currentNutr.proteinPer100g * factor;
  const addedIron = currentNutr.ironPer100g * factor;
  const addedCalcium = currentNutr.calciumPer100g * factor;
  const addedOmega3 = currentNutr.omega3Per100g * factor;

  // Total protein in this meal bowl
  const totalMealProtein = selectedMenu.baseProtein + addedProtein;

  // Percentage of daily needs fulfilled by this single topping portion
  const pctProtein = Math.min(100, Math.round((addedProtein / targetAkg.protein) * 100));
  const pctIron = Math.min(100, Math.round((addedIron / targetAkg.iron) * 100));
  const pctCalcium = Math.min(100, Math.round((addedCalcium / targetAkg.calcium) * 100));
  const pctOmega3 = Math.min(100, Math.round((addedOmega3 / targetAkg.omega3) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kalkulator Nutrisi MPASI Teman Mama"
      className="fixed inset-0 z-50 bg-[#4A2525]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#FFFDF8] rounded-3xl shadow-2xl border-2 border-[#6B1F2B]/15 overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#FFF7E8] px-6 py-4 border-b border-[#4A2525]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#BCE4F4] flex items-center justify-center text-[#052C65]">
              <Calculator className="w-5 h-5 text-[#052C65]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#6B1F2B] leading-tight">
                Kalkulator Nutrisi Mangkuk MPASI
              </h2>
              <p className="text-xs text-[#4A2525]/75">
                Hitung tambahan gizi harian si kecil dari taburan Teman Mama
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kalkulator"
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#4A2525] hover:bg-[#FCC4C4] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
          {/* Controls Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Age Picker */}
            <div>
              <label className="block text-xs font-bold text-[#6B1F2B] mb-1.5 uppercase tracking-wider">
                1. Usia Si Kecil
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-[#FFF7E8] p-1.5 rounded-2xl border border-[#4A2525]/10">
                {[
                  { id: '6-8m', label: '6-8M' },
                  { id: '9-11m', label: '9-11M' },
                  { id: '12m+', label: '12M+' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedAge(item.id as any)}
                    className={`py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      selectedAge === item.id
                        ? 'bg-[#6B1F2B] text-white shadow-xs'
                        : 'text-[#4A2525] hover:bg-white/80'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Base Food Picker */}
            <div>
              <label className="block text-xs font-bold text-[#6B1F2B] mb-1.5 uppercase tracking-wider">
                2. Menu Dasar
              </label>
              <select
                value={selectedMenuId}
                onChange={(e) => setSelectedMenuId(e.target.value)}
                className="w-full py-2 px-3 bg-white border border-[#4A2525]/15 rounded-2xl text-xs font-semibold text-[#4A2525] focus:outline-[#D9008B]"
              >
                {BASE_MENUS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Portion Picker */}
            <div>
              <label className="block text-xs font-bold text-[#6B1F2B] mb-1.5 uppercase tracking-wider">
                3. Porsi Taburan
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-[#FFF7E8] p-1.5 rounded-2xl border border-[#4A2525]/10">
                {[
                  { grams: 5, label: '1/2 sdm (5g)' },
                  { grams: 10, label: '1 sdm (10g)' },
                  { grams: 15, label: '1.5 sdm (15g)' },
                ].map((p) => (
                  <button
                    key={p.grams}
                    type="button"
                    onClick={() => setPortion(p.grams)}
                    className={`py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                      portion === p.grams
                        ? 'bg-[#D9008B] text-white shadow-xs'
                        : 'text-[#4A2525] hover:bg-white/80'
                    }`}
                  >
                    {p.grams}g
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Product Variant Selector */}
          <div>
            <label className="block text-xs font-bold text-[#6B1F2B] mb-2 uppercase tracking-wider">
              Pilih Varian Taburan Teman Mama:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {allProducts.slice(0, 8).map((prod) => (
                <button
                  key={prod.slug}
                  type="button"
                  onClick={() => {
                    setSelectedProductSlug(prod.slug);
                    setAdded(false);
                  }}
                  className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                    selectedProductSlug === prod.slug
                      ? 'border-[#D9008B] bg-[#FFF7E8] shadow-xs'
                      : 'border-[#4A2525]/10 bg-white hover:border-[#6B1F2B]/30'
                  }`}
                >
                  <img
                    src={prod.image}
                    alt={prod.name}
                    className="w-9 h-9 rounded-xl object-cover shrink-0 bg-[#FFF7E8]"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#6B1F2B] truncate leading-tight">
                      {prod.variantLabel}
                    </p>
                    <span className="text-[10px] text-[#4A2525]/70 block truncate">
                      {prod.category === 'abon' ? 'Abon Bayi' : 'Kremesan'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Simulation Output Card */}
          <div className="bg-[#FFF7E8] rounded-3xl p-5 border border-[#4A2525]/12 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#4A2525]/10 pb-3">
              <div>
                <span className="text-[10px] font-bold text-[#D9008B] uppercase tracking-wider">
                  Hasil Simulasi Mangkuk Makan
                </span>
                <h3 className="font-display text-base font-bold text-[#6B1F2B]">
                  {selectedMenu.name} + {portion}g {selectedProduct.name}
                </h3>
              </div>
              <div className="px-3 py-1 rounded-full bg-[#E2F7E1] text-[#2E7D32] text-xs font-bold">
                {currentNutr.keyHighlight}
              </div>
            </div>

            {/* Nutrition Gauges Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Protein */}
              <div className="bg-white p-3 rounded-2xl border border-[#4A2525]/8 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#4A2525]/75 font-semibold">Protein</span>
                  <span className="font-bold text-[#6B1F2B] tabular-nums">+{addedProtein.toFixed(1)}g</span>
                </div>
                <div className="w-full bg-[#FFF7E8] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#6B1F2B] h-full rounded-full transition-all duration-300" style={{ width: `${pctProtein}%` }} />
                </div>
                <p className="text-[10px] text-[#4A2525]/70 text-right">{pctProtein}% AKG harian</p>
              </div>

              {/* Iron */}
              <div className="bg-white p-3 rounded-2xl border border-[#4A2525]/8 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#4A2525]/75 font-semibold">Zat Besi (Fe)</span>
                  <span className="font-bold text-[#D9008B] tabular-nums">+{addedIron.toFixed(1)}mg</span>
                </div>
                <div className="w-full bg-[#FFF7E8] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#D9008B] h-full rounded-full transition-all duration-300" style={{ width: `${pctIron}%` }} />
                </div>
                <p className="text-[10px] text-[#4A2525]/70 text-right">{pctIron}% AKG harian</p>
              </div>

              {/* Calcium */}
              <div className="bg-white p-3 rounded-2xl border border-[#4A2525]/8 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#4A2525]/75 font-semibold">Kalsium</span>
                  <span className="font-bold text-[#052C65] tabular-nums">+{Math.round(addedCalcium)}mg</span>
                </div>
                <div className="w-full bg-[#FFF7E8] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#052C65] h-full rounded-full transition-all duration-300" style={{ width: `${pctCalcium}%` }} />
                </div>
                <p className="text-[10px] text-[#4A2525]/70 text-right">{pctCalcium}% AKG harian</p>
              </div>

              {/* Omega-3 */}
              <div className="bg-white p-3 rounded-2xl border border-[#4A2525]/8 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#4A2525]/75 font-semibold">Omega-3</span>
                  <span className="font-bold text-[#FF8A00] tabular-nums">+{Math.round(addedOmega3)}mg</span>
                </div>
                <div className="w-full bg-[#FFF7E8] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#FF8A00] h-full rounded-full transition-all duration-300" style={{ width: `${pctOmega3}%` }} />
                </div>
                <p className="text-[10px] text-[#4A2525]/70 text-right">{pctOmega3}% AKG harian</p>
              </div>
            </div>

            {/* Note & Action */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <p className="text-xs text-[#4A2525]/80 leading-snug">
                Total protein per sajian: <strong>{totalMealProtein.toFixed(1)}g</strong>. Sesuai anjuran IDAI, konsumsi protein hewani di setiap jadwal makan utama efektif mencegah stunting.
              </p>

              <button
                type="button"
                onClick={() => {
                  onAddToCart(selectedProduct, 1, '80g');
                  setAdded(true);
                }}
                className={`py-2 px-4 rounded-xl font-display text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                  added ? 'bg-[#25D366] text-white' : 'bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525]'
                }`}
              >
                {added ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Sudah Masuk Tas!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Beli Varian Ini ({formatPrice(selectedProduct.price)})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
