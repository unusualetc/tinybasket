/** Hypothetical, client-only inputs. Missing costs and MAP values are never assumed to be zero. */
export interface PricingInputs {
  sellingPrices: (number | null)[];
  hpp: (number | null)[];
  map: (number | null)[];
  discountPercent: number | null;
  feePercent: number | null;
  packaging: number | null;
  voucher: number | null;
  advertising: number | null;
}

export function priceForExactPack(options: { label: string; price: number }[], label: string): number | null {
  return options.find(option => option.label === label)?.price ?? null;
}

export function calculateBundleSimulation(input: PricingInputs) {
  const valid = (n: number | null): n is number => n !== null && Number.isFinite(n) && n >= 0;
  const complete = (values: (number | null)[]) => values.length > 0 && values.every(valid);
  const total = (values: (number | null)[]) => complete(values) ? values.reduce<number>((sum, n) => sum + (n ?? 0), 0) : null;
  const normal = total(input.sellingPrices);
  const hpp = total(input.hpp);
  const discount = valid(input.discountPercent) && input.discountPercent <= 100 ? input.discountPercent / 100 : null;
  const fee = valid(input.feePercent) && input.feePercent < 100 ? input.feePercent / 100 : null;
  const fixed = total([input.packaging, input.voucher, input.advertising]);
  const finalPrice = normal !== null && discount !== null ? normal * (1 - discount) : null;
  const savings = normal !== null && finalPrice !== null ? normal - finalPrice : null;
  const fees = finalPrice !== null && fee !== null ? finalPrice * fee : null;
  const profit = finalPrice !== null && fees !== null && hpp !== null && fixed !== null ? finalPrice - fees - hpp - fixed : null;
  const margin = profit !== null && finalPrice !== null && finalPrice > 0 ? profit / finalPrice * 100 : null;
  const breakEven = hpp !== null && fixed !== null && fee !== null ? (hpp + fixed) / (1 - fee) : null;
  // A negative result means no non-negative discount breaks even; do not clamp away the deficit.
  const maxDiscount = breakEven !== null && normal !== null && normal > 0 ? (1 - breakEven / normal) * 100 : null;
  const mapChecks = input.sellingPrices.map((price, index) => {
    const floor = input.map[index];
    const allocated = valid(price) && discount !== null ? price * (1 - discount) : null;
    return { allocated, floor: valid(floor) ? floor : null, belowInput: allocated !== null && valid(floor) ? allocated < floor : null };
  });
  return { normal, hpp, finalPrice, savings, fees, profit, margin, breakEven, maxDiscount, mapChecks };
}
