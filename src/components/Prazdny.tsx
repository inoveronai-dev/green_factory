import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function Prazdny({
  ikona: Ikona,
  text,
  akcia,
  href,
  onClick,
}: {
  ikona: LucideIcon;
  text: string;
  akcia?: string;
  href?: string;
  onClick?: () => void;
}) {
  return (
    <div className="rounded-2xl bg-white px-6 py-14 text-center shadow-sm ring-1 ring-emerald-950/5">
      <Ikona className="mx-auto h-10 w-10 text-emerald-700" />
      <p className="mt-4 text-lg font-semibold text-emerald-950">{text}</p>
      {akcia && href ? (
        <Button asChild className="mt-5">
          <Link href={href}>{akcia}</Link>
        </Button>
      ) : null}
      {akcia && onClick ? (
        <Button className="mt-5" onClick={onClick}>{akcia}</Button>
      ) : null}
    </div>
  );
}
