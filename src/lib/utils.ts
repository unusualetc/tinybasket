import { siteConfig } from '../data/siteConfig';
import type { Product } from '../data/products';

/**
 * Formats an Indonesian Rupiah price or returns a transparent editable label
 * when price is 0 (placeholder state).
 */
export function formatPrice(price: number): string {
  if (!price || price <= 0) {
    return '[Harga — Editable]';
  }
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

/**
 * Formats an ISO date string into warm Indonesian editorial format.
 */
export function formatDateID(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return dateStr;
  }
}

/**
 * Resolves the purchase link or fallback CTA target for a product based on centralized purchaseSettings.
 */
export function resolveProductPurchaseAction(product: Product, quantity = 1): {
  href: string;
  label: string;
  isExternal: boolean;
} {
  if (product.purchaseUrl && product.purchaseUrl.trim().length > 0) {
    return {
      href: product.purchaseUrl,
      label: 'Beli Produk Ini',
      isExternal: true,
    };
  }

  const { mode, defaultPurchaseUrl, whatsappNumber, whatsappMessageTemplate, fallbackCtaLabel } =
    siteConfig.purchaseSettings;

  if (mode === 'external' && defaultPurchaseUrl) {
    return {
      href: defaultPurchaseUrl,
      label: 'Beli Sekarang',
      isExternal: true,
    };
  }

  if (mode === 'whatsapp' && whatsappNumber) {
    const cleanPhone = whatsappNumber.replace(/[^0-9]/g, '');
    const message = encodeURIComponent(
      `${whatsappMessageTemplate}${product.name} (${quantity} pcs)`
    );
    return {
      href: `https://wa.me/${cleanPhone}?text=${message}`,
      label: 'Pesan via WhatsApp',
      isExternal: true,
    };
  }

  return {
    href: `/kontak?produk=${encodeURIComponent(product.slug)}&qty=${quantity}`,
    label: fallbackCtaLabel,
    isExternal: false,
  };
}
