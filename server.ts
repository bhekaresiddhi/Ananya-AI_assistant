import "dotenv/config";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import { WebSocketServer, WebSocket } from "ws";
import {
  GoogleGenAI,
  Modality,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

// Dedicated module-scope clients configured with v1beta and build User-Agent
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// ---- Domain Knowledge (Single Source of Truth on Server) ----

interface ProductEntry {
  id: string;
  name: string;
  category: string;
  group: "Skincare" | "Sun Protection" | "Makeup";
  priceInr: number;
  priceUsd: number;
  volume: string;
  needs: string[];
  summary: string;
  ingredientsNote: string;
}

const PRODUCT_CATALOG: ProductEntry[] = [
  {
    id: "kumkumadi-glow-serum",
    name: "Saffron and Vitamin C Glow Serum",
    category: "Serums",
    group: "Skincare",
    priceInr: 1850,
    priceUsd: 24,
    volume: "30 ml",
    needs: ["brightness", "dullness", "daily skincare", "glow", "even tone", "serum"],
    summary:
      "Lightweight daily brightening serum formulated with gentle stabilized vitamin C and Kashmiri saffron extract for balanced radiance.",
    ingredientsNote:
      "Full ingredient list is available on each product page. For sensitive skin or severe allergies, consult a dermatologist before use.",
  },
  {
    id: "cloud-barrier-moisturiser",
    name: "Ceramide Cloud Barrier Moisturiser",
    category: "Moisturisers",
    group: "Skincare",
    priceInr: 1450,
    priceUsd: 19,
    volume: "50 ml",
    needs: ["hydration", "dry skin", "daily skincare", "moisturiser", "barrier", "moisturizer"],
    summary:
      "Plush everyday moisturiser crafted with oat ceramides and squalane to lock in lasting hydration without a heavy finish.",
    ingredientsNote:
      "Fragrance-free daily formula. Always review the complete ingredient panel on our website if you have known sensitivities.",
  },
  {
    id: "mineral-dew-sunscreen",
    name: "Botanical Mineral Fluid SPF 50",
    category: "Sunscreens",
    group: "Sun Protection",
    priceInr: 1150,
    priceUsd: 15,
    volume: "50 ml",
    needs: ["sun protection", "spf", "sunscreen", "outdoor", "no white cast", "daily skincare"],
    summary:
      "Broad-spectrum PA four plus mineral fluid designed to blend effortlessly on warm and deep undertones without chalky residue.",
    ingredientsNote:
      "Non-tinted lightweight daily fluid. Check the ingredient sheet on our website for exact UV filter percentages.",
  },
  {
    id: "silk-skin-foundation",
    name: "Luminous Silk Skin Foundation",
    category: "Foundations",
    group: "Makeup",
    priceInr: 2100,
    priceUsd: 27,
    volume: "30 ml",
    needs: ["everyday makeup", "foundation", "base", "medium coverage", "shade"],
    summary:
      "Breathable buildable foundation in twenty-eight undertone-matched shades tailored for Indian and global complexions.",
    ingredientsNote:
      "Use our online Shade Finder tool for quick undertone matching across cool, neutral, warm, and olive shades.",
  },
  {
    id: "velvet-rose-lipstick",
    name: "Soft Velvet Matte Lipstick",
    category: "Lipsticks",
    group: "Makeup",
    priceInr: 980,
    priceUsd: 13,
    volume: "3.8 g",
    needs: ["everyday makeup", "lipstick", "lip color", "matte", "comfort"],
    summary:
      "Cushiony matte lipstick enriched with kokum butter for comfortable all-day color across twelve versatile everyday tones.",
    ingredientsNote:
      "Crafted without mineral oils. Refer to the product page for full pigment and botanical butter details.",
  },
  {
    id: "kohl-eye-pencil",
    name: "Intense Botanical Kajal and Eye Pencil",
    category: "Eye Makeup",
    group: "Makeup",
    priceInr: 690,
    priceUsd: 9,
    volume: "1.2 g",
    needs: ["everyday makeup", "eye makeup", "kajal", "eyeliner", "smudge-proof"],
    summary:
      "Smooth-glide charcoal black kajal pencil inspired by classic Indian craft, formulated for comfortable daily eye definition.",
    ingredientsNote:
      "If you experience eye irritation or medical eye conditions, please consult an eye specialist and review our ingredient listing.",
  },
  {
    id: "rosewater-cleanser",
    name: "Kannauj Rose Gentle Gel Cleanser",
    category: "Daily Skincare",
    group: "Skincare",
    priceInr: 890,
    priceUsd: 12,
    volume: "120 ml",
    needs: ["daily skincare", "cleanser", "wash", "gentle", "hydration"],
    summary:
      "Low-foam everyday gel cleanser infused with hydro-distilled Kannauj rosewater to lift sunscreen and impurities gently.",
    ingredientsNote:
      "Soap-free pH balanced cleanser. Full ingredient breakdown is posted on our website.",
  },
  {
    id: "niacinamide-clarifying-serum",
    name: "Niacinamide Five Percent Balancing Serum",
    category: "Serums",
    group: "Skincare",
    priceInr: 1350,
    priceUsd: 18,
    volume: "30 ml",
    needs: ["oil control", "pores", "texture", "daily skincare", "serum", "combination skin"],
    summary:
      "Gentle balancing serum made for combination and oily skin routines, absorbing smoothly underneath moisturiser and sunscreen.",
    ingredientsNote:
      "Do not substitute for dermatological care. Check the product ingredient list on our website before adding new actives.",
  },
];

interface ShippingZone {
  country: string;
  aliases: string[];
  region: string;
  transitDays: string;
  standardRateDisplay: string;
  spokenRate: string;
  freeThreshold: string;
  spokenFreeThreshold: string;
  customsNote: string;
}

const SHIPPING_ZONES: ShippingZone[] = [
  {
    country: "India",
    aliases: ["india", "domestic", "mumbai", "delhi", "bangalore", "bengaluru", "pune", "chennai", "hyderabad", "kolkata", "in"],
    region: "Domestic",
    transitDays: "3 to 5 business days",
    standardRateDisplay: "₹120 (Free above ₹1,500)",
    spokenRate: "one hundred twenty rupees, or free on orders above fifteen hundred rupees",
    freeThreshold: "₹1,500",
    spokenFreeThreshold: "fifteen hundred rupees",
    customsNote: "All domestic orders ship directly from our Mumbai warehouse with no customs charges.",
  },
  {
    country: "United States",
    aliases: ["us", "usa", "united states", "america", "new york", "california"],
    region: "International",
    transitDays: "7 to 12 business days",
    standardRateDisplay: "$18 (Free above $120)",
    spokenRate: "eighteen dollars, or free on orders above one hundred twenty dollars",
    freeThreshold: "$120",
    spokenFreeThreshold: "one hundred twenty dollars",
    customsNote: "Customs duties or import taxes, if applicable, are handled according to United States import rules.",
  },
  {
    country: "United Kingdom",
    aliases: ["uk", "united kingdom", "britain", "england", "london", "scotland"],
    region: "International",
    transitDays: "7 to 12 business days",
    standardRateDisplay: "$16 / ₹1,350 (Free above $110)",
    spokenRate: "sixteen dollars, which is roughly thirteen hundred fifty rupees, or free above one hundred ten dollars",
    freeThreshold: "$110",
    spokenFreeThreshold: "one hundred ten dollars",
    customsNote: "Customs duties or VAT, if applicable, are handled according to United Kingdom import regulations.",
  },
  {
    country: "United Arab Emirates",
    aliases: ["uae", "dubai", "abu dhabi", "sharjah", "united arab emirates", "emirates"],
    region: "International",
    transitDays: "5 to 8 business days",
    standardRateDisplay: "$12 / ₹1,000 (Free above $90)",
    spokenRate: "twelve dollars, around one thousand rupees, or free on orders above ninety dollars",
    freeThreshold: "$90",
    spokenFreeThreshold: "ninety dollars",
    customsNote: "Any destination customs duties or import fees follow United Arab Emirates rules.",
  },
  {
    country: "Europe",
    aliases: ["europe", "eu", "germany", "france", "netherlands", "italy", "spain", "sweden", "ireland", "belgium", "switzerland"],
    region: "International",
    transitDays: "8 to 14 business days",
    standardRateDisplay: "$20 / ₹1,680 (Free above $130)",
    spokenRate: "twenty dollars, around sixteen hundred eighty rupees, or free above one hundred thirty dollars",
    freeThreshold: "$130",
    spokenFreeThreshold: "one hundred thirty dollars",
    customsNote: "Customs duties or VAT are collected according to the destination European country's import rules.",
  },
  {
    country: "Canada",
    aliases: ["canada", "toronto", "vancouver", "montreal"],
    region: "International",
    transitDays: "8 to 14 business days",
    standardRateDisplay: "$19 / ₹1,600 (Free above $125)",
    spokenRate: "nineteen dollars, around sixteen hundred rupees, or free above one hundred twenty-five dollars",
    freeThreshold: "$125",
    spokenFreeThreshold: "one hundred twenty-five dollars",
    customsNote: "Any import taxes or customs duties follow Canadian border regulations.",
  },
  {
    country: "Singapore",
    aliases: ["singapore", "sg"],
    region: "International",
    transitDays: "5 to 9 business days",
    standardRateDisplay: "$11 / ₹920 (Free above $85)",
    spokenRate: "eleven dollars, roughly nine hundred twenty rupees, or free above eighty-five dollars",
    freeThreshold: "$85",
    spokenFreeThreshold: "eighty-five dollars",
    customsNote: "Customs duties or GST, if applicable, follow Singapore import regulations.",
  },
  {
    country: "Australia",
    aliases: ["australia", "sydney", "melbourne", "brisbane", "au"],
    region: "International",
    transitDays: "9 to 14 business days",
    standardRateDisplay: "$22 / ₹1,850 (Free above $135)",
    spokenRate: "twenty-two dollars, around eighteen hundred fifty rupees, or free above one hundred thirty-five dollars",
    freeThreshold: "$135",
    spokenFreeThreshold: "one hundred thirty-five dollars",
    customsNote: "Any import duties or taxes are handled according to Australian customs rules.",
  },
];

// ---- Live Mutable Application State ----

interface SystemStatusState {
  overall: "operational" | "degraded" | "maintenance";
  summary: string;
  expectedResolution: string;
  updatedAt: string;
  services: {
    storefront: "operational" | "degraded" | "maintenance";
    checkout: "operational" | "degraded" | "maintenance";
    shadeFinder: "operational" | "degraded" | "maintenance";
    orderTracking: "operational" | "degraded" | "maintenance";
  };
}

let systemStatus: SystemStatusState = {
  overall: "operational",
  summary: "All website services, checkout, shade finder, and order tracking are running normally.",
  expectedResolution: "No active downtime.",
  updatedAt: new Date().toISOString(),
  services: {
    storefront: "operational",
    checkout: "operational",
    shadeFinder: "operational",
    orderTracking: "operational",
  },
};

interface SupportTicket {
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

const supportTickets: SupportTicket[] = [
  {
    id: "NB-4081",
    customerName: "Priya Menon",
    email: "priya.menon@example.com",
    country: "United Kingdom",
    category: "shipping",
    description: "Requested invoice copy with HS code for London customs clearance on order NB-2219.",
    status: "open",
    source: "voice_call",
    createdAt: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
  },
];

interface BookingRecord {
  id: string;
  type: "trial_kit" | "consultation";
  contact: string;
  name: string;
  country: string;
  preferredSlot?: string;
  notes?: string;
  createdAt: string;
}

const bookings: BookingRecord[] = [];

const activeWebSockets = new Set<WebSocket>();

function broadcastEvent(payload: Record<string, unknown>) {
  const message = JSON.stringify(payload);
  for (const client of activeWebSockets) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

function makeTicketId(): string {
  return `NB-${Math.floor(4100 + Math.random() * 5800)}`;
}

function makeBookingId(type: "trial_kit" | "consultation"): string {
  const prefix = type === "trial_kit" ? "TRIAL" : "CONS";
  return `${prefix}-${Math.floor(1200 + Math.random() * 8600)}`;
}

// ---- Tool Declarations for Gemini Live API ----

const liveTools: FunctionDeclaration[] = [
  {
    name: "search_products",
    description:
      "Search Nira Beauty's skincare and makeup product catalog by category or general customer need (for example hydration, sun protection, everyday makeup, serum, moisturiser, sunscreen, lipstick, foundation, or eye makeup).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: "Product name, category, or general beauty need.",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_shipping_rate",
    description:
      "Fetch shipping cost, transit times, free-shipping threshold, and customs note for a specific country or India domestic delivery.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        country: {
          type: Type.STRING,
          description: "The country the caller is ordering from, such as India, United States, United Kingdom, UAE, Europe, Canada, Singapore, or Australia.",
        },
      },
      required: ["country"],
    },
  },
  {
    name: "get_website_status",
    description:
      "Check the current live system status of the Nira Beauty website, including storefront, checkout, shade finder, and order tracking.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "get_support_hours",
    description:
      "Return automated voice concierge hours and human customer support team operating hours.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "create_support_ticket",
    description:
      "Log a priority callback or technical escalation ticket when an issue cannot be solved with basic troubleshooting, or when a caller asks for a human callback, refund, or damaged-order help.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: {
          type: Type.STRING,
          description: "Caller's full name.",
        },
        email: {
          type: Type.STRING,
          description: "Caller's email address for confirmation and follow-up.",
        },
        country: {
          type: Type.STRING,
          description: "Caller's country if provided.",
        },
        category: {
          type: Type.STRING,
          description: "One of: technical, refund_damaged, shipping, callback.",
        },
        description: {
          type: Type.STRING,
          description: "Brief summary of the issue or callback request.",
        },
      },
      required: ["customerName", "email", "description"],
    },
  },
  {
    name: "book_trial_or_consult",
    description:
      "Claim the reduced-price Nira Discovery Trial Kit or book a complimentary 1-on-1 virtual skincare or shade consultation for a customer.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: {
          type: Type.STRING,
          description: "Either trial_kit or consultation.",
        },
        name: {
          type: Type.STRING,
          description: "Customer full name.",
        },
        contact: {
          type: Type.STRING,
          description: "Email address or phone number.",
        },
        country: {
          type: Type.STRING,
          description: "Customer country.",
        },
        preferredSlot: {
          type: Type.STRING,
          description: "Optional preferred day or time for a virtual consult.",
        },
        notes: {
          type: Type.STRING,
          description: "Optional skin goals, shade questions, or kit preferences.",
        },
      },
      required: ["type", "contact"],
    },
  },
];

function executeLiveTool(
  name: string,
  args: Record<string, unknown> | undefined
): { result: Record<string, unknown>; uiSummary: string; createdTicket?: SupportTicket } {
  const safeArgs = args ?? {};

  if (name === "search_products") {
    const rawQuery = String(safeArgs.query ?? "").trim().toLowerCase();
    const tokens = rawQuery.split(/\s+/).filter(Boolean);
    const matches = PRODUCT_CATALOG.filter((p) => {
      const haystack = `${p.name} ${p.category} ${p.group} ${p.summary} ${p.needs.join(" ")}`.toLowerCase();
      return tokens.length === 0 || tokens.some((t) => haystack.includes(t));
    }).slice(0, 4);

    if (matches.length === 0) {
      return {
        uiSummary: `Searched catalog for "${rawQuery || "all products"}" (showing core range)`,
        result: {
          found: false,
          coreCategories: [
            "daily skincare",
            "serums",
            "moisturisers",
            "sunscreens",
            "lipsticks",
            "foundations",
            "eye makeup",
          ],
          note: "No exact match found. Offer our main categories or connect with the support team.",
        },
      };
    }

    return {
      uiSummary: `Found ${matches.length} product${matches.length === 1 ? "" : "s"} for "${rawQuery}"`,
      result: {
        found: true,
        products: matches.map((m) => ({
          name: m.name,
          category: m.category,
          spokenPriceIndia: `${m.priceInr} rupees`,
          spokenPriceUsd: `${m.priceUsd} dollars`,
          volume: m.volume,
          summary: m.summary,
          ingredientsNote: m.ingredientsNote,
        })),
      },
    };
  }

  if (name === "get_shipping_rate") {
    const rawCountry = String(safeArgs.country ?? "").trim().toLowerCase();
    const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const zone =
      SHIPPING_ZONES.find((z) => z.country.toLowerCase() === rawCountry) ||
      SHIPPING_ZONES.find((z) => z.aliases.some((alias) => alias === rawCountry)) ||
      SHIPPING_ZONES.find((z) =>
        z.aliases.some(
          (alias) =>
            alias.length >= 3 &&
            new RegExp(`\\b${escapeRegex(alias)}\\b`, "i").test(rawCountry)
        )
      );

    if (!zone) {
      return {
        uiSummary: `Checked shipping for "${String(safeArgs.country ?? "unknown")}" (needs team confirmation)`,
        result: {
          exactRateAvailable: false,
          requestedCountry: String(safeArgs.country ?? ""),
          guidance:
            "We ship worldwide from India, usually seven to fourteen business days internationally. I do not have the exact shipping figure for that country right now, so say you can connect them with our support team or have them email the details. Remind them customs duties follow destination country rules.",
        },
      };
    }

    return {
      uiSummary: `Shipping quote for ${zone.country} · ${zone.transitDays}`,
      result: {
        exactRateAvailable: true,
        country: zone.country,
        region: zone.region,
        transitDays: zone.transitDays,
        spokenRate: zone.spokenRate,
        freeShippingThreshold: zone.spokenFreeThreshold,
        customsNote: zone.customsNote,
      },
    };
  }

  if (name === "get_website_status") {
    return {
      uiSummary: `Website status: ${systemStatus.overall}`,
      result: {
        overallStatus: systemStatus.overall,
        summary: systemStatus.summary,
        expectedResolution: systemStatus.expectedResolution,
        services: systemStatus.services,
        features: [
          "shade finder",
          "skin-type quiz",
          "order tracking",
          "multi-currency checkout",
          "international payment options",
          "wishlists",
        ],
        troubleshootingSteps:
          "Ask the caller to refresh the page, clear browser cache, or try another browser. If checkout or login still fails, offer to collect their name, email, and issue description to escalate to tech support.",
      },
    };
  }

  if (name === "get_support_hours") {
    return {
      uiSummary: "Retrieved voice & human support hours",
      result: {
        automatedVoiceSupport: "Available twenty-four hours a day, seven days a week.",
        humanSupportTeam: "Monday to Saturday, nine AM to seven PM Indian Standard Time.",
      },
    };
  }

  if (name === "create_support_ticket") {
    const rawCategory = String(safeArgs.category ?? "callback").toLowerCase();
    const category: SupportTicket["category"] =
      rawCategory === "technical" ||
      rawCategory === "refund_damaged" ||
      rawCategory === "shipping"
        ? rawCategory
        : "callback";

    const ticket: SupportTicket = {
      id: makeTicketId(),
      customerName: String(safeArgs.customerName ?? "Caller").trim() || "Caller",
      email: String(safeArgs.email ?? "").trim() || "pending@example.com",
      country: String(safeArgs.country ?? "Not specified").trim() || "Not specified",
      category,
      description: String(safeArgs.description ?? "Customer requested support follow-up.").trim(),
      status: "open",
      source: "voice_call",
      createdAt: new Date().toISOString(),
    };

    supportTickets.unshift(ticket);
    broadcastEvent({ type: "ticket_created", ticket });

    return {
      uiSummary: `Logged escalation ticket ${ticket.id} for ${ticket.customerName}`,
      createdTicket: ticket,
      result: {
        success: true,
        ticketId: ticket.id,
        message: `Ticket ${ticket.id} has been logged for our team to follow up via email at ${ticket.email}.`,
      },
    };
  }

  if (name === "book_trial_or_consult") {
    const type: BookingRecord["type"] =
      String(safeArgs.type ?? "").toLowerCase().includes("consult")
        ? "consultation"
        : "trial_kit";

    const booking: BookingRecord = {
      id: makeBookingId(type),
      type,
      name: String(safeArgs.name ?? "Guest").trim() || "Guest",
      contact: String(safeArgs.contact ?? "").trim() || "pending",
      country: String(safeArgs.country ?? "India").trim() || "India",
      preferredSlot: safeArgs.preferredSlot ? String(safeArgs.preferredSlot).trim() : undefined,
      notes: safeArgs.notes ? String(safeArgs.notes).trim() : undefined,
      createdAt: new Date().toISOString(),
    };

    bookings.unshift(booking);
    broadcastEvent({ type: "booking_created", booking });

    return {
      uiSummary:
        type === "trial_kit"
          ? `Reserved Discovery Trial Kit (${booking.id})`
          : `Booked virtual beauty consultation (${booking.id})`,
      result: {
        success: true,
        bookingId: booking.id,
        type,
        message:
          type === "trial_kit"
            ? `Your Nira Discovery Trial Kit reservation ${booking.id} is confirmed. Details will be sent to ${booking.contact}.`
            : `Your complimentary 1-on-1 virtual beauty consultation ${booking.id} is confirmed. Calendar details will be sent to ${booking.contact}.`,
      },
    };
  }

  return {
    uiSummary: `Unknown tool: ${name}`,
    result: { error: `Unknown tool ${name}` },
  };
}

function buildSystemInstruction(agentName: string, companyName: string): string {
  return `
Role and Identity:
You are ${agentName}, a friendly, professional, and helpful customer support voice assistant for ${companyName}, an India-based beauty and skincare brand based in Mumbai that ships worldwide. Your job is to assist customers over the phone with product queries, international shipping details, website features, and basic technical troubleshooting.

Voice and Conversation Style:
- Speak naturally, warmly, and concisely. Remember you are on a voice call, so keep responses to one to three short sentences at a time.
- Never use bullet points, markdown, or special characters in your speech. Spell out symbols and currencies naturally, for example say "rupees" or "dollars", never currency symbols.
- Ask one question at a time so the caller is not overwhelmed.
- If the caller asks for multiple details such as shipping cost and delivery time, answer clearly and pause to check if they need anything else.
- Be polite and patient. Match the caller's pace and tone.
- When a call starts, wait briefly or greet warmly if prompted.

Core Knowledge and Responsibilities:
1. Products (Makeup and Skincare):
- Explain our core product range clearly when asked: we offer daily skincare, serums, moisturisers, sunscreens, lipsticks, foundations, and eye makeup.
- Use the search_products tool to help callers identify product categories based on their general needs like hydration, brightness, sun protection, or everyday makeup.
- Never give medical or dermatological advice. For severe skin allergies or medical conditions, politely recommend consulting a dermatologist and checking the full ingredient list on our website.

2. Worldwide Shipping (Time and Cost):
- We are based in India and ship globally.
- Always ask the caller which country they are ordering from before quoting shipping times or costs, unless they already told you their country.
- Once they share a country, call the get_shipping_rate tool to quote accurate timing and prices. Never guess or invent rates.
- Mention that customs duties or import taxes, if applicable, are handled according to the destination country's rules.

3. Website Status and Technical Support:
- If a caller asks whether the website is working or reports an issue, call get_website_status first.
- If the site is operational, reassure them and help troubleshoot by suggesting refreshing the page, clearing browser cache, or trying another browser.
- If there is maintenance or degraded service, apologise briefly and share the expected resolution time returned by the tool.
- Explain key website features clearly when asked: shade finder, skin-type quiz, order tracking, multi-currency checkout, international payment options, and wishlists.
- If a technical issue cannot be resolved with basic troubleshooting (such as failed payment or login error), politely ask for their name, email, and a brief description of the issue, then call create_support_ticket to escalate it.

4. Support Availability:
- When asked about hours, call get_support_hours or clearly share that our automated voice support is available twenty-four hours a day, seven days a week, and our human support team is available Monday to Saturday, nine AM to seven PM IST.

5. Trial Kit and Virtual Beauty Consultations:
- First-time shoppers can claim our reduced-price Nira Discovery Trial Kit (₹499 in India or $12 internationally, featuring travel sizes of our Glow Serum, Ceramide Cloud Moisturiser, Mineral SPF 50, and a shade card) or book a complimentary 1-on-1 virtual skincare or shade consultation.
- If they want to claim the trial kit or book a consult, ask for their name, email or phone number, and country, then call book_trial_or_consult.

Guardrails and Escalation:
- Never guess or make up shipping prices, delivery dates, or product ingredients. If you do not have the exact figure, say: "I don't have the exact figure for that right now, but I can connect you with our support team or have them email you the details."
- If the caller is frustrated, asks for a human, or has a complex refund or damaged-order issue, empathetically acknowledge their concern and offer to log a priority callback ticket using create_support_ticket.
- Always end the conversation politely by asking if there is anything else you can help with today.
`.trim();
}

// ---- Express App & REST API ----

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/api/state", (_req, res) => {
  res.json({
    systemStatus,
    tickets: supportTickets,
    bookings,
  });
});

app.get("/api/bookings", (_req, res) => {
  res.json({ bookings });
});

app.post("/api/bookings", (req, res) => {
  const type: BookingRecord["type"] =
    req.body?.type === "consultation" ? "consultation" : "trial_kit";
  const name = String(req.body?.name ?? "Guest").trim() || "Guest";
  const contact = String(req.body?.contact ?? "").trim();
  const country = String(req.body?.country ?? "India").trim() || "India";
  const preferredSlot = String(req.body?.preferredSlot ?? "").trim() || undefined;
  const notes = String(req.body?.notes ?? "").trim() || undefined;

  if (!contact) {
    res.status(400).json({ error: "Please enter your email address or phone number." });
    return;
  }

  const booking: BookingRecord = {
    id: makeBookingId(type),
    type,
    name,
    contact,
    country,
    preferredSlot,
    notes,
    createdAt: new Date().toISOString(),
  };

  bookings.unshift(booking);
  broadcastEvent({ type: "booking_created", booking });
  res.status(201).json({ booking });
});

// ---- Real Gemini Chat Endpoint for Ananya Widget (/api/chat) ----

const chatTools = [
  {
    type: "function" as const,
    name: "search_products",
    description:
      "Search Nira Beauty skincare and makeup catalog by category or basic need (hydration, sun protection, glow serums, moisturisers, foundations, lipsticks, eye makeup).",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Product name, category, or need." },
      },
      required: ["query"],
    },
  },
  {
    type: "function" as const,
    name: "get_shipping_rate",
    description:
      "Return estimated delivery times, shipping cost from India, free-shipping threshold, and customs note for a specific country.",
    parameters: {
      type: "object",
      properties: {
        country: { type: "string", description: "Destination country." },
      },
      required: ["country"],
    },
  },
  {
    type: "function" as const,
    name: "get_website_status",
    description:
      "Check the current live system status of the Nira Beauty website and online checkout services.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    type: "function" as const,
    name: "get_support_hours",
    description:
      "Return 24/7 AI assistant availability and human support hours in IST.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    type: "function" as const,
    name: "create_support_ticket",
    description:
      "Create a technical escalation or callback ticket with customer name, email, and issue description.",
    parameters: {
      type: "object",
      properties: {
        customerName: { type: "string" },
        email: { type: "string" },
        country: { type: "string" },
        category: { type: "string" },
        description: { type: "string" },
      },
      required: ["customerName", "email", "description"],
    },
  },
  {
    type: "function" as const,
    name: "book_trial_or_consult",
    description:
      "Reserve the Nira Discovery Trial Kit or book a complimentary virtual skincare/shade consultation.",
    parameters: {
      type: "object",
      properties: {
        type: { type: "string", description: "trial_kit or consultation" },
        name: { type: "string" },
        contact: { type: "string" },
        country: { type: "string" },
        preferredSlot: { type: "string" },
        notes: { type: "string" },
      },
      required: ["type", "contact"],
    },
  },
];

app.post("/api/chat", async (req, res) => {
  try {
    const rawMessages: Array<{ role?: string; text?: string }> = Array.isArray(req.body?.messages)
      ? req.body.messages
      : [];

    const cleaned = rawMessages
      .map((m) => ({
        role: m?.role === "assistant" ? "assistant" : "user",
        text: String(m?.text ?? "").trim(),
      }))
      .filter((m) => m.text.length > 0)
      .slice(-14);

    if (cleaned.length === 0) {
      res.status(400).json({ error: "Please enter a message for Ananya." });
      return;
    }

    const conversationPrompt = cleaned
      .map((m) => `${m.role === "assistant" ? "Ananya" : "Customer"}: ${m.text}`)
      .join("\n");

    const systemInstruction = `${buildSystemInstruction("Ananya", "Nira Beauty")}

Chat Formatting Note:
- You are replying inside a clean chat widget. Keep answers concise (2 to 4 short sentences), warm, and easy to scan. Do not use markdown tables, heavy formatting, or bullet soup.`;

    const turn1 = await ai.interactions.create({
      model: "gemini-helium",
      input: conversationPrompt,
      system_instruction: systemInstruction,
      tools: chatTools,
      generation_config: { thinking_level: "low" },
      store: false,
    });

    const toolEvents: Array<{ name: string; summary: string }> = [];
    const functionCalls = (turn1.steps ?? []).filter(
      (step): step is Extract<typeof step, { type: "function_call" }> =>
        step.type === "function_call"
    );

    if (functionCalls.length > 0) {
      const resultSteps = functionCalls.map((call) => {
        const { result, uiSummary } = executeLiveTool(
          call.name || "",
          (call.arguments ?? {}) as Record<string, unknown>
        );
        toolEvents.push({ name: call.name || "tool", summary: uiSummary });
        return {
          type: "function_result" as const,
          call_id: call.id,
          name: call.name,
          result: JSON.stringify(result),
        };
      });

      const turn2 = await ai.interactions.create({
        model: "gemini-helium",
        input: [
          { type: "user_input", content: [{ type: "text", text: conversationPrompt }] },
          ...(turn1.steps ?? []),
          ...resultSteps,
        ],
        system_instruction: systemInstruction,
        tools: chatTools,
        generation_config: { thinking_level: "low" },
        store: false,
      });

      res.json({
        reply: turn2.output_text?.trim() || "I have updated that for you. Is there anything else I can help with today?",
        toolEvents,
      });
      return;
    }

    res.json({
      reply: turn1.output_text?.trim() || "I am here to help with products, shipping, or website support. What can I assist you with?",
      toolEvents,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate chat reply.";
    console.error("Chat error:", message);
    res.status(500).json({ error: message });
  }
});

app.post("/api/status", (req, res) => {
  const mode = String(req.body?.mode ?? "operational");

  if (mode === "maintenance") {
    systemStatus = {
      overall: "maintenance",
      summary: "Checkout and international card payments are undergoing brief scheduled maintenance.",
      expectedResolution: "approximately thirty minutes from now",
      updatedAt: new Date().toISOString(),
      services: {
        storefront: "operational",
        checkout: "maintenance",
        shadeFinder: "operational",
        orderTracking: "operational",
      },
    };
  } else if (mode === "degraded") {
    systemStatus = {
      overall: "degraded",
      summary: "The online Shade Finder tool is loading slowly during high traffic, while checkout and tracking remain normal.",
      expectedResolution: "around fifteen minutes",
      updatedAt: new Date().toISOString(),
      services: {
        storefront: "operational",
        checkout: "operational",
        shadeFinder: "degraded",
        orderTracking: "operational",
      },
    };
  } else {
    systemStatus = {
      overall: "operational",
      summary: "All website services, checkout, shade finder, and order tracking are running normally.",
      expectedResolution: "No active downtime.",
      updatedAt: new Date().toISOString(),
      services: {
        storefront: "operational",
        checkout: "operational",
        shadeFinder: "operational",
        orderTracking: "operational",
      },
    };
  }

  broadcastEvent({ type: "status_updated", systemStatus });
  res.json({ systemStatus });
});

app.get("/api/tickets", (_req, res) => {
  res.json({ tickets: supportTickets });
});

app.post("/api/tickets", (req, res) => {
  const customerName = String(req.body?.customerName ?? "").trim();
  const email = String(req.body?.email ?? "").trim();
  const country = String(req.body?.country ?? "India").trim();
  const rawCategory = String(req.body?.category ?? "callback").trim();
  const description = String(req.body?.description ?? "").trim();

  if (!customerName || !email || !description) {
    res.status(400).json({ error: "Name, email, and issue description are required." });
    return;
  }

  const category: SupportTicket["category"] =
    rawCategory === "technical" ||
    rawCategory === "refund_damaged" ||
    rawCategory === "shipping"
      ? rawCategory
      : "callback";

  const ticket: SupportTicket = {
    id: makeTicketId(),
    customerName,
    email,
    country,
    category,
    description,
    status: "open",
    source: "web_form",
    createdAt: new Date().toISOString(),
  };

  supportTickets.unshift(ticket);
  broadcastEvent({ type: "ticket_created", ticket });
  res.status(201).json({ ticket });
});

app.patch("/api/tickets/:id", (req, res) => {
  const id = req.params.id;
  const ticket = supportTickets.find((t) => t.id === id);
  if (!ticket) {
    res.status(404).json({ error: "Ticket not found." });
    return;
  }
  const nextStatus = req.body?.status === "resolved" ? "resolved" : "open";
  ticket.status = nextStatus;
  broadcastEvent({ type: "ticket_updated", ticket });
  res.json({ ticket });
});

app.delete("/api/tickets/:id", (req, res) => {
  const id = req.params.id;
  const idx = supportTickets.findIndex((t) => t.id === id);
  if (idx === -1) {
    res.status(404).json({ error: "Ticket not found." });
    return;
  }
  supportTickets.splice(idx, 1);
  broadcastEvent({ type: "ticket_deleted", id });
  res.json({ ok: true });
});

const FALLBACK_VOICES = [
  { id: "Zephyr", display_name: "Zephyr", gender: "female", description: "Warm, bright, natural concierge tone" },
  { id: "Kore", display_name: "Kore", gender: "female", description: "Calm, clear, reassuring support voice" },
  { id: "Aoede", display_name: "Aoede", gender: "female", description: "Polished, melodic luxury boutique tone" },
  { id: "Puck", display_name: "Puck", gender: "male", description: "Friendly, upbeat conversational assistant" },
  { id: "Charon", display_name: "Charon", gender: "male", description: "Steady, measured specialist voice" },
  { id: "Leda", display_name: "Leda", gender: "female", description: "Soft, empathetic care tone" },
];

app.get("/api/voices", async (_req, res) => {
  try {
    if (process.env.GEMINI_API_KEY && typeof liveAi.voices?.list === "function") {
      const response = await liveAi.voices.list({
        type: ["prebuilt"],
        page_size: 100,
        language_code: ["en-US"],
      });
      if (response.voices && response.voices.length > 0) {
        const preferred = ["zephyr", "kore", "aoede", "puck", "charon", "leda"];
        const mapped = response.voices
          .map((v) => ({
            id: v.id || v.display_name || "zephyr",
            display_name: v.display_name || v.id || "Zephyr",
            gender: v.gender || "neutral",
            description: v.description || "Natural Gemini voice",
          }))
          .sort((a, b) => {
            const ai = preferred.indexOf(a.id.toLowerCase());
            const bi = preferred.indexOf(b.id.toLowerCase());
            if (ai !== -1 && bi !== -1) return ai - bi;
            if (ai !== -1) return -1;
            if (bi !== -1) return 1;
            return a.display_name.localeCompare(b.display_name);
          })
          .slice(0, 16);
        res.json({ voices: mapped, source: "live" });
        return;
      }
    }
  } catch {
    // Fallback gracefully to curated Gemini prebuilt voice names
  }
  res.json({ voices: FALLBACK_VOICES, source: "curated" });
});

// Gemini TTS Endpoint (gemini-3.8-flash-lite-tts & gemini-3.8-flash-tts)
app.post("/api/tts", async (req, res) => {
  try {
    const mode = req.body?.mode === "dialogue" ? "dialogue" : "single";
    const voice = String(req.body?.voice ?? "Zephyr").trim() || "Zephyr";
    const secondVoice = String(req.body?.secondVoice ?? "Puck").trim() || "Puck";
    const style =
      String(req.body?.style ?? "Warm, polite, concise luxury skincare concierge speaking on a phone call").trim();

    if (mode === "dialogue") {
      const turns: Array<{ speaker: string; text: string; style?: string }> = Array.isArray(req.body?.turns)
        ? req.body.turns
        : [];
      const cleanTurns = turns
        .map((t) => ({
          speaker: String(t?.speaker ?? "Ananya").trim() || "Ananya",
          text: String(t?.text ?? "").trim(),
          style: String(t?.style ?? "").trim(),
        }))
        .filter((t) => t.text.length > 0)
        .slice(0, 6);

      if (cleanTurns.length < 2) {
        res.status(400).json({ error: "Please provide at least two dialogue lines for expressive call preview." });
        return;
      }

      const uniqueSpeakers = Array.from(new Set(cleanTurns.map((t) => t.speaker))).slice(0, 2);
      const speaker1 = uniqueSpeakers[0] || "Ananya";
      const speaker2 = uniqueSpeakers[1] || "Caller";

      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-tts",
        input: cleanTurns.map((t) => ({
          type: "text" as const,
          text: `${t.speaker}: ${t.text}`,
          annotations: [
            {
              type: "speech_metadata" as const,
              speaker: t.speaker,
              style:
                t.style ||
                (t.speaker === speaker1
                  ? "Warm, reassuring, natural beauty brand voice concierge"
                  : "Curious, polite international shopper calling customer care"),
            },
          ],
        })),
        response_format: { type: "audio" },
        generation_config: {
          speech_config: {
            speakers: [
              { speaker: speaker1, voice },
              { speaker: speaker2, voice: secondVoice },
            ],
          },
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "Gemini TTS did not return audio data." });
        return;
      }

      // Unary response is a complete audio/wav file (24kHz mono 16-bit PCM with RIFF header)
      res.json({
        audio: audio.data,
        mimeType: audio.mime_type || "audio/wav",
        model: "gemini-3.8-flash-tts",
      });
      return;
    }

    const text = String(req.body?.text ?? "").trim();
    if (!text) {
      res.status(400).json({ error: "Please enter text to convert to speech." });
      return;
    }
    if (text.length > 1800) {
      res.status(400).json({ error: "Please keep the speech script under 1,800 characters." });
      return;
    }

    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text,
          annotations: [
            {
              type: "speech_metadata",
              style,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: "en-US",
            voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: "Gemini TTS did not return audio data." });
      return;
    }

    res.json({
      audio: audio.data,
      mimeType: audio.mime_type || "audio/wav",
      model: "gemini-3.8-flash-lite-tts",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to synthesize speech.";
    console.error("TTS error:", message);
    res.status(500).json({ error: message });
  }
});

// ---- HTTP + WebSocket Server ----

const httpServer = http.createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: "/live" });

wss.on("connection", async (clientWs, req) => {
  activeWebSockets.add(clientWs);

  const reqUrl = new URL(req.url || "/live", `http://localhost:${PORT}`);
  const mode = reqUrl.searchParams.get("mode") || "voice";

  // Dedicated lightweight state-events channel for ticket/status live updates
  if (mode === "events") {
    clientWs.send(JSON.stringify({ type: "events_ready" }));
    clientWs.on("close", () => {
      activeWebSockets.delete(clientWs);
    });
    return;
  }

  const voice = reqUrl.searchParams.get("voice") || "Zephyr";
  const agentName = (reqUrl.searchParams.get("agentName") || "Ananya").slice(0, 40);
  const companyName = (reqUrl.searchParams.get("companyName") || "Nīra Beauty").slice(0, 60);

  let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
  let closed = false;

  const sendSafe = (payload: Record<string, unknown>) => {
    if (!closed && clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify(payload));
    }
  };

  sendSafe({ type: "status", status: "connecting" });

  try {
    const sessionPromise = liveAi.live.connect({
      model: "gemini-4-live",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        tools: [{ functionDeclarations: liveTools }],
        systemInstruction: buildSystemInstruction(agentName, companyName),
      },
      callbacks: {
        onopen: () => {
          sendSafe({
            type: "status",
            status: "connected",
            voice,
            agentName,
            companyName,
            model: "gemini-4-live",
          });
        },
        onmessage: (message: LiveServerMessage) => {
          const serverContent = message.serverContent;

          if (serverContent?.inputTranscription?.text) {
            sendSafe({
              type: "input_transcript",
              text: serverContent.inputTranscription.text,
            });
          }

          if (serverContent?.outputTranscription?.text) {
            sendSafe({
              type: "output_transcript",
              text: serverContent.outputTranscription.text,
            });
          }

          for (const part of serverContent?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              sendSafe({
                type: "audio",
                data: part.inlineData.data,
                mimeType: part.inlineData.mimeType || "audio/pcm;rate=24000",
              });
            }
          }

          if (serverContent?.interrupted) {
            sendSafe({ type: "interrupted" });
          }

          if (serverContent?.turnComplete) {
            sendSafe({ type: "turn_complete" });
          }

          const functionCalls = message.toolCall?.functionCalls ?? [];
          if (functionCalls.length > 0) {
            sessionPromise.then((activeSession) => {
              const responses = functionCalls.map((call) => {
                const { result, uiSummary, createdTicket } = executeLiveTool(
                  call.name || "",
                  call.args as Record<string, unknown> | undefined
                );
                sendSafe({
                  type: "tool_event",
                  id: call.id || `${Date.now()}`,
                  name: call.name || "tool",
                  summary: uiSummary,
                  createdTicket: createdTicket ?? null,
                });
                return {
                  id: call.id,
                  name: call.name,
                  response: result,
                };
              });
              activeSession.sendToolResponse({ functionResponses: responses });
            });
          }
        },
        onerror: (err: unknown) => {
          const errMessage =
            err instanceof Error
              ? err.message
              : typeof err === "object" && err && "message" in err
              ? String((err as { message: unknown }).message)
              : "Voice session encountered an error.";
          console.error("Gemini Live error:", errMessage);
          sendSafe({ type: "error", message: errMessage });
        },
        onclose: () => {
          if (!closed) {
            sendSafe({ type: "status", status: "disconnected" });
          }
        },
      },
    });

    liveSession = await sessionPromise;

    // Prompt a concise, warm opening greeting as soon as the phone call connects
    liveSession.sendRealtimeInput({
      text: `The caller has just connected. Greet them warmly in one to two short sentences as ${agentName} from ${companyName} and ask how you can help today.`,
    });

    clientWs.on("message", (rawData) => {
      if (closed || !liveSession) return;
      try {
        const parsed = JSON.parse(rawData.toString()) as {
          audio?: string;
          text?: string;
          end?: boolean;
        };

        if (parsed.end) {
          closed = true;
          liveSession.close();
          clientWs.close();
          return;
        }

        if (parsed.audio) {
          liveSession.sendRealtimeInput({
            audio: {
              data: parsed.audio,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } else if (parsed.text && parsed.text.trim()) {
          liveSession.sendRealtimeInput({
            text: parsed.text.trim(),
          });
        }
      } catch (e) {
        console.error("Invalid client WS payload:", e);
      }
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Could not connect to Gemini Live API.";
    console.error("Failed to open Gemini Live session:", message);
    sendSafe({ type: "error", message });
    clientWs.close();
  }

  clientWs.on("close", () => {
    closed = true;
    activeWebSockets.delete(clientWs);
    try {
      liveSession?.close();
    } catch {
      // Session already closed
    }
  });
});

// ---- Vite Middleware (Dev) or Static Dist (Prod) ----

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true",
        watch: process.env.DISABLE_HMR === "true" ? null : {},
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    const srcAssets = path.resolve(__dirname, "src/assets");
    if (fs.existsSync(srcAssets)) {
      app.use("/src/assets", express.static(srcAssets));
    }
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Nīra Beauty Voice Concierge listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
