"use client";

import { PhoneFrame } from "@/components/PhoneFrame";
import { ZamestnanecApp } from "@/components/zamestnanec/ZamestnanecApp";

export default function ZamestnanecPage() {
  return (
    <div className="bg-[radial-gradient(circle_at_top,_#d1fae5,_transparent_50%)]">
      <PhoneFrame>
        <ZamestnanecApp />
      </PhoneFrame>
    </div>
  );
}
