import { Battery, Signal, Wifi } from "lucide-react";

export function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-center lg:px-4 lg:py-8">
      <div className="flex w-full flex-col bg-[#eef6ef] lg:h-[820px] lg:w-[390px] lg:overflow-hidden lg:rounded-[2.4rem] lg:border-[10px] lg:border-stone-900 lg:bg-white lg:shadow-2xl">
        <div className="hidden items-center justify-between bg-stone-900 px-5 py-1.5 text-[11px] font-semibold text-white lg:flex">
          <span>9:41</span>
          <div className="h-4 w-24 rounded-full bg-black" />
          <span className="flex items-center gap-1">
            <Signal className="h-3 w-3" />
            <Wifi className="h-3 w-3" />
            <Battery className="h-3.5 w-3.5" />
          </span>
        </div>
        <div data-dennik-scroll className="min-h-[calc(100dvh-9.5rem)] flex-1 overflow-y-auto pb-24 lg:min-h-0 lg:pb-4">
          {children}
        </div>
      </div>
    </div>
  );
}
