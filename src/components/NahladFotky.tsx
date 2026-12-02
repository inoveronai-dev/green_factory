"use client";

import { useEffect, useState } from "react";
import { nacitajFotku } from "@/lib/data";
import { cn } from "@/lib/utils";

export function NahladFotky({
  id,
  alt,
  className,
  onClick,
}: {
  id: string;
  alt: string;
  className?: string;
  onClick?: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let zrusene = false;
    let objekt: string | null = null;
    void nacitajFotku(id).then((blob) => {
      if (zrusene) return;
      if (blob) {
        objekt = URL.createObjectURL(blob);
        setUrl(objekt);
        return;
      }
      if (id.startsWith("demo-")) setUrl(`/demo/${id}.jpg`);
    });
    return () => {
      zrusene = true;
      if (objekt) URL.revokeObjectURL(objekt);
    };
  }, [id]);

  if (!url) {
    return <div className={cn("bg-stone-100", className)} aria-hidden />;
  }

  return <img src={url} alt={alt} className={className} onClick={onClick} />;
}

export function Zvacsenina({ id, popis, onZavri }: { id: string; popis: string; onZavri: () => void }) {
  return (
    <button type="button" className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 p-4" onClick={onZavri}>
      <NahladFotky id={id} alt={popis || "Fotka"} className="max-h-[85vh] max-w-full rounded-2xl object-contain" />
    </button>
  );
}
