/** The pictures each page moves through. Files live in public/images. */
export interface Slide { file: string; alt: string; caption?: string; href?: string }

const all: Record<string, Slide> = {
  shop: { file: "slides/shop.jpg", alt: "Jars and sacks in a neighbourhood grocery shop at dusk" },
  warehouse: { file: "slides/warehouse.jpg", alt: "Stacked sacks and cartons in a warehouse" },
  workshop: { file: "slides/workshop.jpg", alt: "A craftsman welding at a workshop bench" },
  transport: { file: "slides/transport.jpg", alt: "A loaded truck on a road through the hills" },
  clinic: { file: "slides/clinic.jpg", alt: "A stethoscope and notebook on a clinic desk" },
  classroom: { file: "slides/classroom.jpg", alt: "Open notebooks on desks in a small classroom" },
  kitchen: { file: "slides/kitchen.jpg", alt: "A karahi on the flame in a busy kitchen" },
  farm: { file: "slides/farm.jpg", alt: "Wheat fields at sunset with a single tree" },
  site: { file: "hero-site.jpg", alt: "A construction site below the Margalla Hills" },
  plans: { file: "blueprints.jpg", alt: "Drawings, a hard hat and a ruler on a table" },
  desk: { file: "desk.jpg", alt: "A laptop and tea on a wooden desk" },
  city: { file: "ny-colour.jpg", alt: "A tall tower above a city street at sunset" },
};
const pick = (...names: string[]) => names.map((n) => all[n]);

export const TRADE_SLIDES: Record<string, Slide[]> = {
  shopkeeper: pick("shop", "warehouse"), trader: pick("warehouse", "transport"), manufacturer: pick("workshop", "warehouse"),
  contractor: pick("site", "plans"), "real-estate": pick("plans", "city"), transport: pick("transport", "warehouse"),
  freelancer: pick("desk", "city"), "it-services": pick("desk", "city"), marketing: pick("city", "desk"), consultant: pick("desk", "plans"), "cold-outreach": pick("desk", "city"),
  health: pick("clinic", "desk"), education: pick("classroom", "desk"), restaurant: pick("kitchen", "shop"), agriculture: pick("farm", "transport"),
};
export const FIELD_SLIDES: Record<string, Slide[]> = {
  "shops-and-trade": pick("shop", "warehouse", "workshop"), "construction-and-property": pick("site", "transport", "plans"),
  "freelancing-and-entrepreneurship": pick("city", "desk"), "clinics-and-education": pick("clinic", "classroom"), "food-and-farming": pick("kitchen", "farm"),
};
/** One picture per field, each leading to its page. */
export const WORK_SLIDES: Slide[] = [
  { ...all.shop, caption: "Shops and trade", href: "/business/field/shops-and-trade" },
  { ...all.site, caption: "Construction and property", href: "/business/field/construction-and-property" },
  { ...all.city, caption: "Freelancing and entrepreneurship", href: "/business/field/freelancing-and-entrepreneurship" },
  { ...all.classroom, caption: "Clinics and education", href: "/business/field/clinics-and-education" },
  { ...all.kitchen, caption: "Food and farming", href: "/business/field/food-and-farming" },
];
