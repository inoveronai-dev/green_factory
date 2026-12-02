"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { ZakazkaDetail } from "@/components/majitel/ZakazkaDetail";

function Obsah() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  return <ZakazkaDetail id={id ?? ""} />;
}

export default function Page() {
  return (
    <Suspense fallback={<p className="text-stone-500">Načítavam zákazku…</p>}>
      <Obsah />
    </Suspense>
  );
}
