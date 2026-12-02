"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { isSquare, type ImageInfo } from "@/lib/product";

import { ArrowLeftIcon, ArrowRightIcon } from "./Icons";

/** Photos smaller than this are shown nearer their own size instead of being stretched (which looks blurry). */
const isSmall = (img: ImageInfo) => Math.min(img.width ?? 9999, img.height ?? 9999) < 700;

export function ProductGallery({ images, title }: { images: ImageInfo[]; title: string }) {
  const { t } = useI18n();
  const [active, setActive] = useState(0);
  const current = images[active];
  const thumbsRef = useRef<HTMLUListElement>(null);
  const many = images.length > 1;
  // Previous / next wrap around, so the arrows never dead-end.
  const step = (dir: -1 | 1) => setActive((i) => (i + dir + images.length) % images.length);

  // Keep the selected thumbnail in view when the arrows move past the visible ones.
  useEffect(() => {
    const thumb = thumbsRef.current?.children[active] as HTMLElement | undefined;
    thumb?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [active]);

  return (
    <div className="gallery">
      <div
        className="gallery__main"
        onKeyDown={(e) => {
          if (!many) return;
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        {current ? (
          <Image key={current.url} src={current.url} alt={current.alt || title} fill priority sizes="(min-width: 900px) 50vw, 100vw" className={`gallery__img${isSquare(current) ? "" : " gallery__img--fit"}${isSmall(current) ? " gallery__img--small" : ""}`} />
        ) : (
          <div className="gallery__empty">{t.product.noPhoto}</div>
        )}
        {many && (
          <>
            <button type="button" className="gallery__arrow gallery__arrow--prev" onClick={() => step(-1)} aria-label={t.product.prevPhoto}>
              <ArrowLeftIcon />
            </button>
            <button type="button" className="gallery__arrow gallery__arrow--next" onClick={() => step(1)} aria-label={t.product.nextPhoto}>
              <ArrowRightIcon />
            </button>
            <span className="gallery__count" aria-hidden="true">
              {active + 1} / {images.length}
            </span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <ul ref={thumbsRef} className="gallery__thumbs" role="list" aria-label={t.product.photos}>
          {images.map((img, i) => (
            <li key={img.url}>
              <button
                type="button"
                className="gallery__thumb"
                aria-current={i === active}
                aria-label={fmt(t.product.showPhoto, { n: i + 1, total: images.length })}
                onClick={() => setActive(i)}
              >
                <Image src={img.url} alt="" fill sizes="88px" className={isSquare(img) ? undefined : "gallery__img--fit"} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
