export const APP = {
  name: "Voice AI",
  tagline: "Intelligente Mandantenkommunikation",
  pricing: {
    setupEur: 3000,
    monthlyEur: 500,
  },
} as const;

/** @deprecated Use APP from @/lib/kanzlei */
export const KANZLEI = APP;
