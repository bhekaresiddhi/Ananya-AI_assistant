import type { ProductItem, ShippingRateRow, VoiceOption } from "../types";

export const HERO_IMAGE = "/src/assets/images/hero_nira_concierge_1797787544694.jpg";

export const DEFAULT_VOICES: VoiceOption[] = [
  { id: "zephyr", display_name: "Zephyr", gender: "female", description: "Warm, bright concierge tone" },
  { id: "kore", display_name: "Kore", gender: "female", description: "Calm, clear support voice" },
  { id: "aoede", display_name: "Aoede", gender: "female", description: "Polished luxury boutique tone" },
  { id: "puck", display_name: "Puck", gender: "male", description: "Friendly conversational assistant" },
  { id: "charon", display_name: "Charon", gender: "male", description: "Steady specialist tone" },
];

export const FEATURED_CATEGORIES: ProductItem[] = [
  {
    id: "cloud-barrier-moisturiser",
    name: "Ceramide Cloud Barrier Moisturiser",
    category: "Moisturisers",
    group: "Skincare",
    needLabel: "Hydration",
    priceInr: 1450,
    priceUsd: 19,
    volume: "50 ml",
    image: "/src/assets/images/product_cloud_moisturiser_1797787544001.jpg",
    finishNote: "Fragrance-free velvet hydration",
    summary:
      "Oat ceramides and plant squalane cushion dry skin through humid summers and winter air travel without heaviness.",
    spokenDescription:
      "Our Ceramide Cloud Barrier Moisturiser is fifty milliliters and priced at fourteen hundred fifty rupees, or nineteen dollars. It uses oat ceramides and squalane for calm, lasting daily hydration.",
    ingredientsNote:
      "Fragrance-free daily formula. Always review the full ingredient panel before ordering if you have severe allergies.",
  },
  {
    id: "mineral-dew-sunscreen",
    name: "Botanical Mineral Fluid SPF 50",
    category: "Sunscreens",
    group: "Skincare",
    needLabel: "Sun Protection",
    priceInr: 1150,
    priceUsd: 15,
    volume: "50 ml",
    image: "/src/assets/images/product_mineral_sunscreen_1797787544165.jpg",
    finishNote: "PA++++ · No white cast",
    summary:
      "Weightless broad-spectrum mineral fluid calibrated to blend cleanly across warm, wheatish, and deep undertones.",
    spokenDescription:
      "Botanical Mineral Fluid SPF fifty is eleven hundred fifty rupees, or fifteen dollars. It offers broad-spectrum sun protection with no chalky residue under makeup.",
    ingredientsNote:
      "Full UV filter concentrations and soothing botanicals are listed transparently on each product page.",
  },
  {
    id: "kumkumadi-glow-serum",
    name: "Saffron & Vitamin C Glow Serum",
    category: "Glow Serums",
    group: "Skincare",
    needLabel: "Glow Serums",
    priceInr: 1850,
    priceUsd: 24,
    volume: "30 ml",
    image: "/src/assets/images/product_vitamin_c_serum_1797787542423.jpg",
    finishNote: "Daily radiance concentrate",
    summary:
      "Gentle stabilized vitamin C paired with Kashmiri saffron extract to brighten dull skin tone with silky absorption.",
    spokenDescription:
      "Our Saffron and Vitamin C Glow Serum is eighteen hundred fifty rupees, or twenty-four dollars for thirty milliliters. It pairs stabilized vitamin C with Kashmiri saffron extract for balanced daily radiance.",
    ingredientsNote:
      "For sensitive skin or dermatological concerns, please patch test and consult a dermatologist before use.",
  },
  {
    id: "rosewater-cleanser",
    name: "Kannauj Rose Balancing Cleanser",
    category: "Daily Skincare",
    group: "Skincare",
    needLabel: "Moisturisers",
    priceInr: 890,
    priceUsd: 12,
    volume: "120 ml",
    finishNote: "pH-balanced low foam",
    summary:
      "Hydro-distilled Kannauj rosewater gel cleanser that dissolves daily sunscreen and city dust while preserving soft moisture.",
    spokenDescription:
      "Kannauj Rose Balancing Cleanser is eight hundred ninety rupees, or twelve dollars. It lifts daily sunscreen gently without leaving skin tight or dry.",
    ingredientsNote:
      "Soap-free everyday cleanser suitable for morning and evening cleansing routines.",
  },
  {
    id: "silk-skin-foundation",
    name: "Luminous Silk Skin Foundation",
    category: "Foundations",
    group: "Makeup",
    needLabel: "Foundations",
    priceInr: 2100,
    priceUsd: 27,
    volume: "30 ml",
    image: "/src/assets/images/product_velvet_makeup_1797787546107.jpg",
    finishNote: "28 undertone-matched shades",
    summary:
      "Breathable, buildable medium coverage matched across cool, neutral, warm, and golden-olive Indian and global undertones.",
    spokenDescription:
      "Luminous Silk Skin Foundation comes in twenty-eight undertone-matched shades for twenty-one hundred rupees, or twenty-seven dollars. Our Shade Finder helps match your shade quickly online.",
    ingredientsNote:
      "Pairs directly with Nira's interactive Shade Finder across twenty-eight balanced shades.",
  },
  {
    id: "velvet-rose-lipstick",
    name: "Soft Velvet Matte Lipstick",
    category: "Lipsticks",
    group: "Makeup",
    needLabel: "Lipsticks",
    priceInr: 980,
    priceUsd: 13,
    volume: "3.8 g",
    finishNote: "12 wearable shades · Kokum butter",
    summary:
      "Cushiony matte lip color infused with wild Indian kokum butter for plush, comfortable everyday wear.",
    spokenDescription:
      "Our Soft Velvet Matte Lipstick is nine hundred eighty rupees, or thirteen dollars. It delivers comfortable matte color in twelve shades enriched with kokum butter.",
    ingredientsNote:
      "Formulated without mineral oils. Full pigment details available in our ingredients guide.",
  },
  {
    id: "kohl-eye-pencil",
    name: "Intense Botanical Kajal & Essentials",
    category: "Everyday Essentials",
    group: "Makeup",
    needLabel: "Everyday Essentials",
    priceInr: 690,
    priceUsd: 9,
    volume: "1.2 g",
    finishNote: "Smudge-resistant · Smooth glide",
    summary:
      "Classic charcoal-black kajal pencil crafted for crisp lash-line definition alongside our everyday brow and cheek tints.",
    spokenDescription:
      "Our Intense Botanical Kajal is six hundred ninety rupees, or nine dollars. Inspired by classic Indian craft, it glides smoothly for comfortable daily eye definition.",
    ingredientsNote:
      "If you experience eye irritation or medical eye conditions, consult an eye specialist and review the ingredient panel.",
  },
];

export const SHIPPING_RATES: ShippingRateRow[] = [
  {
    country: "India",
    code: "IN",
    region: "Domestic",
    transitDays: "3–5 business days",
    startingCost: "₹120",
    startingInr: "₹120",
    freeAbove: "₹1,500",
    courier: "BlueDart / Delhivery Air",
    customsNote: "Ships directly from Mumbai with zero customs duties or hidden fees.",
  },
  {
    country: "United Arab Emirates",
    code: "AE",
    region: "International",
    transitDays: "5–8 business days",
    startingCost: "$12",
    startingInr: "₹1,000",
    freeAbove: "$90",
    courier: "DHL Express / Aramex",
    customsNote: "Import duties, if applicable, are handled per UAE destination rules.",
  },
  {
    country: "Singapore",
    code: "SG",
    region: "International",
    transitDays: "5–9 business days",
    startingCost: "$11",
    startingInr: "₹920",
    freeAbove: "$85",
    courier: "DHL Express",
    customsNote: "Any applicable GST or customs charges follow Singapore import regulations.",
  },
  {
    country: "United Kingdom",
    code: "GB",
    region: "International",
    transitDays: "7–12 business days",
    startingCost: "$16",
    startingInr: "₹1,350",
    freeAbove: "$110",
    courier: "DHL Express / Royal Mail",
    customsNote: "VAT or customs duties follow United Kingdom import regulations.",
  },
  {
    country: "United States",
    code: "US",
    region: "International",
    transitDays: "7–12 business days",
    startingCost: "$18",
    startingInr: "₹1,500",
    freeAbove: "$120",
    courier: "DHL Express / FedEx",
    customsNote: "Customs duties or import taxes, if applicable, follow US border rules.",
  },
  {
    country: "Australia",
    code: "AU",
    region: "International",
    transitDays: "9–14 business days",
    startingCost: "$22",
    startingInr: "₹1,850",
    freeAbove: "$135",
    courier: "DHL Express",
    customsNote: "Import fees or taxes follow Australian customs rules.",
  },
  {
    country: "Canada",
    code: "CA",
    region: "International",
    transitDays: "8–14 business days",
    startingCost: "$19",
    startingInr: "₹1,600",
    freeAbove: "$125",
    courier: "DHL Express",
    customsNote: "Customs duties follow Canadian import rules.",
  },
  {
    country: "Europe (EU)",
    code: "EU",
    region: "International",
    transitDays: "8–14 business days",
    startingCost: "$20",
    startingInr: "₹1,680",
    freeAbove: "$130",
    courier: "DHL Express",
    customsNote: "VAT and import duties follow the destination European country's rules.",
  },
];

export const SHADE_MATCHES = [
  { depth: "Fair", undertone: "Warm", shade: "Ivory Chai 120W", hex: "#EAD2B8" },
  { depth: "Fair", undertone: "Cool", shade: "Pearl Mist 110C", hex: "#EED7CE" },
  { depth: "Light-Medium", undertone: "Neutral", shade: "Almond Silk 220N", hex: "#D7B293" },
  { depth: "Light-Medium", undertone: "Olive", shade: "Saffron Sand 240O", hex: "#CFA982" },
  { depth: "Medium", undertone: "Warm", shade: "Golden Honey 320W", hex: "#BF916B" },
  { depth: "Tan", undertone: "Warm", shade: "Terracotta Glow 410W", hex: "#A26F4C" },
  { depth: "Deep", undertone: "Neutral", shade: "Cinnamon Velvet 520N", hex: "#7B4F35" },
  { depth: "Rich Deep", undertone: "Warm", shade: "Espresso Roast 610W", hex: "#593625" },
];

export const ANANYA_CHAT_STARTERS = [
  "Shipping to my country",
  "Recommend a product",
  "Is the website working?",
  "Book a beauty consult",
];
