import React from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, ExternalLink } from 'lucide-react';
import type { Product } from '../../data/products';
import {
  formatPrice,
  getTikTokShopUrl,
  getWhatsAppCheckoutUrl,
  buildWhatsAppCartMessage,
} from '../../lib/utils';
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

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
}) => {
  if (!isOpen) return null;

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
  const totalPrice = items.reduce(
    (acc, item) => acc + item.unitPrice * item.quantity,
    0
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tas Belanja SobatBunda"
      className="fixed inset-0 z-50 bg-[#4A2525]/55 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FFF7E8] h-full flex flex-col justify-between shadow-2xl p-6 overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Drawer Header */}
        <div>
          <div className="flex items-center justify-between pb-4 border-b border-[#4A2525]/12">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#D9008B]" />
              <h2 className="font-display text-2xl text-[#6B1F2B]">
                Tas Pilihan Bunda ({totalItems})
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup tas belanja"
              className="w-9 h-9 rounded-full bg-[#FFFDF8] flex items-center justify-center text-[#4A2525] hover:bg-[#FCC4C4] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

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
            <div className="py-4 space-y-3">
              {items.map(({ cartItemId, product, size, unitPrice, quantity }) => {
                const lineSubtotal = unitPrice * quantity;
                return (
                  <div
                    key={cartItemId}
                    className="p-3.5 rounded-2xl bg-[#FFFDF8] border border-[#4A2525]/10 flex items-start gap-3.5"
                  >
                    <img
                      src={product.image}
                      alt={`${product.name} ${size}`}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#FFF7E8]"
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
                        className="font-display text-sm font-semibold text-[#6B1F2B] hover:underline text-left truncate block w-full cursor-pointer"
                      >
                        {product.name}
                      </button>

                      {/* Explicit Size & Unit Price Metadata */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#4A2525]/80 mt-0.5 tabular-nums">
                        <span className="font-bold text-[#052C65]">
                          Kemasan {size}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatPrice(unitPrice)} / pcs</span>
                      </div>

                      <div className="flex items-center justify-between mt-2.5 gap-2">
                        <div className="inline-flex items-center gap-2 bg-[#FFF7E8] rounded-xl px-2 py-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(cartItemId, -1)}
                            aria-label="Kurangi jumlah"
                            className="w-6 h-6 rounded-lg bg-[#FFFDF8] flex items-center justify-center text-[#4A2525] hover:bg-[#FCC4C4] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-bold tabular-nums px-1">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(cartItemId, 1)}
                            aria-label="Tambah jumlah"
                            className="w-6 h-6 rounded-lg bg-[#FFFDF8] flex items-center justify-center text-[#4A2525] hover:bg-[#BCE4F4] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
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
                            <Trash2 className="w-4 h-4" />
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

        {/* Bottom Drawer Summary & Configurable Purchase CTA */}
        {items.length > 0 && (
          <div className="pt-4 border-t border-[#4A2525]/12 space-y-3">
            <div className="space-y-1 text-xs text-[#4A2525]/75">
              {items.map((item) => (
                <div
                  key={`summary-${item.cartItemId}`}
                  className="flex items-center justify-between tabular-nums"
                >
                  <span className="truncate pr-2">
                    {item.product.variantLabel} ({item.size}) &times; {item.quantity}
                  </span>
                  <span className="font-semibold text-[#4A2525]">
                    {formatPrice(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-sm pt-2 border-t border-[#4A2525]/10">
              <span className="font-semibold text-[#4A2525]">Total Belanja</span>
              <span className="font-display text-lg font-bold text-[#6B1F2B] tabular-nums">
                {formatPrice(totalPrice)}
              </span>
            </div>

            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#6B1F2B] uppercase tracking-wider text-[11px]">
                  Pilih Tempat Checkout:
                </span>
                <span className="text-[11px] text-[#2E7D32] font-semibold bg-[#E2F7E1] px-2 py-0.5 rounded-full">
                  Gratis Ongkir min. 120rb
                </span>
              </div>

              {/* Dual Checkout Buttons: TikTok & WhatsApp */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href={getTikTokShopUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-playful w-full py-3 px-3 bg-[#111111] hover:bg-[#262626] text-white font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer group text-center"
                >
                  <TikTokIcon className="w-4 h-4 shrink-0 text-[#25F4EE]" />
                  <span>Beli di TikTok Shop</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
                </a>

                <a
                  href={getWhatsAppCheckoutUrl(
                    buildWhatsAppCartMessage(
                      items.map((i) => ({
                        name: i.product.name,
                        size: i.size,
                        quantity: i.quantity,
                        unitPrice: i.unitPrice,
                      }))
                    )
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-playful w-full py-3 px-3 bg-[#25D366] hover:bg-[#1ebd5b] text-white font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer group text-center"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>Pesan via WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
                </a>
              </div>

              <p className="text-[10.5px] text-center text-[#4A2525]/70 leading-tight">
                Pilih <strong>TikTok Shop</strong> untuk promo &amp; voucher gratis ongkir, atau <strong>WhatsApp</strong> untuk langsung terhubung dengan Bunda Care.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
