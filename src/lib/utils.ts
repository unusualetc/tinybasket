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
 * Resolves the TikTok Shop URL (from product-specific URL, env variable, purchaseSettings, or social links).
 */
export function getTikTokShopUrl(product?: Product): string {
  if (product?.purchaseUrl && product.purchaseUrl.trim().length > 0) {
    return product.purchaseUrl;
  }
  const envUrl =
    typeof import.meta !== 'undefined' &&
    (import.meta.env?.VITE_TIKTOK_SHOP_URL ||
      import.meta.env?.VITE_PUBLIC_TIKTOK_URL ||
      import.meta.env?.PUBLIC_TIKTOK_URL);

  return (
    envUrl ||
    siteConfig.purchaseSettings.tiktokShopUrl ||
    siteConfig.socialLinks.tiktok ||
    'https://www.tiktok.com/@sobatbunda.ofc'
  );
}

/**
 * Builds a polite, pre-formatted WhatsApp message for multiple cart items.
 */
export function buildWhatsAppCartMessage(
  items: Array<{
    name: string;
    size: string;
    quantity: number;
    unitPrice: number;
  }>
): string {
  const totalPrice = items.reduce(
    (acc, item) => acc + item.unitPrice * item.quantity,
    0
  );
  const itemsList = items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.size}) x${item.quantity} = ${formatPrice(
          item.unitPrice * item.quantity
        )}`
    )
    .join('\n');

  const text = `Halo Bunda Care SobatBunda, saya ingin memesan dari website:\n\nRincian Pesanan:\n${itemsList}\n\nTotal Belanja: ${formatPrice(
    totalPrice
  )}\n\nMohon info ketersediaan stok & ongkir ke alamat saya ya Bunda. Terima kasih!`;

  return encodeURIComponent(text);
}

/**
 * Builds a polite, pre-formatted WhatsApp message for a single product.
 */
export function buildWhatsAppSingleProductMessage(
  productName: string,
  quantity = 1,
  size?: string,
  unitPrice?: number
): string {
  const sizeText = size ? ` (Kemasan ${size})` : '';
  const priceText = unitPrice ? ` @ ${formatPrice(unitPrice)}` : '';
  const totalText = unitPrice ? ` = ${formatPrice(unitPrice * quantity)}` : '';

  const text = `Halo Bunda Care SobatBunda, saya ingin memesan produk:\n- ${productName}${sizeText}${priceText} x${quantity}${totalText}\n\nMohon info ketersediaan stok & ongkir ke alamat saya ya Bunda. Terima kasih!`;

  return encodeURIComponent(text);
}

/**
 * Resolves WhatsApp direct link with optional prefilled message.
 */
export function getWhatsAppCheckoutUrl(message?: string): string {
  const envPhone =
    typeof import.meta !== 'undefined' &&
    (import.meta.env?.VITE_WHATSAPP_NUMBER ||
      import.meta.env?.VITE_PUBLIC_WHATSAPP_NUMBER ||
      import.meta.env?.PUBLIC_WHATSAPP_NUMBER);

  const phone = envPhone || siteConfig.purchaseSettings.whatsappNumber || '6287868099797';
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  if (!message) {
    return `https://wa.me/${cleanPhone}`;
  }
  return `https://wa.me/${cleanPhone}?text=${message}`;
}

/**
 * Convenience helper to get direct WhatsApp URL for a single product.
 */
export function getWhatsAppSingleProductUrl(
  productName: string,
  quantity = 1,
  size?: string,
  unitPrice?: number
): string {
  const encoded = buildWhatsAppSingleProductMessage(productName, quantity, size, unitPrice);
  return getWhatsAppCheckoutUrl(encoded);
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
      label: 'Beli di TikTok Shop',
      isExternal: true,
    };
  }

  const { mode, defaultPurchaseUrl, whatsappNumber, fallbackCtaLabel } =
    siteConfig.purchaseSettings;

  if (mode === 'external' && defaultPurchaseUrl) {
    return {
      href: defaultPurchaseUrl,
      label: 'Beli Sekarang',
      isExternal: true,
    };
  }

  if ((mode === 'whatsapp' || mode === 'dual') && whatsappNumber) {
    const encoded = buildWhatsAppSingleProductMessage(
      product.name,
      quantity,
      product.weight,
      product.price
    );
    return {
      href: getWhatsAppCheckoutUrl(encoded),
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

