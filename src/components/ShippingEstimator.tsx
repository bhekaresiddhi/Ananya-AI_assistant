import { useState } from "react";
import { Globe2 } from "lucide-react";
import { SHIPPING_RATES } from "../data/brandData";

interface ShippingEstimatorProps {
  onAskShipping: (country: string) => void;
}

export function ShippingEstimator({ onAskShipping }: ShippingEstimatorProps) {
  const [selectedCountry, setSelectedCountry] = useState("United States");

  const activeRate =
    SHIPPING_RATES.find((r) => r.country === selectedCountry) || SHIPPING_RATES[0];

  return (
    <section
      id="shipping"
      className="mx-auto max-w-[1280px] px-6 py-20 lg:px-10"
    >
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#E9D9D2] text-[#2B1E1A]">
            <Globe2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display mt-5 text-4xl font-semibold text-[#2B1E1A] lg:text-[42px]">
            Worldwide shipping, direct from India.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[#6B5850]">
            Every order ships temperature-protected by air from our Mumbai studio. Select your
            destination country for estimated delivery times and starting shipping costs. Customs
            duties or import taxes, if applicable, follow your country&apos;s regulations.
          </p>
        </div>

        <div className="rounded-2xl border border-[#2B1E1A]/10 bg-white p-6 shadow-xs lg:col-span-7 lg:p-8">
          <label className="block">
            <span className="text-xs font-medium text-[#6B5850]">
              Select delivery destination
            </span>
            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="mt-2 h-12 w-full rounded-xl border border-[#2B1E1A]/15 bg-[#FAF7F2] px-4 text-sm font-medium text-[#2B1E1A]"
            >
              {SHIPPING_RATES.map((row) => (
                <option key={row.code} value={row.country}>
                  {row.country} ({row.region})
                </option>
              ))}
            </select>
          </label>

          <div className="mt-7 grid grid-cols-1 gap-6 border-t border-[#2B1E1A]/10 pt-6 sm:grid-cols-3">
            <div>
              <p className="text-xs text-[#6B5850]">Estimated Delivery</p>
              <p className="mt-1.5 text-lg font-semibold tabular-nums text-[#2B1E1A]">
                {activeRate.transitDays}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B5850]">Starting Rate</p>
              <p className="mt-1.5 font-mono text-lg font-medium tabular-nums text-[#2B1E1A]">
                {activeRate.startingCost}
                {activeRate.region === "International" && (
                  <span className="ml-1.5 font-sans text-xs font-normal text-[#6B5850]">
                    ({activeRate.startingInr})
                  </span>
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B5850]">Free Shipping Above</p>
              <p className="mt-1.5 font-mono text-lg font-medium tabular-nums text-[#B56B53]">
                {activeRate.freeAbove}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-4 border-t border-[#2B1E1A]/10 pt-5 sm:flex-row sm:items-center">
            <div className="text-xs leading-relaxed text-[#6B5850]">
              <span className="font-medium text-[#2B1E1A]">Carrier: {activeRate.courier}.</span>{" "}
              {activeRate.customsNote}
            </div>
            <button
              type="button"
              onClick={() => onAskShipping(activeRate.country)}
              className="text-xs font-semibold text-[#B56B53] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ask Ananya about {activeRate.country}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
