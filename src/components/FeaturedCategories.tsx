import { useState } from "react";
import { Play, Square, X } from "lucide-react";
import type { ProductItem } from "../types";
import { FEATURED_CATEGORIES } from "../data/brandData";

interface FeaturedCategoriesProps {
  onAskAnanya: (prompt: string) => void;
  onListenProduct: (id: string, text: string) => Promise<void>;
  playingTtsId: string | null;
  onStopTts: () => void;
}

const FILTER_TABS = ["All", "Skincare", "Makeup"] as const;

export function FeaturedCategories({
  onAskAnanya,
  onListenProduct,
  playingTtsId,
  onStopTts,
}: FeaturedCategoriesProps) {
  const [group, setGroup] = useState<(typeof FILTER_TABS)[number]>("All");
  const [quickView, setQuickView] = useState<ProductItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const items =
    group === "All"
      ? FEATURED_CATEGORIES
      : FEATURED_CATEGORIES.filter((item) => item.group === group);

  return (
    <section
      id="skincare"
      className="mx-auto max-w-[1280px] px-6 py-20 lg:px-10"
    >
      <div id="makeup" className="scroll-mt-24" />
      <div className="mb-10 flex flex-col justify-between gap-5 border-b border-[#2B1E1A]/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#B56B53]">Shop by Basic Need</p>
          <h2 className="font-display mt-2 text-4xl font-semibold text-[#2B1E1A] lg:text-[42px]">
            Skincare &amp; Everyday Makeup
          </h2>
          <p className="mt-2 max-w-[58ch] text-[15px] text-[#6B5850]">
            Explore essentials curated for hydration, sun protection, daily radiance, and seamless
            undertone-matched makeup.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-full bg-[#F2ECE3] p-1"
          role="group"
          aria-label="Filter categories"
        >
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setGroup(tab)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                group === tab
                  ? "bg-white text-[#2B1E1A] shadow-xs"
                  : "text-[#6B5850] hover:text-[#2B1E1A]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const hasImage = Boolean(item.image) && !failedImages[item.id];
          const isPlaying = playingTtsId === item.id;

          return (
            <article key={item.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => setQuickView(item)}
                className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#F2ECE3] text-left cursor-pointer"
              >
                {hasImage ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                    }
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col justify-between bg-[#F2ECE3] p-6 transition-colors group-hover:bg-[#ECE4D8]">
                    <span className="text-xs font-medium text-[#B56B53]">
                      {item.needLabel}
                    </span>
                    <div>
                      <p className="font-display text-3xl leading-tight font-semibold text-[#2B1E1A]">
                        {item.name}
                      </p>
                      <p className="mt-2 text-xs text-[#6B5850]">{item.finishNote}</p>
                    </div>
                  </div>
                )}
              </button>

              <div className="mt-4 flex flex-1 flex-col">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-xs text-[#6B5850]">
                    {item.needLabel} · {item.volume}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-[#2B1E1A]">
                    ₹{item.priceInr.toLocaleString("en-IN")} / ${item.priceUsd}
                  </p>
                </div>

                <h3 className="mt-1.5 text-base font-semibold text-[#2B1E1A]">
                  {item.name}
                </h3>

                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#6B5850]">
                  {item.summary}
                </p>

                <div className="mt-4 flex items-center gap-4 border-t border-[#2B1E1A]/10 pt-3 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setQuickView(item)}
                    className="text-[#2B1E1A] hover:text-[#B56B53] cursor-pointer"
                  >
                    Quick View
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAskAnanya(`Recommend whether ${item.name} fits my basic routine.`)
                    }
                    className="text-[#B56B53] hover:underline cursor-pointer"
                  >
                    Ask Ananya
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      isPlaying
                        ? onStopTts()
                        : void onListenProduct(item.id, item.spokenDescription)
                    }
                    className="ml-auto inline-flex items-center gap-1 text-[#6B5850] hover:text-[#2B1E1A] cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Square className="h-3 w-3" aria-hidden="true" /> Stop
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" aria-hidden="true" /> Listen
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Quick View Modal */}
      {quickView && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B1E1A]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={quickView.name}
        >
          <div className="w-full max-w-lg rounded-2xl bg-[#FAF7F2] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#B56B53]">
                  {quickView.group} · {quickView.needLabel} · {quickView.volume}
                </p>
                <h3 className="font-display mt-1 text-3xl font-semibold text-[#2B1E1A]">
                  {quickView.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQuickView(null)}
                className="rounded-full p-1.5 text-[#6B5850] hover:bg-[#F2ECE3] hover:text-[#2B1E1A] cursor-pointer"
                aria-label="Close quick view"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#2B1E1A]">{quickView.summary}</p>
            <p className="mt-3 text-xs leading-relaxed text-[#6B5850]">
              {quickView.ingredientsNote}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#2B1E1A]/10 pt-4">
              <span className="font-mono text-sm font-medium tabular-nums text-[#2B1E1A]">
                ₹{quickView.priceInr.toLocaleString("en-IN")} · ${quickView.priceUsd} USD
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onAskAnanya(`Tell me more about ${quickView.name} and how to use it.`);
                    setQuickView(null);
                  }}
                  className="rounded-full bg-[#B56B53] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#9E5640] cursor-pointer"
                >
                  Ask Ananya
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
