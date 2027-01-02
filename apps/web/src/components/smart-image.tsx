"use client";

import { AppLoader } from "@poklady/ui";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

interface SmartImageProps {
  src: string;
  alt: string;
  height?: number | string;
  width?: number | string;
  borderRadius?: number | string;
  style?: CSSProperties;
  containerStyle?: CSSProperties;
  loading?: "eager" | "lazy";
  fallback?: ReactNode;
  showSpinner?: boolean;
}

export function SmartImage({
  src,
  alt,
  height = 168,
  width = "100%",
  borderRadius = 8,
  style,
  containerStyle,
  loading = "lazy",
  fallback = null,
  showSpinner = true,
}: SmartImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const isLoaded = loadedSrc === src;
  const isFailed = failedSrc === src;

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoadedSrc(src);
    }
  }, [src]);

  if (isFailed) {
    return <>{fallback}</>;
  }

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        borderRadius,
        overflow: "hidden",
        background: "#e9f0ec",
        ...containerStyle,
      }}
    >
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="poklady-img-skeleton"
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1,
          }}
        >
          {showSpinner && <AppLoader size="sm" color="spruce" />}
        </div>
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        onLoad={() => setLoadedSrc(src)}
        onError={() => setFailedSrc(src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
          opacity: isLoaded ? 1 : 0,
          transition: "opacity 200ms ease",
          ...style,
        }}
      />
    </div>
  );
}
