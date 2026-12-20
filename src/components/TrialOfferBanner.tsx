import { useState } from "react";
import { CheckCircle2 } from "lucide-react";

interface TrialOfferBannerProps {
  onCreateBooking: (payload: {
    type: "trial_kit" | "consultation";
    name: string;
    contact: string;
    country: string;
  }) => Promise<string>;
}

export function TrialOfferBanner({ onCreateBooking }: TrialOfferBannerProps) {
  const [offerType, setOfferType] = useState<"trial_kit" | "consultation">("trial_kit");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [country, setCountry] = useState("United States");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmedId(null);

    if (!contact.trim()) {
      setError("Please enter your email or phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const id = await onCreateBooking({
        type: offerType,
        name: name.trim() || "Guest",
        contact: contact.trim(),
        country,
      });
      setConfirmedId(id);
      setName("");
      setContact("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to reserve right now.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="trial-offer" className="mx-auto max-w-[1280px] px-6 pb-20 lg:px-10">
      <div className="overflow-hidden rounded-3xl bg-[#2B1E1A] p-8 text-[#FAF7F2] lg:grid lg:grid-cols-12 lg:items-center lg:gap-12 lg:p-14">
        <div className="lg:col-span-6">
          <p className="text-xs font-medium text-[#E5B8A8]">First-Order Introduction</p>
          <h2 className="font-display mt-3 text-4xl leading-tight font-semibold lg:text-[44px]">
            Experience Nira Beauty at home before choosing full size.
          </h2>
          <p className="mt-4 max-w-[50ch] text-[15px] leading-relaxed text-[#E7DDD6]">
            Claim the reduced-price{" "}
            <strong className="font-medium text-white">Nira Discovery Trial Kit</strong> (travel
            sizes of our Glow Serum, Cloud Moisturiser, Mineral SPF 50, plus a 28-shade card) or
            book a complimentary virtual skincare consultation.
          </p>
          <p className="mt-4 font-mono text-xs tabular-nums text-[#E5B8A8]">
            Trial Kit: ₹499 in India · $12 Worldwide (Shipping credit included)
          </p>
        </div>

        <div className="mt-8 rounded-2xl bg-[#FAF7F2] p-6 text-[#2B1E1A] lg:col-span-6 lg:mt-0 lg:p-7">
          <div className="inline-flex w-full rounded-full bg-[#F2ECE3] p-1">
            <button
              type="button"
              onClick={() => {
                setOfferType("trial_kit");
                setConfirmedId(null);
              }}
              className={`flex-1 rounded-full py-2 text-xs font-medium transition-colors cursor-pointer ${
                offerType === "trial_kit"
                  ? "bg-white text-[#2B1E1A] shadow-xs"
                  : "text-[#6B5850]"
              }`}
            >
              Discovery Trial Kit
            </button>
            <button
              type="button"
              onClick={() => {
                setOfferType("consultation");
                setConfirmedId(null);
              }}
              className={`flex-1 rounded-full py-2 text-xs font-medium transition-colors cursor-pointer ${
                offerType === "consultation"
                  ? "bg-white text-[#2B1E1A] shadow-xs"
                  : "text-[#6B5850]"
              }`}
            >
              Virtual Consultation
            </button>
          </div>

          {confirmedId ? (
            <div className="mt-6 flex items-start gap-3 rounded-xl bg-[#F2ECE3] p-4 text-sm text-[#2B1E1A]">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#B56B53]" />
              <div>
                <p className="font-semibold">
                  {offerType === "trial_kit"
                    ? "Trial Kit Reserved"
                    : "Consultation Request Confirmed"}
                </p>
                <p className="mt-1 text-xs text-[#6B5850]">
                  Reference ID <span className="font-mono text-[#2B1E1A]">{confirmedId}</span>.
                  Our team has queued your confirmation details.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-[#6B5850]">Your Name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Meera Kapoor"
                    className="mt-1 h-10 w-full rounded-lg border border-[#2B1E1A]/15 bg-white px-3 text-sm text-[#2B1E1A]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#6B5850]">Country</span>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#2B1E1A]/15 bg-white px-3 text-sm text-[#2B1E1A]"
                  >
                    <option value="India">India</option>
                    <option value="United States">United States</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="United Arab Emirates">United Arab Emirates</option>
                    <option value="Singapore">Singapore</option>
                    <option value="Australia">Australia</option>
                    <option value="Canada">Canada</option>
                    <option value="Europe">Europe</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#6B5850]">
                  Email or Phone Number
                </span>
                <input
                  type="text"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="you@example.com or +91 98..."
                  className="mt-1 h-10 w-full rounded-lg border border-[#2B1E1A]/15 bg-white px-3 text-sm text-[#2B1E1A]"
                />
              </label>

              {error && (
                <p className="text-xs text-[#991B1B]" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-full bg-[#B56B53] text-sm font-medium text-white transition-colors hover:bg-[#9E5640] disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? "Submitting..."
                  : offerType === "trial_kit"
                  ? "Claim Discovery Trial Kit"
                  : "Book Free Virtual Consult"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
