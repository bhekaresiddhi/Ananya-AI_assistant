import { useState } from "react";
import { ArrowRight, Smartphone, Sparkles, X } from "lucide-react";
import { HERO_IMAGE } from "../data/brandData";

interface HeroSectionProps {
  onClaimTrialKit: () => void;
  onOpenAnanyaVoice: () => void;
}

export function HeroSection({ onClaimTrialKit, onOpenAnanyaVoice }: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [showAppModal, setShowAppModal] = useState(false);
  const [appEmail, setAppEmail] = useState("");
  const [appSent, setAppSent] = useState(false);

  const handleSendAppLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appEmail.trim()) return;
    setAppSent(true);
    setAppEmail("");
  };

  return (
    <section className="relative overflow-hidden border-b border-[#2B1E1A]/8 bg-[#FAF7F2]">
      <div className="mx-auto max-w-[1280px] px-6 pt-12 pb-16 lg:px-10 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Column */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium tracking-wide text-[#6B5850]">
              Crafted in Mumbai · Shipped Worldwide to 60+ Countries
            </p>

            <h1 className="font-display mt-5 max-w-xl text-[clamp(2.75rem,4.7vw,4.35rem)] leading-[1.04] font-semibold tracking-[-0.02em] text-[#2B1E1A]">
              Botanical skincare &amp; effortless makeup, made for global skin.
            </h1>

            <p className="mt-6 max-w-[52ch] text-[15px] leading-[1.7] text-[#6B5850] lg:text-base">
              Rooted in Indian apothecary craft and tested across warm, humid, and cool climates.
              Match your shade instantly, track every shipment from Mumbai, and speak with Ananya
              whenever you need guidance.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onClaimTrialKit}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#B56B53] px-7 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#9E5640] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Claim Your First-Order Trial Kit
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setAppSent(false);
                  setShowAppModal(true);
                }}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[#2B1E1A]/20 bg-white px-6 text-sm font-medium text-[#2B1E1A] transition-colors duration-150 hover:bg-[#F2ECE3] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Smartphone className="h-4 w-4 text-[#B56B53]" aria-hidden="true" />
                Download the Nira App
              </button>
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-[#2B1E1A]/10 pt-6">
              <div>
                <p className="font-display text-2xl font-semibold text-[#2B1E1A] tabular-nums">
                  28
                </p>
                <p className="mt-0.5 text-xs text-[#6B5850]">Undertone shades</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-[#2B1E1A] tabular-nums">
                  3–14 days
                </p>
                <p className="mt-0.5 text-xs text-[#6B5850]">Global air dispatch</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-[#2B1E1A] tabular-nums">
                  24/7
                </p>
                <p className="mt-0.5 text-xs text-[#6B5850]">AI chat &amp; voice care</p>
              </div>
            </div>
          </div>

          {/* Right Product & App Mockup Visual */}
          <div className="relative flex min-h-[420px] items-center justify-center lg:col-span-6 lg:min-h-[540px]">
            <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[#EAE2D6]">
              {!imgFailed ? (
                <img
                  src={HERO_IMAGE}
                  alt="Nira Beauty skincare serum, moisturiser, and foundation arranged on natural limestone"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#EAE2D6] p-8 text-center">
                  <Sparkles className="h-8 w-8 text-[#B56B53]" aria-hidden="true" />
                  <p className="font-display mt-3 text-3xl font-semibold text-[#2B1E1A]">
                    Nira Beauty
                  </p>
                  <p className="mt-1 text-sm text-[#6B5850]">Mumbai · Worldwide</p>
                </div>
              )}

              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2B1E1A]/45 via-transparent to-transparent"
                aria-hidden="true"
              />
            </div>

            {/* Sleek Minimal Floating App Mockup Card */}
            <div className="absolute right-4 bottom-4 hidden w-[238px] rounded-[24px] border border-[#2B1E1A]/10 bg-[#FAF7F2]/96 p-4 shadow-xl backdrop-blur-sm sm:block lg:-left-8 lg:right-auto lg:bottom-8">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#2B1E1A]/15" />
              <div className="flex items-center justify-between text-[11px] text-[#6B5850]">
                <span className="font-medium text-[#2B1E1A]">Nira App</span>
                <span>Shade Match</span>
              </div>
              <div className="mt-3 rounded-xl bg-[#F2ECE3] p-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-7 w-7 shrink-0 rounded-full border border-[#2B1E1A]/10 bg-[#BF916B]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#2B1E1A]">
                      Golden Honey 320W
                    </p>
                    <p className="text-[11px] text-[#6B5850]">Warm medium undertone</p>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#2B1E1A]/10 pt-2.5 text-[11px]">
                <span className="text-[#6B5850]">Talk with Ananya</span>
                <button
                  type="button"
                  onClick={onOpenAnanyaVoice}
                  className="font-medium text-[#B56B53] hover:underline cursor-pointer"
                >
                  Open Voice
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* App Download Modal */}
      {showAppModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B1E1A]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Download the Nira App"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FAF7F2] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl font-semibold text-[#2B1E1A]">
                  Get the Nira App
                </h2>
                <p className="mt-1 text-sm text-[#6B5850]">
                  Instant Shade Finder, skin-type tracking, and multi-currency reordering on iOS
                  and Android.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAppModal(false)}
                className="rounded-full p-1.5 text-[#6B5850] hover:bg-[#F2ECE3] hover:text-[#2B1E1A] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {appSent ? (
              <div className="mt-6 rounded-xl bg-[#F2ECE3] p-4 text-sm text-[#2B1E1A]">
                Your download link is on its way. Check your inbox on mobile to open Nira Beauty in
                the App Store or Google Play.
              </div>
            ) : (
              <form onSubmit={handleSendAppLink} className="mt-6 space-y-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#6B5850]">
                    Email or mobile number
                  </span>
                  <input
                    type="text"
                    required
                    value={appEmail}
                    onChange={(e) => setAppEmail(e.target.value)}
                    placeholder="you@example.com or +91 98..."
                    className="mt-1.5 h-11 w-full rounded-lg border border-[#2B1E1A]/15 bg-white px-3.5 text-sm text-[#2B1E1A]"
                  />
                </label>
                <button
                  type="submit"
                  className="h-11 w-full rounded-full bg-[#B56B53] text-sm font-medium text-white transition-colors hover:bg-[#9E5640] cursor-pointer"
                >
                  Send App Download Link
                </button>
              </form>
            )}

            <div className="mt-5 flex items-center justify-center gap-6 border-t border-[#2B1E1A]/10 pt-4 text-xs text-[#6B5850]">
              <span>iOS 16+ Ready</span>
              <span>·</span>
              <span>Android 12+ Ready</span>
              <span>·</span>
              <span>Free Download</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
