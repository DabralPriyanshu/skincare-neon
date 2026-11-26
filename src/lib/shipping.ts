/**
 * Swiss Post parcel, as on the client's price list: CHF 9.00, free from an order of CHF 80.00.
 * Amounts are in Rappen (1 CHF = 100), like every price in the shop.
 */
export const SHIPPING_FEE = 900;
export const FREE_SHIPPING_FROM = 8000;

export const shippingFor = (subtotal: number) => (subtotal <= 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE);

/** How much more the shopper needs for free shipping (0 once reached). */
export const missingForFreeShipping = (subtotal: number) => Math.max(0, FREE_SHIPPING_FROM - subtotal);
