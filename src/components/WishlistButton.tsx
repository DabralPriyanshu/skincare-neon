"use client";

import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { useBagUI } from "@/providers/BagUI";
import { useWishlist } from "@/providers/Wishlist";

import { HeartIcon } from "./Icons";

type Props = { productId: number; name: string; className?: string; withLabel?: boolean };

/** Heart toggle: on product cards (round, over the photo) and on the product page (with a label). */
export function WishlistButton({ productId, name, className = "heart", withLabel }: Props) {
  const { t } = useI18n();
  const w = t.wishlist;
  const { has, toggle } = useWishlist();
  const { notify } = useBagUI();
  const liked = has(productId);

  return (
    <button
      type="button"
      className={className}
      aria-pressed={liked}
      aria-label={withLabel ? undefined : fmt(liked ? w.removeNamed : w.addNamed, { name })}
      data-liked={liked}
      onClick={() => notify(fmt(toggle(productId) ? w.added : w.removed, { name }))}
    >
      <HeartIcon filled={liked} />
      {withLabel && <span>{liked ? w.saved : w.add}</span>}
    </button>
  );
}
