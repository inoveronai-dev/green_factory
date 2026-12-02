import { Suspense } from "react";
import { OwnerShell } from "@/components/OwnerShell";

export default function MajitelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="p-6 text-stone-500">Načítavam…</div>}>
      <OwnerShell>{children}</OwnerShell>
    </Suspense>
  );
}
