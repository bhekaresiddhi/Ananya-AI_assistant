import { useEffect, useRef, useState } from "react";
import {
  FileText,
  MessageCircle,
  Mic,
  MicOff,
  PhoneOff,
  Play,
  Send,
  Square,
  Volume2,
  Wrench,
  X,
} from "lucide-react";
import type {
  CallStatus,
  ChatMessage,
  SystemStatusState,
  TranscriptEntry,
  VoiceOption,
} from "../types";
import { ANANYA_CHAT_STARTERS } from "../data/brandData";

interface AnanyaWidgetProps {
  isOpen: boolean;
  mode: "chat" | "voice";
  onToggleOpen: () => void;
  onClose: () => void;
  onModeChange: (mode: "chat" | "voice") => void;
  // Chat
  chatMessages: ChatMessage[];
  chatLoading: boolean;
  onSendChat: (text: string) => Promise<void>;
  // Voice (Gemini Live API)
  callStatus: CallStatus;
  callError: string | null;
  micDenied: boolean;
  isMuted: boolean;
  isAgentSpeaking: boolean;
  isThinking: boolean;
  callDurationSec: number;
  selectedVoice: string;
  voices: VoiceOption[];
  onVoiceChange: (voiceId: string) => void;
  voiceTranscript: TranscriptEntry[];
  onStartCall: () => Promise<void>;
  onEndCall: () => void;
  onToggleMute: () => void;
  onClearCallError: () => void;
  getMicLevel: () => number;
  getAgentLevel: () => number;
  // TTS
  onSpeakTts: (id: string, text: string) => Promise<void>;
  playingTtsId: string | null;
  onStopTts: () => void;
  // System status
  systemStatus: SystemStatusState | null;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function AnanyaWidget({
  isOpen,
  mode,
  onToggleOpen,
  onClose,
  onModeChange,
  chatMessages,
  chatLoading,
  onSendChat,
  callStatus,
  callError,
  micDenied,
  isMuted,
  isAgentSpeaking,
  isThinking,
  callDurationSec,
  selectedVoice,
  voices,
  onVoiceChange,
  voiceTranscript,
  onStartCall,
  onEndCall,
  onToggleMute,
  onClearCallError,
  getMicLevel,
  getAgentLevel,
  onSpeakTts,
  playingTtsId,
  onStopTts,
  systemStatus,
}: AnanyaWidgetProps) {
  const [input, setInput] = useState("");
  const [showLiveTranscript, setShowLiveTranscript] = useState(true);
  const [orbScale, setOrbScale] = useState(1);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Escape key closes panel
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && mode === "chat") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [chatMessages.length, chatLoading, isOpen, mode]);

  useEffect(() => {
    if (isOpen && mode === "voice" && showLiveTranscript) {
      transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [voiceTranscript.length, isOpen, mode, showLiveTranscript]);

  // Smooth real-time orb scaling driven by live audio amplitude
  useEffect(() => {
    if (!isOpen || mode !== "voice" || callStatus !== "connected") {
      setOrbScale(1);
      return;
    }

    let rafId = 0;
    const tick = () => {
      const level = Math.max(getAgentLevel(), getMicLevel());
      setOrbScale(1 + Math.min(0.32, level * 0.42));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, mode, callStatus, getAgentLevel, getMicLevel]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || chatLoading) return;
    setInput("");
    void onSendChat(trimmed);
  };

  const isCallActive = callStatus === "connected" || callStatus === "connecting";
  const voiceStateLabel =
    callStatus === "connecting"
      ? "Connecting..."
      : callStatus === "connected"
      ? isAgentSpeaking
        ? "Speaking"
        : isThinking
        ? "Thinking..."
        : isMuted
        ? "Muted"
        : "Listening"
      : "Ready to talk";

  const isOnline = systemStatus?.overall !== "maintenance";

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end sm:right-6 sm:bottom-6">
      {/* Expanded Floating Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="false"
        aria-label="Ananya — Nira Beauty Assistant"
        aria-hidden={!isOpen}
        className={`mb-3 flex w-[calc(100vw-2rem)] max-w-[392px] flex-col overflow-hidden rounded-2xl border border-[#2B1E1A]/12 bg-[#FAF7F2] shadow-[0_24px_60px_rgba(43,30,26,0.22)] transition-all duration-200 origin-bottom-right ${
          isOpen
            ? "pointer-events-auto h-[min(600px,calc(100vh-6.5rem))] translate-y-0 scale-100 opacity-100"
            : "pointer-events-none h-0 translate-y-3 scale-95 opacity-0"
        }`}
      >
        {/* Panel Header */}
        <div className="border-b border-[#2B1E1A]/10 bg-[#2B1E1A] px-4 py-3.5 text-[#FAF7F2]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#B56B53] font-display text-lg font-semibold text-white">
                A
                <span
                  className={`absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-[#2B1E1A] ${
                    isOnline ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  Ananya — Nira Beauty Assistant
                </p>
                <p className="text-[11px] text-[#E7DDD6]">
                  {isOnline ? "Online · 24/7 Chat & Voice" : "Online · Checkout Maintenance"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-[#E7DDD6] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Close Ananya widget"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Chat / Voice Mode Toggle */}
          <div className="mt-3 flex rounded-full bg-white/10 p-1">
            <button
              type="button"
              onClick={() => onModeChange("chat")}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === "chat"
                  ? "bg-[#FAF7F2] text-[#2B1E1A]"
                  : "text-[#E7DDD6] hover:text-white"
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Chat Mode
            </button>
            <button
              type="button"
              onClick={() => onModeChange("voice")}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === "voice"
                  ? "bg-[#FAF7F2] text-[#2B1E1A]"
                  : "text-[#E7DDD6] hover:text-white"
              }`}
            >
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              Voice Mode
            </button>
          </div>
        </div>

        {/* CHAT MODE */}
        {mode === "chat" && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {chatMessages.map((msg) => {
                if (msg.role === "tool") {
                  return (
                    <div
                      key={msg.id}
                      className="flex items-center gap-1.5 px-1 text-[11px] text-[#6B5850]"
                    >
                      <Wrench className="h-3 w-3 shrink-0 text-[#B56B53]" aria-hidden="true" />
                      <span>{msg.text}</span>
                    </div>
                  );
                }

                const isAssistant = msg.role === "assistant";
                const isPlaying = playingTtsId === msg.id;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isAssistant ? "items-start" : "items-end"}`}
                  >
                    <div
                      className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        isAssistant
                          ? "rounded-tl-sm bg-[#F2ECE3] text-[#2B1E1A]"
                          : "rounded-tr-sm bg-[#B56B53] text-white"
                      }`}
                    >
                      {msg.text}
                    </div>
                    <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-[#8C7A72]">
                      <span className="font-mono tabular-nums">{msg.timestamp}</span>
                      {isAssistant && (
                        <button
                          type="button"
                          onClick={() =>
                            isPlaying ? onStopTts() : void onSpeakTts(msg.id, msg.text)
                          }
                          className="inline-flex items-center gap-1 font-sans text-[11px] font-medium text-[#B56B53] hover:underline cursor-pointer"
                          aria-label={isPlaying ? "Stop audio" : "Listen to reply"}
                        >
                          {isPlaying ? (
                            <>
                              <Square className="h-2.5 w-2.5" /> Stop
                            </>
                          ) : (
                            <>
                              <Play className="h-2.5 w-2.5" /> Listen
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {chatLoading && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-tl-sm bg-[#F2ECE3] px-4 py-2.5 text-xs text-[#6B5850]">
                    Ananya is typing...
                  </div>
                </div>
              )}

              {/* Quick-action starter chips when chat is fresh */}
              {chatMessages.length <= 2 && !chatLoading && (
                <div className="pt-2">
                  <p className="mb-2 text-[11px] font-medium text-[#6B5850]">Quick questions</p>
                  <div className="flex flex-wrap gap-1.5">
                    {ANANYA_CHAT_STARTERS.map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        onClick={() => void onSendChat(starter)}
                        className="rounded-full border border-[#B56B53]/30 bg-white px-3 py-1.5 text-xs text-[#2B1E1A] transition-colors hover:border-[#B56B53] hover:bg-[#F2ECE3] cursor-pointer"
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={handleChatSubmit}
              className="flex items-center gap-2 border-t border-[#2B1E1A]/10 bg-white p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about products, shipping, or help..."
                className="h-10 flex-1 rounded-full border border-[#2B1E1A]/15 bg-[#FAF7F2] px-4 text-xs text-[#2B1E1A] placeholder:text-[#8C7A72]"
              />
              <button
                type="submit"
                disabled={!input.trim() || chatLoading}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#B56B53] text-white transition-colors hover:bg-[#9E5640] disabled:opacity-45 cursor-pointer"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {/* VOICE MODE */}
        {mode === "voice" && (
          <div className="flex min-h-0 flex-1 flex-col bg-[#FAF7F2]">
            {/* Voice Selector Row */}
            <div className="flex items-center justify-between border-b border-[#2B1E1A]/8 px-4 py-2.5 text-xs">
              <label className="flex items-center gap-2 text-[#6B5850]">
                <span>Voice</span>
                <select
                  value={selectedVoice}
                  onChange={(e) => onVoiceChange(e.target.value)}
                  disabled={isCallActive}
                  className="rounded-md border border-[#2B1E1A]/15 bg-white px-2 py-1 text-xs font-medium text-[#2B1E1A] disabled:opacity-60"
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.display_name}
                    </option>
                  ))}
                </select>
              </label>

              <span className="font-mono text-[11px] tabular-nums text-[#6B5850]">
                {formatDuration(callDurationSec)}
              </span>
            </div>

            {/* Central Animated Orb / Waveform */}
            <div className="flex flex-col items-center justify-center px-6 py-7 text-center">
              <div className="relative flex h-28 w-28 items-center justify-center">
                <div
                  className={`absolute inset-0 rounded-full transition-transform duration-150 ${
                    isAgentSpeaking
                      ? "bg-[#B56B53]/25"
                      : callStatus === "connected"
                      ? "bg-[#E9D9D2]"
                      : "bg-[#F2ECE3] animate-orb-idle"
                  }`}
                  style={{ transform: `scale(${orbScale})` }}
                  aria-hidden="true"
                />
                <div
                  className={`relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-md transition-colors duration-200 ${
                    callStatus === "connected"
                      ? isAgentSpeaking
                        ? "bg-[#B56B53]"
                        : isMuted
                        ? "bg-[#6B5850]"
                        : "bg-[#2B1E1A]"
                      : "bg-[#B56B53]"
                  }`}
                >
                  {isAgentSpeaking ? (
                    <Volume2 className="h-8 w-8" aria-hidden="true" />
                  ) : isMuted ? (
                    <MicOff className="h-8 w-8" aria-hidden="true" />
                  ) : (
                    <Mic className="h-8 w-8" aria-hidden="true" />
                  )}
                </div>
              </div>

              <p className="mt-4 text-sm font-semibold text-[#2B1E1A]">{voiceStateLabel}</p>
              <p className="mt-1 max-w-[260px] text-xs text-[#6B5850]">
                {callStatus === "connected"
                  ? "Speak naturally with Ananya about skincare, shipping, or website help."
                  : "Start a real-time phone-style conversation with Ananya using your microphone."}
              </p>

              {/* Mic Denied Fallback State */}
              {micDenied && (
                <div className="mt-4 w-full rounded-xl border border-[#B56B53]/30 bg-[#F2ECE3] p-3 text-left text-xs text-[#2B1E1A]">
                  <p className="font-semibold">Microphone access unavailable</p>
                  <p className="mt-1 text-[#6B5850]">
                    Please allow microphone access in your browser settings, or continue typing in
                    Chat Mode.
                  </p>
                  <button
                    type="button"
                    onClick={() => onModeChange("chat")}
                    className="mt-2 font-semibold text-[#B56B53] hover:underline cursor-pointer"
                  >
                    Switch to Chat Mode
                  </button>
                </div>
              )}

              {callError && !micDenied && (
                <div
                  role="alert"
                  className="mt-4 flex w-full items-start justify-between gap-2 rounded-xl border border-[#991B1B]/25 bg-[#FEF2F2] p-3 text-left text-xs text-[#7F1D1D]"
                >
                  <span>{callError}</span>
                  <button
                    type="button"
                    onClick={onClearCallError}
                    className="shrink-0 cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Call Controls */}
              <div className="mt-5 flex items-center gap-2.5">
                {!isCallActive ? (
                  <button
                    type="button"
                    onClick={() => void onStartCall()}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#B56B53] px-6 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#9E5640] cursor-pointer"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    Start Voice Call
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onToggleMute}
                      className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-medium cursor-pointer ${
                        isMuted
                          ? "border-[#2B1E1A] bg-[#2B1E1A] text-white"
                          : "border-[#2B1E1A]/20 bg-white text-[#2B1E1A]"
                      }`}
                    >
                      {isMuted ? (
                        <MicOff className="h-3.5 w-3.5" />
                      ) : (
                        <Mic className="h-3.5 w-3.5" />
                      )}
                      {isMuted ? "Unmute" : "Mute"}
                    </button>

                    <button
                      type="button"
                      onClick={onEndCall}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#991B1B] px-4 text-xs font-medium text-white hover:bg-[#7F1D1D] cursor-pointer"
                    >
                      <PhoneOff className="h-3.5 w-3.5" />
                      End Call
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setShowLiveTranscript((prev) => !prev)}
                  className="inline-flex h-10 items-center gap-1 rounded-full border border-[#2B1E1A]/15 bg-white px-3 text-xs text-[#6B5850] hover:text-[#2B1E1A] cursor-pointer"
                  aria-label="Toggle live transcript"
                  aria-pressed={showLiveTranscript}
                >
                  <FileText className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Collapsible Live Transcript */}
            {showLiveTranscript && (
              <div className="min-h-0 flex-1 overflow-y-auto border-t border-[#2B1E1A]/10 bg-white px-4 py-3">
                {voiceTranscript.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#8C7A72]">
                    Live voice captions appear here once your call begins.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {voiceTranscript.map((entry) => (
                      <div key={entry.id} className="text-xs leading-relaxed">
                        {entry.role === "tool" ? (
                          <p className="flex items-center gap-1.5 text-[11px] text-[#B56B53]">
                            <Wrench className="h-3 w-3 shrink-0" />
                            {entry.text}
                          </p>
                        ) : entry.role === "system" ? (
                          <p className="text-center text-[11px] text-[#8C7A72]">{entry.text}</p>
                        ) : (
                          <p className="text-[#2B1E1A]">
                            <span className="mr-1.5 font-semibold">
                              {entry.role === "agent" ? "Ananya:" : "You:"}
                            </span>
                            {entry.text}
                          </p>
                        )}
                      </div>
                    ))}
                    <div ref={transcriptEndRef} />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Minimised Floating Trigger Button with Tooltip */}
      <div className="group relative flex items-center">
        {!isOpen && (
          <span
            role="tooltip"
            className="pointer-events-none mr-3 hidden rounded-full bg-[#2B1E1A] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] shadow-md transition-opacity duration-150 group-hover:opacity-100 sm:block"
          >
            Chat or Talk with Ananya
          </span>
        )}

        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          aria-label={isOpen ? "Close Ananya assistant" : "Chat or Talk with Ananya"}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[#B56B53] text-white shadow-[0_10px_28px_rgba(181,107,83,0.48)] transition-transform duration-150 hover:scale-105 hover:bg-[#9E5640] cursor-pointer"
        >
          {isOpen ? (
            <X className="h-6 w-6" aria-hidden="true" />
          ) : (
            <MessageCircle className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
