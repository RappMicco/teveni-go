// Mga DEFAULT na halaga. Ang tunay na ginagamit ay nasa Settings (database),
// na mababago ng owner sa admin panel. Ito ang gagamitin hangga't walang naka-save.
export const DELIVERY_FEE = 50;
export const FREE_DELIVERY_MIN = 1000;

export const DEFAULT_HERO = {
  title: "Your favorite chocolates, delivered",
  subtitle: "We pick the chocolates you love and bring them to your door around Rosario, Batangas.",
};

export const SETTINGS_KEY = "shop";

// Mga larawan sa Settings: pangalan sa URL → lugar sa dokumento
export const SETTING_IMAGES = Object.freeze({
  "gcash-qr": "gcash.qr",
  hero: "hero.image",
});
