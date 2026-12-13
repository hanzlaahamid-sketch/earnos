/** Kinds of business that belong together. Each field is a page; each trade in it has its own page below. */
export interface Field { slug: string; name: string; line: string; trades: string[]; photo: string; alt: string }

export const FIELDS: Field[] = [
  { slug: "shops-and-trade", name: "Shops and trade", line: "Selling goods: the counter, the store room and the supplier.", trades: ["shopkeeper", "trader", "manufacturer"], photo: "desk.jpg", alt: "A wooden desk with a laptop, notebook and tea" },
  { slug: "construction-and-property", name: "Construction and property", line: "Sites, properties and the vehicles that serve them.", trades: ["contractor", "real-estate", "transport"], photo: "hero-site.jpg", alt: "A construction site with scaffolding below the Margalla Hills" },
  { slug: "freelancing-and-entrepreneurship", name: "Freelancing and entrepreneurship", line: "Finding clients, winning work and getting paid.", trades: ["freelancer", "it-services", "marketing", "consultant", "cold-outreach"], photo: "ny-colour.jpg", alt: "A city street with a tall tower at sunset" },
  { slug: "clinics-and-education", name: "Clinics and education", line: "Appointments, follow-ups, students and fees.", trades: ["health", "education"], photo: "desk.jpg", alt: "A quiet desk by a window" },
  { slug: "food-and-farming", name: "Food and farming", line: "Kitchens, catering, fields and harvests.", trades: ["restaurant", "agriculture"], photo: "blueprints.jpg", alt: "A drafting table in warm light" },
];

export const fieldBySlug = (slug: string) => FIELDS.find((f) => f.slug === slug);
export const fieldOf = (trade: string) => FIELDS.find((f) => f.trades.includes(trade));
