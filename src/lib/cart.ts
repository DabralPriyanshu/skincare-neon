import type { Product, Variant } from "@/payload-types";

type CartLike = { items?: unknown } | null | undefined;
type RawItem = { id?: string | null; product?: Product | number | null; variant?: Variant | number | null; quantity?: number | null };

export type BagLine = {
  key: string;
  itemId?: string;
  /** null when the product was deleted or unpublished after it was added. */
  product: Product | null;
  variant: Variant | null;
  quantity: number;
  stock: number;
  unit: number;
  total: number;
  /** The line can't be bought as it is (gone, sold out, or more than we have). */
  problem: boolean;
};

const isDoc = <T extends object>(value: unknown): value is T => typeof value === "object" && value !== null;

/** Bag lines with prices and totals from the current product data. All amounts are whole Rappen, so sums are exact. */
export function bagLines(cart: CartLike): BagLine[] {
  const items = (Array.isArray(cart?.items) ? cart.items : []) as RawItem[];
  return items.map((item, i) => {
    const product = isDoc<Product>(item.product) ? item.product : null;
    const variant = isDoc<Variant>(item.variant) ? item.variant : null;
    const quantity = item.quantity ?? 1;
    const source = variant ?? product;
    const gone = !product || Boolean(item.variant && !variant);
    const stock = gone ? 0 : (source?.inventory ?? 0);
    const unit = gone ? 0 : (source?.priceInCHF ?? 0);
    return {
      key: item.id ?? String(i),
      itemId: item.id ?? undefined,
      product: gone ? null : product,
      variant,
      quantity,
      stock,
      unit,
      total: unit * quantity,
      problem: gone || quantity > stock || unit <= 0,
    };
  });
}

export const bagTotal = (lines: BagLine[]) => lines.reduce((sum, line) => sum + line.total, 0);
export const bagCount = (lines: BagLine[]) => lines.reduce((sum, line) => sum + line.quantity, 0);

/** Changes whenever anything that affects the price of the bag changes. */
export const bagSignature = (lines: BagLine[]) =>
  lines.map((l) => `${l.product?.id}:${l.variant?.id ?? ""}:${l.quantity}:${l.unit}`).join("|");
