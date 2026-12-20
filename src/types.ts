export type CallStatus = "idle" | "connecting" | "connected" | "error";

export type SystemStateMode = "operational" | "degraded" | "maintenance";

export interface SystemStatusState {
  overall: SystemStateMode;
  summary: string;
  expectedResolution: string;
  updatedAt: string;
  services: {
    storefront: SystemStateMode;
    checkout: SystemStateMode;
    shadeFinder: SystemStateMode;
    orderTracking: SystemStateMode;
  };
}

export interface SupportTicket {
  id: string;
  customerName: string;
  email: string;
  country: string;
  category: "technical" | "refund_damaged" | "shipping" | "callback";
  description: string;
  status: "open" | "resolved";
  source: "voice_call" | "web_form";
  createdAt: string;
}

export interface BookingRecord {
  id: string;
  type: "trial_kit" | "consultation";
  contact: string;
  name: string;
  country: string;
  preferredSlot?: string;
  notes?: string;
  createdAt: string;
}

export interface VoiceOption {
  id: string;
  display_name: string;
  gender: string;
  description: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "tool";
  text: string;
  timestamp: string;
  toolName?: string;
}

export interface TranscriptEntry {
  id: string;
  role: "caller" | "agent" | "tool" | "system";
  text: string;
  timestamp: string;
  toolName?: string;
}

export interface ProductItem {
  id: string;
  name: string;
  category: string;
  group: "Skincare" | "Makeup";
  needLabel: string;
  priceInr: number;
  priceUsd: number;
  volume: string;
  image?: string;
  finishNote: string;
  summary: string;
  spokenDescription: string;
  ingredientsNote: string;
}

export interface ShippingRateRow {
  country: string;
  code: string;
  region: "Domestic" | "International";
  transitDays: string;
  startingCost: string;
  startingInr: string;
  freeAbove: string;
  courier: string;
  customsNote: string;
}
