/**
 * GrabThatTrip (GTT) brand constants for the WhatsApp CRM.
 *
 * Single place to change the product name, colours and contact
 * details shown across the app. The CSS tokens that drive the UI
 * colours live in `src/app/globals.css` under `html[data-theme="gtt"]`.
 *
 * To use the official GTT logo, drop the SVG files at
 *   public/brand/gtt-logo.svg        (original colours, light surfaces)
 *   public/brand/gtt-logo-white.svg  (all-white, dark surfaces)
 * and they replace the placeholder mark automatically.
 */
export const BRAND = {
  /** Company name, written as one word per GTT brand rules. */
  company: "GrabThatTrip",
  shortName: "GTT",
  productName: "GTT WhatsApp CRM",
  tagline: "WhatsApp CRM",
  legalEntity: "A unit of DBB Worldwide PVT. LTD.",
  website: "https://www.grabthattrip.com",
  email: "enquiry@grabthattrip.com",
  phone: "+91 89299 19109",
  colors: {
    teal: "#0a6a67",
    tealDeep: "#074d4b",
    coral: "#e43a36",
    gold: "#c9a24a",
  },
} as const;
