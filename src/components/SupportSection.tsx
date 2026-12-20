import { useState } from "react";
import type { BookingRecord, SupportTicket, SystemStateMode, SystemStatusState } from "../types";

interface SupportSectionProps {
  systemStatus: SystemStatusState | null;
  tickets: SupportTicket[];
  bookings: BookingRecord[];
  onUpdateStatus: (mode: SystemStateMode) => Promise<void>;
  onOpenAnanyaChat: (prompt?: string) => void;
  onOpenAnanyaVoice: () => void;
}

export function SupportSection({
  systemStatus,
  tickets,
  bookings,
  onUpdateStatus,
  onOpenAnanyaChat,
  onOpenAnanyaVoice,
}: SupportSectionProps) {
  const [updating, setUpdating] = useState(false);

  const switchStatus = async (mode: SystemStateMode) => {
    setUpdating(true);
    try {
      await onUpdateStatus(mode);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <section
      id="support"
      className="border-t border-[#2B1E1A]/8 bg-[#F2ECE3]"
    >
      <div className="mx-auto max-w-[1280px] px-6 py-20 lg:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Hours & Escalation Info */}
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-[#B56B53]">Customer Care</p>
            <h2 className="font-display mt-2 text-4xl font-semibold text-[#2B1E1A]">
              Always here when you need a hand.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#6B5850]">
              Ananya handles product advice, shipping estimates, and basic website troubleshooting
              24/7. For complex orders or damaged items, our Mumbai care specialists follow up
              promptly during Indian business hours.
            </p>

            <div className="mt-7 space-y-4 border-t border-[#2B1E1A]/10 pt-5 text-sm">
              <div>
                <p className="text-xs text-[#6B5850]">Ananya AI Chat &amp; Voice</p>
                <p className="mt-0.5 font-semibold text-[#2B1E1A] tabular-nums">
                  Available 24/7 worldwide
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B5850]">Human Support Team (IST)</p>
                <p className="mt-0.5 font-semibold text-[#2B1E1A] tabular-nums">
                  Monday – Saturday · 9:00 AM – 7:00 PM IST
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOpenAnanyaVoice}
                className="rounded-full bg-[#B56B53] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#9E5640] cursor-pointer"
              >
                Talk to Ananya
              </button>
              <button
                type="button"
                onClick={() => onOpenAnanyaChat("Is the website working right now?")}
                className="rounded-full border border-[#2B1E1A]/20 bg-[#FAF7F2] px-5 py-2.5 text-xs font-medium text-[#2B1E1A] hover:bg-white cursor-pointer"
              >
                Check Site Status in Chat
              </button>
            </div>
          </div>

          {/* Live System Status & Recent Requests */}
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl bg-[#FAF7F2] p-6">
              <div className="flex flex-col justify-between gap-4 border-b border-[#2B1E1A]/10 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-base font-semibold text-[#2B1E1A]">
                    Live System Status
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B5850]">
                    {systemStatus?.summary ?? "All systems operational."}
                  </p>
                </div>

                <div className="inline-flex flex-wrap gap-1 rounded-full bg-[#F2ECE3] p-1">
                  {(
                    [
                      { id: "operational", label: "Operational" },
                      { id: "degraded", label: "Slow Shade Finder" },
                      { id: "maintenance", label: "Maintenance" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={updating}
                      onClick={() => void switchStatus(opt.id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                        systemStatus?.overall === opt.id
                          ? "bg-white text-[#2B1E1A] shadow-xs"
                          : "text-[#6B5850]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
                {[
                  { label: "Storefront", state: systemStatus?.services.storefront },
                  { label: "Checkout", state: systemStatus?.services.checkout },
                  { label: "Shade Finder", state: systemStatus?.services.shadeFinder },
                  { label: "Order Tracking", state: systemStatus?.services.orderTracking },
                ].map((s) => (
                  <div key={s.label}>
                    <p className="text-[#6B5850]">{s.label}</p>
                    <p className="mt-0.5 font-medium capitalize text-[#2B1E1A]">
                      {s.state ?? "operational"}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#FAF7F2] p-6">
              <h3 className="text-base font-semibold text-[#2B1E1A]">
                Recent Escalations &amp; Trial Reservations
              </h3>
              <div className="mt-4 divide-y divide-[#2B1E1A]/8 text-xs">
                {bookings.slice(0, 3).map((b) => (
                  <div key={b.id} className="flex items-center justify-between gap-4 py-2.5">
                    <div>
                      <span className="font-mono text-[#B56B53]">{b.id}</span>
                      <span className="mx-2 text-[#8C7A72]">·</span>
                      <span className="font-medium text-[#2B1E1A]">{b.name}</span>
                      <span className="ml-2 text-[#6B5850]">
                        ({b.type === "trial_kit" ? "Trial Kit" : "Virtual Consult"} · {b.country})
                      </span>
                    </div>
                    <span className="text-[#6B5850]">Reserved</span>
                  </div>
                ))}
                {tickets.slice(0, 3).map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-4 py-2.5">
                    <div className="min-w-0 truncate">
                      <span className="font-mono text-[#B56B53]">{t.id}</span>
                      <span className="mx-2 text-[#8C7A72]">·</span>
                      <span className="font-medium text-[#2B1E1A]">{t.customerName}</span>
                      <span className="ml-2 text-[#6B5850]">{t.description}</span>
                    </div>
                    <span className="shrink-0 capitalize text-[#6B5850]">{t.status}</span>
                  </div>
                ))}
                {bookings.length === 0 && tickets.length === 0 && (
                  <p className="py-3 text-[#6B5850]">No requests logged yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
