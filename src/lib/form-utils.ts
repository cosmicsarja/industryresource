import { useEffect, useState } from "react";

/**
 * Compresses an uploaded image file on the client using canvas (WebP with JPEG fallback).
 * Reduces upload size significantly for mid-range Android devices on mobile data.
 */
export async function compressImageFile(
  file: File,
  opts: { maxWidth?: number; quality?: number } = {},
): Promise<File> {
  if (typeof window === "undefined" || !file.type.startsWith("image/")) {
    return file;
  }

  const maxWidth = opts.maxWidth ?? 1280;
  const quality = opts.quality ?? 0.82;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
          const ext = blob.type === "image/webp" ? "webp" : "jpg";
          resolve(new File([blob], `${baseName}.${ext}`, { type: blob.type }));
        },
        "image/webp",
        quality,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

/**
 * Persists a form draft in localStorage (SSR-safe).
 * Returns [value, setValue, clearDraft, hasDraft].
 */
export function useFormDraft<T extends Record<string, unknown>>(
  storageKey: string,
  initialValue: T,
): [T, React.Dispatch<React.SetStateAction<T>>, () => void, boolean] {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<T>;
        if (parsed && typeof parsed === "object") {
          setValue((prev) => ({ ...prev, ...parsed }));
          setHasDraft(true);
        }
      }
    } catch {
      // ignore corrupted draft
    }
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }, [hydrated, storageKey, value]);

  const clearDraft = () => {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // ignore
      }
    }
    setHasDraft(false);
    setValue(initialValue);
  };

  return [value, setValue, clearDraft, hasDraft];
}
