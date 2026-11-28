"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

// Fait alterner plusieurs photos de fond en fondu enchaîné, pour un hero qui
// bouge réellement au lieu d'une image unique figée. Respecte
// prefers-reduced-motion en figeant sur la première photo.
export function HeroSlideshow({
  images,
  intervalMs = 10000,
  imageClassName,
}: {
  images: { src: string; position?: string }[];
  intervalMs?: number;
  imageClassName?: string;
}) {
  const [index, setIndex] = useState(0);
  const [countdown, setCountdown] = useState(Math.floor(intervalMs / 1000));

  useEffect(() => {
    if (images.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const id = setInterval(() => {
      setIndex((current) => (current + 1) % images.length);
      setCountdown(Math.floor(intervalMs / 1000));
    }, intervalMs);

    const counterId = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : Math.floor(intervalMs / 1000)));
    }, 1000);

    return () => {
      clearInterval(id);
      clearInterval(counterId);
    };
  }, [images.length, intervalMs]);

  return (
    <>
      {images.map((image, i) => (
        <Image
          key={image.src}
          src={image.src}
          alt=""
          fill
          priority={i === 0}
          className={`animate-slow-zoom object-cover transition-opacity duration-[1500ms] ease-in-out ${imageClassName ?? ""}`}
          style={{
            objectPosition: image.position ?? "center",
            opacity: i === index ? 1 : 0,
          }}
        />
      ))}

      {images.length > 1 && (
        <div className="pointer-events-none absolute bottom-6 right-6 flex h-12 w-12 items-center justify-center rounded-full bg-white/20 backdrop-blur-md text-sm font-semibold text-white">
          {countdown}s
        </div>
      )}
    </>
  );
}
