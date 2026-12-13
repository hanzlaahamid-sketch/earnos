/**
 * The site's pictures. Files live in public/images/pages, and each one is shown in exactly one place:
 * a test fails if a file is used twice or is missing.
 */
export interface Slide { file: string; alt: string }

const pic = (name: string, alt: string): Slide => ({ file: `pages/${name}.jpg`, alt });

export const HOME_PICTURE = pic("entrance", "New York towers at blue hour seen from the street below");
/** Behind the signed-in homepage only: a New York street at sunset, sharp around the tower and soft at the edges. */
export const BACKDROP = pic("street", "");
export const TENDERS_PICTURE = pic("tenders", "The glass front of a modern government building");
export const TOOLS_PICTURE = pic("tools", "A black desk mat with a phone, stylus and notebook");

export const TRADE_SLIDES: Record<string, Slide[]> = {
  shopkeeper: [pic("shopkeeper", "A bright, orderly modern grocery store")],
  trader: [pic("trader", "A tall modern warehouse with a robot carrier")],
  manufacturer: [pic("manufacturer", "A robotic arm on a clean factory floor")],
  contractor: [pic("contractor", "An engineer with a tablet below a glass tower")],
  "real-estate": [pic("real-estate", "A black pivot door open to a bright home")],
  transport: [pic("transport", "A modern truck crossing a long bridge")],
  freelancer: [pic("freelancer", "A person working at a white desk high above the city")],
  "it-services": [pic("it-services", "An aisle between server racks")],
  marketing: [pic("marketing", "An empty lit billboard on a wet street at night")],
  consultant: [pic("consultant", "Two people talking across a table by a window")],
  "cold-outreach": [pic("cold-outreach", "A person on a headset at a clean desk")],
  health: [pic("health", "A modern consultation room")],
  education: [pic("education", "A modern lecture room with white desks and a digital screen")],
  restaurant: [pic("restaurant", "A chef plating a dish in a steel kitchen")],
  agriculture: [pic("agriculture", "A drone over straight rows of crops")],
};

export const FIELD_SLIDES: Record<string, Slide[]> = {
  "shops-and-trade": [pic("field-shops", "Glass storefronts lit at night"), pic("field-shops-2", "A card machine on a minimal counter")],
  "construction-and-property": [pic("field-build", "A steel frame rising with cranes"), pic("field-build-2", "A glass pavilion beside still water")],
  "freelancing-and-entrepreneurship": [pic("field-free", "A glass-walled shared office"), pic("field-free-2", "A team around a meeting table")],
  "clinics-and-education": [pic("field-care", "A curved white hospital atrium"), pic("field-care-2", "Students in a bright learning studio")],
  "food-and-farming": [pic("field-food", "A set modern restaurant at night"), pic("field-food-2", "Fresh ingredients laid out on black stone")],
};

/** The one picture beside each field on the Industries page. */
export const ROW_PICTURES: Record<string, Slide> = {
  "shops-and-trade": pic("row-shops", "A boutique rail under lit shelves"),
  "construction-and-property": pic("row-build", "The curved glass front of a new building"),
  "freelancing-and-entrepreneurship": pic("row-free", "A studio desk with a monitor and a camera"),
  "clinics-and-education": pic("row-care", "A tall spiral of white library shelves"),
  "food-and-farming": pic("row-food", "Shelves of greens in a vertical farm"),
};
