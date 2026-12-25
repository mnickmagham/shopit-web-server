"use client";
import React, { useEffect, useState } from "react";

// Main product image with a thumbnail strip. The old version seeded its
// src from useState(images[0]) — but images arrive after the fetch, so the
// initial state was undefined and the image never appeared. Now the index
// is the state and the src is derived, and the effect resets the index
// when the product changes. onError skips broken URLs to the next image.
export default function ProductImage({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState<Set<number>>(new Set());

  // New product (or new image list): start at the first usable image.
  useEffect(() => {
    setIndex(0);
    setBroken(new Set());
  }, [images]);

  const onError = () => {
    setBroken((prev) => new Set(prev).add(index));
    const next = images.findIndex((_, i) => i > index && !broken.has(i));
    if (next !== -1) setIndex(next);
  };

  const src = images[index];

  return (
    <div className="w-full md:w-1/2 p-4 flex flex-col gap-3">
      <div className="w-full aspect-square rounded-xl border border-[#eee] bg-[#fafafa] overflow-hidden flex items-center justify-center">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={title || "تصویر محصول"}
            onError={onError}
            className="w-full h-full object-cover"
          />
        ) : (
          // All images broken or none exist — a quiet placeholder, not a
          // collapsed box.
          <span className="text-4xl font-bold text-[#fcb800]">
            {(title || "?").charAt(0)}
          </span>
        )}
      </div>

      {/* thumbnails — only when there is more than one image */}
      {images.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {images.map((img, i) => (
            <button
              key={img + i}
              type="button"
              aria-label={`تصویر ${i + 1}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-colors ${
                i === index
                  ? "border-[#fcb800]"
                  : "border-[#eee] hover:border-[#fcb800]/50"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img}
                alt=""
                width={56}
                height={56}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}