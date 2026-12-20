import { useCallback, useEffect, useRef, useState } from "react";
import { Globe, Instagram, Mail, Menu, X, Youtube } from "lucide-react";
import type {
  BookingRecord,
  CallStatus,
  ChatMessage,
  SupportTicket,
  SystemStateMode,
  SystemStatusState,
  TranscriptEntry,
  VoiceOption,
} from "./types";
import { DEFAULT_VOICES } from "./data/brandData";
import {
  PcmStreamPlayer,
  computeRms,
  createWavAudioUrl,
  float32ToPcm16Base64,
} from "./utils/audio";
import { HeroSection } from "./components/HeroSection";
import { FeaturedCategories } from "./components/FeaturedCategories";
import { AppFeaturesSection } from "./components/AppFeaturesSection";
import { ShippingEstimator } from "./components/ShippingEstimator";
import { TrialOfferBanner } from "./components/TrialOfferBanner";
import { SupportSection } from "./components/SupportSection";
import { AnanyaWidget } from "./components/AnanyaWidget";

function formatClock(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getWsUrl(params: Record<string, string>): string {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const query = new URLSearchParams(params).toString();
  return `${protocol}//${window.location.host}/live?${query}`;
}

export default function App() {
  // Navigation
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Backend live state
  const [systemStatus, setSystemStatus] = useState<SystemStatusState | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [voices, setVoices] = useState<VoiceOption[]>(DEFAULT_VOICES);
  const [selectedVoice, setSelectedVoice] = useState("zephyr");

  // Ananya Widget state
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [widgetMode, setWidgetMode] = useState<"chat" | "voice">("chat");

  // Chat state (real /api/chat powered by gemini-helium)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-msg",
      role: "assistant",
      text: "Hello and welcome to Nira Beauty. I am Ananya, your skincare and order assistant. Ask me about our products, shipping from India, website status, or our Discovery Trial Kit.",
      timestamp: formatClock(),
    },
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  // Voice Live API state (gemini-4-live)
  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [callError, setCallError] = useState<string | null>(null);
  const [micDenied, setMicDenied] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [callDurationSec, setCallDurationSec] = useState(0);
  const [voiceTranscript, setVoiceTranscript] = useState<TranscriptEntry[]>([]);

  // Direct TTS playback state (gemini-3.8-flash-lite-tts)
  const [playingTtsId, setPlayingTtsId] = useState<string | null>(null);

  // Refs for real-time audio callbacks (avoid stale closures)
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const playerRef = useRef<PcmStreamPlayer | null>(null);
  const isMutedRef = useRef(false);
  const micLevelRef = useRef(0);
  const currentCallerEntryIdRef = useRef<string | null>(null);
  const currentAgentEntryIdRef = useRef<string | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsUrlRef = useRef<string | null>(null);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Load live backend state and Gemini voices
  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [stateRes, voicesRes] = await Promise.all([
          fetch("/api/state"),
          fetch("/api/voices"),
        ]);

        if (stateRes.ok && active) {
          const data = (await stateRes.json()) as {
            systemStatus: SystemStatusState;
            tickets: SupportTicket[];
            bookings?: BookingRecord[];
          };
          setSystemStatus(data.systemStatus);
          setTickets(data.tickets);
          if (data.bookings) setBookings(data.bookings);
        }

        if (voicesRes.ok && active) {
          const voiceData = (await voicesRes.json()) as { voices?: VoiceOption[] };
          if (voiceData.voices && voiceData.voices.length > 0) {
            const loaded = voiceData.voices;
            setVoices(loaded);
            setSelectedVoice((curr) => {
              const exact = loaded.find((v) => v.id === curr);
              if (exact) return exact.id;
              const ci = loaded.find((v) => v.id.toLowerCase() === curr.toLowerCase());
              return ci ? ci.id : loaded[0].id;
            });
          }
        }
      } catch (err) {
        console.error("Failed to fetch initial state:", err);
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to live state events (status, tickets, bookings)
  useEffect(() => {
    const eventsWs = new WebSocket(getWsUrl({ mode: "events" }));
    eventsWs.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as {
          type?: string;
          systemStatus?: SystemStatusState;
          ticket?: SupportTicket;
          booking?: BookingRecord;
        };
        if (msg.type === "status_updated" && msg.systemStatus) {
          setSystemStatus(msg.systemStatus);
        } else if (msg.type === "ticket_created" && msg.ticket) {
          const created = msg.ticket;
          setTickets((prev) => (prev.some((t) => t.id === created.id) ? prev : [created, ...prev]));
        } else if (msg.type === "booking_created" && msg.booking) {
          const created = msg.booking;
          setBookings((prev) =>
            prev.some((b) => b.id === created.id) ? prev : [created, ...prev]
          );
        }
      } catch {
        // Ignore malformed event
      }
    };
    return () => {
      eventsWs.close();
    };
  }, []);

  // Call duration & speaking state monitor
  useEffect(() => {
    if (callStatus !== "connected") {
      setIsAgentSpeaking(false);
      return;
    }

    const durationTimer = window.setInterval(() => {
      setCallDurationSec((s) => s + 1);
    }, 1000);

    const speakTimer = window.setInterval(() => {
      setIsAgentSpeaking(playerRef.current?.isPlaying() ?? false);
    }, 120);

    return () => {
      window.clearInterval(durationTimer);
      window.clearInterval(speakTimer);
    };
  }, [callStatus]);

  const stopTts = useCallback(() => {
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current = null;
    }
    if (ttsUrlRef.current) {
      URL.revokeObjectURL(ttsUrlRef.current);
      ttsUrlRef.current = null;
    }
    setPlayingTtsId(null);
  }, []);

  const cleanupCall = useCallback(() => {
    micLevelRef.current = 0;
    setIsThinking(false);
    currentCallerEntryIdRef.current = null;
    currentAgentEntryIdRef.current = null;

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }
    if (micStreamRef.current) {
      for (const track of micStreamRef.current.getTracks()) {
        track.stop();
      }
      micStreamRef.current = null;
    }
    if (playerRef.current) {
      playerRef.current.close();
      playerRef.current = null;
    }
    if (wsRef.current) {
      const sock = wsRef.current;
      wsRef.current = null;
      try {
        if (sock.readyState === WebSocket.OPEN) {
          sock.send(JSON.stringify({ end: true }));
        }
        sock.close();
      } catch {
        // Already closed
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      stopTts();
      cleanupCall();
    };
  }, [stopTts, cleanupCall]);

  const appendTranscript = useCallback((role: "caller" | "agent", chunk: string) => {
    if (!chunk) return;
    const ref = role === "caller" ? currentCallerEntryIdRef : currentAgentEntryIdRef;
    const otherRef = role === "caller" ? currentAgentEntryIdRef : currentCallerEntryIdRef;
    otherRef.current = null;

    setVoiceTranscript((prev) => {
      const activeId = ref.current;
      if (activeId) {
        const idx = prev.findIndex((entry) => entry.id === activeId);
        if (idx !== -1) {
          const copy = [...prev];
          const existing = copy[idx];
          const needsSpace =
            existing.text.length > 0 &&
            !/\s$/.test(existing.text) &&
            !/^\s|^[,.;!?]/.test(chunk);
          copy[idx] = {
            ...existing,
            text: `${existing.text}${needsSpace ? " " : ""}${chunk}`.trim(),
          };
          return copy;
        }
      }
      const newId = `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      ref.current = newId;
      return [...prev, { id: newId, role, text: chunk.trim(), timestamp: formatClock() }];
    });
  }, []);

  const startCall = useCallback(async () => {
    stopTts();
    cleanupCall();
    setCallError(null);
    setMicDenied(false);
    setCallDurationSec(0);
    setIsMuted(false);
    setCallStatus("connecting");

    try {
      const player = new PcmStreamPlayer();
      player.ensureContext();
      playerRef.current = player;

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        micStreamRef.current = stream;
      } catch {
        setMicDenied(true);
        throw new Error("Microphone permission was denied.");
      }

      const ws = new WebSocket(
        getWsUrl({
          mode: "voice",
          voice: selectedVoice,
          agentName: "Ananya",
          companyName: "Nira Beauty",
        })
      );
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type?: string;
            status?: string;
            data?: string;
            text?: string;
            message?: string;
            name?: string;
            summary?: string;
          };

          if (msg.type === "status") {
            if (msg.status === "connected") {
              setCallStatus("connected");
              setVoiceTranscript((prev) => [
                ...prev,
                {
                  id: `sys-${Date.now()}`,
                  role: "system",
                  text: `Voice call connected (${selectedVoice})`,
                  timestamp: formatClock(),
                },
              ]);
            } else if (msg.status === "disconnected") {
              setCallStatus("idle");
              cleanupCall();
            }
          } else if (msg.type === "audio" && msg.data) {
            setIsThinking(false);
            playerRef.current?.enqueue(msg.data);
          } else if (msg.type === "input_transcript" && msg.text) {
            appendTranscript("caller", msg.text);
          } else if (msg.type === "output_transcript" && msg.text) {
            setIsThinking(false);
            appendTranscript("agent", msg.text);
          } else if (msg.type === "interrupted") {
            playerRef.current?.clear();
            currentAgentEntryIdRef.current = null;
          } else if (msg.type === "turn_complete") {
            currentAgentEntryIdRef.current = null;
            setIsThinking(false);
          } else if (msg.type === "tool_event" && msg.summary) {
            setIsThinking(true);
            setVoiceTranscript((prev) => [
              ...prev,
              {
                id: `tool-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                role: "tool",
                toolName: msg.name,
                text: msg.summary || "Checked details",
                timestamp: formatClock(),
              },
            ]);
          } else if (msg.type === "error") {
            setCallError(msg.message || "Voice connection encountered an error.");
            setCallStatus("error");
          }
        } catch {
          // Ignore malformed payloads
        }
      };

      ws.onerror = () => {
        setCallError("Unable to maintain the live voice connection.");
        setCallStatus("error");
        cleanupCall();
      };

      ws.onclose = () => {
        setCallStatus((prev) => (prev === "error" ? "error" : "idle"));
      };

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      inputCtxRef.current = inputCtx;
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (audioEvent) => {
        const channel = audioEvent.inputBuffer.getChannelData(0);
        if (isMutedRef.current) {
          micLevelRef.current = 0;
          return;
        }
        micLevelRef.current = computeRms(channel);
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ audio: float32ToPcm16Base64(channel) }));
        }
      };

      source.connect(processor);
      processor.connect(inputCtx.destination);
    } catch (err: unknown) {
      setCallError(err instanceof Error ? err.message : "Could not start voice call.");
      setCallStatus("error");
      cleanupCall();
    }
  }, [selectedVoice, stopTts, cleanupCall, appendTranscript]);

  const endCall = useCallback(() => {
    setVoiceTranscript((prev) => [
      ...prev,
      { id: `sys-end-${Date.now()}`, role: "system", text: "Call ended", timestamp: formatClock() },
    ]);
    cleanupCall();
    setCallStatus("idle");
  }, [cleanupCall]);

  // Real Gemini chat endpoint (/api/chat)
  const sendChatMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        text: trimmed,
        timestamp: formatClock(),
      };

      const updatedHistory = [...chatMessages, userMsg];
      setChatMessages(updatedHistory);
      setChatLoading(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: updatedHistory
              .filter((m) => m.role === "user" || m.role === "assistant")
              .map((m) => ({ role: m.role, text: m.text })),
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          toolEvents?: Array<{ name: string; summary: string }>;
          error?: string;
        };

        if (!res.ok || !data.reply) {
          throw new Error(data.error || "Unable to reach Ananya right now.");
        }

        const additions: ChatMessage[] = [];
        for (const te of data.toolEvents ?? []) {
          additions.push({
            id: `tool-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: "tool",
            toolName: te.name,
            text: te.summary,
            timestamp: formatClock(),
          });
        }
        additions.push({
          id: `asst-${Date.now()}`,
          role: "assistant",
          text: data.reply,
          timestamp: formatClock(),
        });

        setChatMessages((prev) => [...prev, ...additions]);
      } catch (err: unknown) {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            text:
              err instanceof Error
                ? `I ran into a quick issue: ${err.message}`
                : "I am having trouble connecting right now. Please try again shortly.",
            timestamp: formatClock(),
          },
        ]);
      } finally {
        setChatLoading(false);
      }
    },
    [chatMessages]
  );

  // Direct Gemini TTS WAV playback (/api/tts)
  const speakTextWithTts = useCallback(
    async (id: string, text: string) => {
      stopTts();
      setPlayingTtsId(id);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "single",
            voice: selectedVoice,
            text,
            style: "Warm, welcoming luxury beauty brand concierge",
          }),
        });
        const data = (await res.json()) as {
          audio?: string;
          mimeType?: string;
          error?: string;
        };
        if (!res.ok || !data.audio) {
          throw new Error(data.error || "Audio unavailable.");
        }
        const url = createWavAudioUrl(data.audio, data.mimeType || "audio/wav");
        ttsUrlRef.current = url;
        const audio = new Audio(url);
        ttsAudioRef.current = audio;
        audio.onended = () => stopTts();
        audio.onerror = () => stopTts();
        await audio.play();
      } catch {
        stopTts();
      }
    },
    [selectedVoice, stopTts]
  );

  const openAnanyaChat = useCallback(
    (prompt?: string) => {
      setWidgetOpen(true);
      setWidgetMode("chat");
      if (prompt) {
        void sendChatMessage(prompt);
      }
    },
    [sendChatMessage]
  );

  const openAnanyaVoice = useCallback(() => {
    setWidgetOpen(true);
    setWidgetMode("voice");
  }, []);

  const handleUpdateStatus = useCallback(async (mode: SystemStateMode) => {
    const res = await fetch("/api/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    if (res.ok) {
      const data = (await res.json()) as { systemStatus: SystemStatusState };
      setSystemStatus(data.systemStatus);
    }
  }, []);

  const handleCreateBooking = useCallback(
    async (payload: {
      type: "trial_kit" | "consultation";
      name: string;
      contact: string;
      country: string;
    }): Promise<string> => {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { booking?: BookingRecord; error?: string };
      if (!res.ok || !data.booking) {
        throw new Error(data.error || "Could not reserve.");
      }
      const created = data.booking;
      setBookings((prev) =>
        prev.some((b) => b.id === created.id) ? prev : [created, ...prev]
      );
      return created.id;
    },
    []
  );

  const scrollToTrial = () => {
    document.getElementById("trial-offer")?.scrollIntoView({ behavior: "smooth" });
  };

  const statusLabel =
    systemStatus?.overall === "maintenance"
      ? "System Status: Checkout Maintenance"
      : systemStatus?.overall === "degraded"
      ? "System Status: Shade Finder Slow"
      : "System Status: All Systems Operational";

  const statusDotColor =
    systemStatus?.overall === "maintenance"
      ? "bg-amber-400"
      : systemStatus?.overall === "degraded"
      ? "bg-amber-300"
      : "bg-emerald-400";

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2B1E1A]">
      {/* Slim Live System Status Top Bar */}
      <div className="bg-[#2B1E1A] text-[#FAF7F2]">
        <div className="mx-auto flex h-8 max-w-[1280px] items-center justify-between px-6 text-[11px] lg:px-10">
          <span className="truncate text-[#E7DDD6]">
            Worldwide air dispatch from Mumbai · Complimentary shipping thresholds available
          </span>
          <a
            href="#support"
            className="inline-flex shrink-0 items-center gap-1.5 font-medium text-[#FAF7F2] hover:underline whitespace-nowrap"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusDotColor}`} aria-hidden="true" />
            {statusLabel}
          </a>
        </div>
      </div>

      {/* Navigation Bar (Strict 3-Zone Header) */}
      <header className="sticky top-0 z-40 border-b border-[#2B1E1A]/10 bg-[#FAF7F2]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-6 lg:px-10">
          <a
            href="#"
            className="font-display text-[26px] font-semibold tracking-tight text-[#2B1E1A] whitespace-nowrap shrink-0"
          >
            Nira Beauty
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#6B5850] md:flex">
            <a
              href="#skincare"
              className="transition-colors hover:text-[#2B1E1A] whitespace-nowrap shrink-0"
            >
              Skincare
            </a>
            <a
              href="#makeup"
              className="transition-colors hover:text-[#2B1E1A] whitespace-nowrap shrink-0"
            >
              Makeup
            </a>
            <a
              href="#shipping"
              className="transition-colors hover:text-[#2B1E1A] whitespace-nowrap shrink-0"
            >
              Global Shipping
            </a>
            <a
              href="#features"
              className="transition-colors hover:text-[#2B1E1A] whitespace-nowrap shrink-0"
            >
              App Features
            </a>
            <a
              href="#support"
              className="transition-colors hover:text-[#2B1E1A] whitespace-nowrap shrink-0"
            >
              Support
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={scrollToTrial}
              className="hidden rounded-full bg-[#B56B53] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#9E5640] whitespace-nowrap shrink-0 sm:inline-flex cursor-pointer"
            >
              Get the Trial Kit
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded-md p-2 text-[#2B1E1A] hover:bg-[#F2ECE3] md:hidden cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#2B1E1A]/10 bg-[#FAF7F2] px-6 py-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-medium text-[#2B1E1A]">
              {[
                { label: "Skincare", href: "#skincare" },
                { label: "Makeup", href: "#makeup" },
                { label: "Global Shipping", href: "#shipping" },
                { label: "App Features", href: "#features" },
                { label: "Support", href: "#support" },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1"
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToTrial();
                }}
                className="mt-2 h-11 rounded-full bg-[#B56B53] text-sm font-medium text-white cursor-pointer"
              >
                Get the Trial Kit
              </button>
            </nav>
          </div>
        )}
      </header>

      <main>
        <HeroSection
          onClaimTrialKit={scrollToTrial}
          onOpenAnanyaVoice={openAnanyaVoice}
        />

        <FeaturedCategories
          onAskAnanya={(prompt) => openAnanyaChat(prompt)}
          onListenProduct={speakTextWithTts}
          playingTtsId={playingTtsId}
          onStopTts={stopTts}
        />

        <AppFeaturesSection
          onOpenAnanyaChat={openAnanyaChat}
          onOpenAnanyaVoice={openAnanyaVoice}
        />

        <ShippingEstimator
          onAskShipping={(country) =>
            openAnanyaChat(`What are the shipping cost, transit time, and customs details to ${country}?`)
          }
        />

        <TrialOfferBanner onCreateBooking={handleCreateBooking} />

        <SupportSection
          systemStatus={systemStatus}
          tickets={tickets}
          bookings={bookings}
          onUpdateStatus={handleUpdateStatus}
          onOpenAnanyaChat={openAnanyaChat}
          onOpenAnanyaVoice={openAnanyaVoice}
        />
      </main>

      {/* Luxury Editorial Footer */}
      <footer className="border-t border-[#2B1E1A]/10 bg-[#FAF7F2]">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
          <div>
            <p className="font-display text-2xl font-semibold text-[#2B1E1A]">Nira Beauty</p>
            <p className="mt-2.5 text-xs leading-relaxed text-[#6B5850]">
              Indian-crafted skincare and everyday makeup designed for global climates and shipped
              worldwide from Mumbai.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#2B1E1A]">Explore</p>
            <ul className="mt-3 space-y-2 text-xs text-[#6B5850]">
              <li><a href="#skincare" className="hover:text-[#2B1E1A]">Skincare</a></li>
              <li><a href="#makeup" className="hover:text-[#2B1E1A]">Makeup</a></li>
              <li><a href="#features" className="hover:text-[#2B1E1A]">App Features</a></li>
              <li><a href="#trial-offer" className="hover:text-[#2B1E1A]">Discovery Trial Kit</a></li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#2B1E1A]">Policies &amp; Care</p>
            <ul className="mt-3 space-y-2 text-xs text-[#6B5850]">
              <li><a href="#shipping" className="hover:text-[#2B1E1A]">Worldwide Shipping Policy</a></li>
              <li><a href="#support" className="hover:text-[#2B1E1A]">System Status</a></li>
              <li className="tabular-nums">AI Support: 24/7 (Chat &amp; Voice)</li>
              <li className="tabular-nums">Human Support: Mon–Sat, 9 AM–7 PM IST</li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#2B1E1A]">Connect</p>
            <div className="mt-3 flex items-center gap-3 text-[#6B5850]">
              <a
                href="#support"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2B1E1A]/15 hover:border-[#B56B53] hover:text-[#B56B53]"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="#support"
                aria-label="YouTube"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2B1E1A]/15 hover:border-[#B56B53] hover:text-[#B56B53]"
              >
                <Youtube className="h-4 w-4" />
              </a>
              <a
                href="#shipping"
                aria-label="Global Store"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2B1E1A]/15 hover:border-[#B56B53] hover:text-[#B56B53]"
              >
                <Globe className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => openAnanyaChat("I would like to reach customer support by email.")}
                aria-label="Contact Support"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2B1E1A]/15 hover:border-[#B56B53] hover:text-[#B56B53] cursor-pointer"
              >
                <Mail className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-[#2B1E1A]/8 py-5 text-center text-xs text-[#8C7A72]">
          © {new Date().getFullYear()} Nira Beauty, Mumbai, India. All rights reserved.
        </div>
      </footer>

      {/* Fixed Bottom-Right Floating AI Chatbot & Voice Agent Widget ("Ananya") */}
      <AnanyaWidget
        isOpen={widgetOpen}
        mode={widgetMode}
        onToggleOpen={() => setWidgetOpen((prev) => !prev)}
        onClose={() => setWidgetOpen(false)}
        onModeChange={setWidgetMode}
        chatMessages={chatMessages}
        chatLoading={chatLoading}
        onSendChat={sendChatMessage}
        callStatus={callStatus}
        callError={callError}
        micDenied={micDenied}
        isMuted={isMuted}
        isAgentSpeaking={isAgentSpeaking}
        isThinking={isThinking}
        callDurationSec={callDurationSec}
        selectedVoice={selectedVoice}
        voices={voices}
        onVoiceChange={setSelectedVoice}
        voiceTranscript={voiceTranscript}
        onStartCall={startCall}
        onEndCall={endCall}
        onToggleMute={() => setIsMuted((m) => !m)}
        onClearCallError={() => setCallError(null)}
        getMicLevel={() => micLevelRef.current}
        getAgentLevel={() => playerRef.current?.getLevel() ?? 0}
        onSpeakTts={speakTextWithTts}
        playingTtsId={playingTtsId}
        onStopTts={stopTts}
        systemStatus={systemStatus}
      />
    </div>
  );
}
