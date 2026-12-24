import React, { useState } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, ExternalLink, Sparkles, MapPin, CheckCircle2 } from 'lucide-react';
import type { Product } from '../../data/products';
import {
  formatPrice,
  getTikTokShopUrl,
  getWhatsAppCheckoutUrl,
} from '../../lib/utils';
import { trackCheckout } from '../../lib/analytics';
import { siteConfig } from '../../data/siteConfig';
import { Doodle } from './Doodle';
import { TikTokIcon, WhatsAppIcon } from './Icons';

export interface CartItem {
  cartItemId: string;
  product: Product;
  size: '80g' | '125g' | '50g' | '100g' | string;
  unitPrice: number;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onNavigate: (href: string) => void;
}

const FREE_SHIPPING_THRESHOLD = 120000;

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
}) => {
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [mamaName, setMamaName] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [specialNote, setSpecialNote] = useState('');

  if (!isOpen) return null;

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
  const totalPrice = items.reduce(
    (acc, item) => acc + item.unitPrice * item.quantity,
    0
  );

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - totalPrice);
  const freeShippingProgress = Math.min(100, (totalPrice / FREE_SHIPPING_THRESHOLD) * 100);

  const buildStructuredWhatsAppMessage = () => {
    const itemsList = items
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.product.name} (${item.size}) x${item.quantity} = ${formatPrice(
            item.unitPrice * item.quantity
          )}`
      )
      .join('\n');

    let text = `Halo Bunda Care SobatBunda, saya ingin memesan dari website:\n\n*Rincian Pesanan:*\n${itemsList}\n\n*Total Belanja:* ${formatPrice(
      totalPrice
    )}`;

    if (totalPrice >= FREE_SHIPPING_THRESHOLD) {
      text += `\n*(Memenuhi syarat Promo Gratis Ongkir)*`;
    }

    if (mamaName.trim() || destinationCity.trim()) {
      text += `\n\n*Data Pemesan:*\n- Nama: ${mamaName.trim() || '-'}\n- Kota/Kecamatan Tujuan: ${destinationCity.trim() || '-'}`;
    }

    if (specialNote.trim()) {
      text += `\n- Catatan Khusus: ${specialNote.trim()}`;
    }

    text += `\n\nMohon info ketersediaan stok & proses pengirimannya ya Bunda. Terima kasih!`;
    return encodeURIComponent(text);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tas Belanja SobatBunda"
      className="fixed inset-0 z-50 bg-[#4A2525]/55 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFF7E8] h-full flex flex-col justify-between shadow-2xl p-5 sm:p-6 overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Drawer Header */}
        <div>
          <div className="flex items-center justify-between pb-3.5 border-b border-[#4A2525]/12">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#D9008B]" />
              <h2 className="font-display text-xl sm:text-2xl text-[#6B1F2B]">
                Tas Pilihan Bunda ({totalItems})
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup tas belanja"
              className="w-8 h-8 rounded-full bg-[#FFFDF8] flex items-center justify-center text-[#4A2525] hover:bg-[#FCC4C4] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Free Shipping Progress Meter */}
          {items.length > 0 && (
            <div className="mt-3 p-3 rounded-2xl bg-white border border-[#4A2525]/10 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                {remainingForFreeShipping > 0 ? (
                  <span className="text-[#4A2525] font-medium">
                    Tambah <strong className="text-[#D9008B]">{formatPrice(remainingForFreeShipping)}</strong> lagi untuk <strong>Gratis Ongkir!</strong>
                  </span>
                ) : (
                  <span className="text-[#2E7D32] font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Hore! Belanjaan Bunda dapat Gratis Ongkir!</span>
                  </span>
                )}
                <span className="text-[11px] font-bold text-[#6B1F2B] tabular-nums">
                  {Math.round(freeShippingProgress)}%
                </span>
              </div>
              <div className="w-full bg-[#FFF7E8] h-2 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-[#FFD84D] to-[#25D366]"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Empty State */}
          {items.length === 0 ? (
            <div className="py-16 text-center px-4">
              <Doodle name="bowl" size={64} className="mx-auto mb-4" />
              <p className="font-display text-xl text-[#6B1F2B] mb-2">
                Tas Bunda masih kosong
              </p>
              <p className="text-sm text-[#4A2525]/75 mb-6 leading-relaxed">
                Yuk, pilih varian Kremesan Bayi atau Abon SobatBunda dengan ukuran kemasan yang pas untuk menemani waktu makan si kecil.
              </p>
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('/shop');
                  }}
                  className="btn-playful px-6 py-3 bg-[#FFD84D] hover:bg-[#FF8A00] hover:text-white text-[#4A2525] text-sm font-bold cursor-pointer"
                >
                  Jelajahi 12 Produk
                </button>
                <a
                  href={getTikTokShopUrl()}
                  data-sb-shop-link=""
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111111] hover:text-[#D9008B] hover:underline"
                >
                  <TikTokIcon className="w-3.5 h-3.5" />
                  <span>Kunjungi Toko TikTok SobatBunda ↗</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="py-3.5 space-y-2.5">
              {items.map(({ cartItemId, product, size, unitPrice, quantity }) => {
                const lineSubtotal = unitPrice * quantity;
                return (
                  <div
                    key={cartItemId}
                    className="p-3 rounded-2xl bg-[#FFFDF8] border border-[#4A2525]/10 flex items-start gap-3"
                  >
                    <img
                      src={product.image}
                      alt={`${product.name} ${size}`}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#FFF7E8]"
                    />
                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (product.slug.startsWith('paket-')) {
                            onNavigate('/shop/paket');
                          } else {
                            onNavigate(`/product/${product.slug}`);
                          }
                        }}
                        className="font-display text-xs sm:text-sm font-semibold text-[#6B1F2B] hover:underline text-left truncate block w-full cursor-pointer"
                      >
                        {product.name}
                      </button>

                      {/* Explicit Size & Unit Price Metadata */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#4A2525]/80 mt-0.5 tabular-nums">
                        <span className="font-bold text-[#052C65]">
                          Kemasan {size}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatPrice(unitPrice)} / pcs</span>
                      </div>

                      <div className="flex items-center justify-between mt-2 gap-2">
                        <div className="inline-flex items-center gap-2 bg-[#FFF7E8] rounded-xl px-2 py-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(cartItemId, -1)}
                            aria-label="Kurangi jumlah"
                            className="w-5 h-5 rounded-lg bg-[#FFFDF8] flex items-center justify-center text-[#4A2525] hover:bg-[#FCC4C4] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold tabular-nums px-1">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(cartItemId, 1)}
                            aria-label="Tambah jumlah"
                            className="w-5 h-5 rounded-lg bg-[#FFFDF8] flex items-center justify-center text-[#4A2525] hover:bg-[#BCE4F4] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-display text-xs sm:text-sm font-bold text-[#6B1F2B] tabular-nums">
                            {formatPrice(lineSubtotal)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(cartItemId)}
                            aria-label={`Hapus ${product.name} (${size})`}
                            className="text-[#4A2525]/50 hover:text-[#E94B35] p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Drawer Summary & Checkout CTAs */}
        {items.length > 0 && (
          <div className="pt-3 border-t border-[#4A2525]/12 space-y-3">
            {/* Quick Order Accordion */}
            <div className="bg-white rounded-2xl p-3 border border-[#4A2525]/10 space-y-2">
              <button
                type="button"
                onClick={() => setShowOrderForm(!showOrderForm)}
                className="w-full flex items-center justify-between text-xs font-bold text-[#6B1F2B] cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#D9008B]" />
                  <span>{showOrderForm ? 'Sembunyikan Form Alamat' : '+ Isi Alamat untuk Format WA Otomatis'}</span>
                </span>
                <span className="text-[10px] text-[#D9008B] underline">
                  {showOrderForm ? 'Tutup' : 'Buka'}
                </span>
              </button>

              {showOrderForm && (
                <div className="space-y-2 pt-1 animate-in fade-in duration-200">
                  <input
                    type="text"
                    value={mamaName}
                    onChange={(e) => setMamaName(e.target.value)}
                    placeholder="Nama Bunda (misal: Bunda Clarissa)"
                    className="w-full py-1.5 px-3 bg-[#FFF7E8] border border-[#4A2525]/12 rounded-xl text-xs text-[#4A2525]"
                  />
                  <input
                    type="text"
                    value={destinationCity}
                    onChange={(e) => setDestinationCity(e.target.value)}
                    placeholder="Kota / Kecamatan Tujuan (misal: Coblong, Bandung)"
                    className="w-full py-1.5 px-3 bg-[#FFF7E8] border border-[#4A2525]/12 rounded-xl text-xs text-[#4A2525]"
                  />
                  <input
                    type="text"
                    value={specialNote}
                    onChange={(e) => setSpecialNote(e.target.value)}
                    placeholder="Catatan tambahan (opsional)"
                    className="w-full py-1.5 px-3 bg-[#FFF7E8] border border-[#4A2525]/12 rounded-xl text-xs text-[#4A2525]"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-sm pt-1 border-t border-[#4A2525]/10">
              <span className="font-semibold text-[#4A2525]">Total Belanja</span>
              <span className="font-display text-lg font-bold text-[#6B1F2B] tabular-nums">
                {formatPrice(totalPrice)}
              </span>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href={getTikTokShopUrl()}
                  data-sb-checkout=""
                  onClick={() => trackCheckout('tiktok', items, 'cart')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-playful w-full py-2.5 px-3 bg-[#111111] hover:bg-[#262626] text-white font-display text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer group text-center"
                >
                  <TikTokIcon className="w-3.5 h-3.5 shrink-0 text-[#25F4EE]" />
                  <span>Beli di TikTok Shop</span>
                  <ExternalLink className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                </a>

                <a
                  href={getWhatsAppCheckoutUrl(buildStructuredWhatsAppMessage())}
                  data-sb-checkout=""
                  onClick={() => trackCheckout('whatsapp', items, 'cart')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-playful w-full py-2.5 px-3 bg-[#25D366] hover:bg-[#1ebd5b] text-white font-display text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer group text-center"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Pesan via WhatsApp</span>
                  <ExternalLink className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                </a>
              </div>

              <p className="text-[10px] text-center text-[#4A2525]/70 leading-tight">
                Pilih <strong>TikTok Shop</strong> untuk voucher belanja gratis ongkir, atau <strong>WhatsApp</strong> untuk langsung dilayani Bunda Care.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
