import { useState } from "react";
import {
  CreditCard,
  Headphones,
  PackageSearch,
  Palette,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { SHADE_MATCHES } from "../data/brandData";

interface AppFeaturesSectionProps {
  onOpenAnanyaChat: (prompt?: string) => void;
  onOpenAnanyaVoice: () => void;
}

export function AppFeaturesSection({
  onOpenAnanyaChat,
  onOpenAnanyaVoice,
}: AppFeaturesSectionProps) {
  const [showShadeFinder, setShowShadeFinder] = useState(false);
  const [showSkinQuiz, setShowSkinQuiz] = useState(false);

  const [selectedDepth, setSelectedDepth] = useState("Medium");
  const [selectedUndertone, setSelectedUndertone] = useState("Warm");

  const [skinFeel, setSkinFeel] = useState("Dry");
  const [primaryGoal, setPrimaryGoal] = useState("Hydration");

  const matchedShade =
    SHADE_MATCHES.find(
      (s) => s.depth === selectedDepth && s.undertone === selectedUndertone
    ) ||
    SHADE_MATCHES.find((s) => s.depth === selectedDepth) ||
    SHADE_MATCHES[4];

  const quizRecommendation =
    primaryGoal === "Sun Protection"
      ? "Botanical Mineral Fluid SPF 50 layered over Kannauj Rose Balancing Cleanser."
      : primaryGoal === "Radiance"
      ? "Saffron & Vitamin C Glow Serum followed by Botanical Mineral Fluid SPF 50."
      : skinFeel === "Oily"
      ? "Kannauj Rose Balancing Cleanser paired with lightweight Mineral Fluid SPF 50."
      : "Kannauj Rose Balancing Cleanser and Ceramide Cloud Barrier Moisturiser morning and night.";

  const features = [
    {
      icon: Palette,
      title: "Shade Finder",
      description:
        "Match your exact undertone across 28 warm, neutral, cool, and golden-olive foundation shades in seconds.",
      actionLabel: "Try Shade Finder",
      onAction: () => setShowShadeFinder(true),
    },
    {
      icon: SlidersHorizontal,
      title: "Skin-Type Quiz",
      description:
        "A quick routine builder covering hydration, daily radiance, and no-white-cast sun protection.",
      actionLabel: "Start Quick Quiz",
      onAction: () => setShowSkinQuiz(true),
    },
    {
      icon: CreditCard,
      title: "Multi-Currency Checkout",
      description:
        "Shop seamlessly in INR, USD, GBP, EUR, SGD, AUD, or AED with global cards and Indian UPI.",
      actionLabel: "Ask about payments",
      onAction: () => onOpenAnanyaChat("What payment methods and currencies do you accept?"),
    },
    {
      icon: PackageSearch,
      title: "Live Order Tracking",
      description:
        "Real-time air dispatch updates from our Mumbai warehouse straight to customs clearance and delivery.",
      actionLabel: "Check shipping info",
      onAction: () => onOpenAnanyaChat("How can I track an international order from India?"),
    },
    {
      icon: Headphones,
      title: "24/7 AI Support",
      description:
        "Chat or speak live with Ananya anytime for product guidance, global rates, or instant troubleshooting.",
      actionLabel: "Talk to Ananya",
      onAction: onOpenAnanyaVoice,
    },
  ];

  return (
    <section
      id="features"
      className="border-t border-b border-[#2B1E1A]/8 bg-[#F2ECE3]"
    >
      <div className="mx-auto max-w-[1280px] px-6 py-20 lg:px-10">
        <div className="mb-12 max-w-2xl">
          <p className="text-xs font-medium text-[#B56B53]">App &amp; Website Experience</p>
          <h2 className="font-display mt-2 text-4xl font-semibold text-[#2B1E1A] lg:text-[42px]">
            Thoughtful digital tools built for confident ordering.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="flex flex-col justify-between rounded-2xl bg-[#FAF7F2] p-7 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E9D9D2] text-[#2B1E1A]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-[#2B1E1A]">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#6B5850]">
                    {feat.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={feat.onAction}
                  className="mt-6 w-fit text-xs font-semibold text-[#B56B53] hover:underline cursor-pointer"
                >
                  {feat.actionLabel}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Shade Finder Modal */}
      {showShadeFinder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B1E1A]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Interactive Shade Finder"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FAF7F2] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-3xl font-semibold text-[#2B1E1A]">
                  Shade Finder
                </h3>
                <p className="mt-1 text-xs text-[#6B5850]">
                  Choose your skin depth and undertone for an instant recommendation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowShadeFinder(false)}
                className="rounded-full p-1.5 text-[#6B5850] hover:bg-[#F2ECE3] cursor-pointer"
                aria-label="Close Shade Finder"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <p className="mb-2 text-xs font-medium text-[#6B5850]">Skin Depth</p>
                <div className="flex flex-wrap gap-2">
                  {["Fair", "Light-Medium", "Medium", "Tan", "Deep", "Rich Deep"].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDepth(d)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        selectedDepth === d
                          ? "bg-[#2B1E1A] text-white"
                          : "bg-[#F2ECE3] text-[#2B1E1A]"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-[#6B5850]">Undertone</p>
                <div className="flex flex-wrap gap-2">
                  {["Warm", "Neutral", "Cool", "Olive"].map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setSelectedUndertone(u)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        selectedUndertone === u
                          ? "bg-[#2B1E1A] text-white"
                          : "bg-[#F2ECE3] text-[#2B1E1A]"
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl bg-[#F2ECE3] p-4">
                <span
                  className="h-12 w-12 shrink-0 rounded-full border border-[#2B1E1A]/15"
                  style={{ backgroundColor: matchedShade.hex }}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-[#6B5850]">Suggested Foundation Match</p>
                  <p className="text-base font-semibold text-[#2B1E1A]">{matchedShade.shade}</p>
                  <p className="text-xs text-[#6B5850]">
                    {matchedShade.depth} · {matchedShade.undertone} undertone
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowShadeFinder(false);
                  onOpenAnanyaChat(
                    `My Shade Finder match is ${matchedShade.shade}. Does the Discovery Trial Kit include a shade card?`
                  );
                }}
                className="h-11 w-full rounded-full bg-[#B56B53] text-sm font-medium text-white hover:bg-[#9E5640] cursor-pointer"
              >
                Confirm this shade with Ananya
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Skin-Type Quiz Modal */}
      {showSkinQuiz && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B1E1A]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Skin-Type Quiz"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FAF7F2] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-3xl font-semibold text-[#2B1E1A]">
                  Skin-Type Quiz
                </h3>
                <p className="mt-1 text-xs text-[#6B5850]">
                  General routine guidance only — consult a dermatologist for medical skin concerns.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSkinQuiz(false)}
                className="rounded-full p-1.5 text-[#6B5850] hover:bg-[#F2ECE3] cursor-pointer"
                aria-label="Close Skin-Type Quiz"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <p className="mb-2 text-xs font-medium text-[#6B5850]">
                  How does your skin usually feel midday?
                </p>
                <div className="flex flex-wrap gap-2">
                  {["Dry", "Balanced", "Combination", "Oily"].map((feel) => (
                    <button
                      key={feel}
                      type="button"
                      onClick={() => setSkinFeel(feel)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                        skinFeel === feel
                          ? "bg-[#2B1E1A] text-white"
                          : "bg-[#F2ECE3] text-[#2B1E1A]"
                      }`}
                    >
                      {feel}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-[#6B5850]">Main daily priority</p>
                <div className="flex flex-wrap gap-2">
                  {["Hydration", "Radiance", "Sun Protection"].map((goal) => (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => setPrimaryGoal(goal)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                        primaryGoal === goal
                          ? "bg-[#2B1E1A] text-white"
                          : "bg-[#F2ECE3] text-[#2B1E1A]"
                      }`}
                    >
                      {goal}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[#F2ECE3] p-4">
                <p className="text-xs font-medium text-[#B56B53]">Suggested Daily Pairing</p>
                <p className="mt-1 text-sm leading-relaxed text-[#2B1E1A]">
                  {quizRecommendation}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowSkinQuiz(false);
                  onOpenAnanyaChat(
                    `My skin feels ${skinFeel} and my main goal is ${primaryGoal}. What do you recommend?`
                  );
                }}
                className="h-11 w-full rounded-full bg-[#B56B53] text-sm font-medium text-white hover:bg-[#9E5640] cursor-pointer"
              >
                Discuss this routine with Ananya
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
