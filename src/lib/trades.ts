/** The kinds of business the site helps, and what each one can do here. Plain data, so adding a trade is adding an entry. */
import type { FieldId } from "./sources/osm.ts";

export const TOOLS = {
  margin: ["Margin and break-even", "What you keep on each sale and how many you must sell"],
  quote: ["Quotation and invoice", "Build one, print it or save it as PDF"],
  khata: ["Khata (credit book)", "Who owes you and whom you owe, kept in your browser"],
  stock: ["Stock list", "What is running out and what your stock is worth"],
  costing: ["Item costing", "Cost of one dish or product and the price to charge"],
  commission: ["Commission", "Your share of a deal, and how it splits"],
  documents: ["Bid documents", "What you have ready and what expires soon"],
} as const;
export type ToolId = keyof typeof TOOLS;

export interface Trade {
  slug: string; name: string; line: string;
  /** Ways people say it, for the Brain. */
  also: string[];
  /** Words looked for in open tender titles, and whole procurement categories that fit. */
  words: string[]; categories: string[];
  jobs: string; leads: FieldId[]; tools: ToolId[];
  steps: string[]; message: string;
}

export const TRADES: Trade[] = [
  { slug: "freelancer", name: "Freelancer", line: "Remote work you can do from anywhere", also: ["freelance", "designer", "writer", "video editor", "virtual assistant"], words: ["design", "software", "website", "translation", "printing"], categories: [], jobs: "design", leads: ["offices", "shops"], tools: ["quote", "margin"],
    steps: ["Pick one skill to lead with and show three samples of it.", "Apply to fresh listings first; mention one detail from each.", "Ask every happy client for one referral.", "Send a quotation in writing before you start."], message: "Hello, I saw you need help with [task]. I have done similar work: [link]. I can deliver by [date]. May I send a short quote?" },
  { slug: "cold-outreach", name: "Cold caller / outreacher", line: "Businesses with phone numbers, and what to say", also: ["cold caller", "outreacher", "sales", "lead generation", "telesales"], words: [], categories: [], jobs: "sales", leads: ["clinic", "dentist", "restaurant", "salon", "gym", "hotel", "school"], tools: ["commission", "quote"],
    steps: ["Choose one kind of business and one city.", "Call at quiet hours and ask for the person who decides.", "Offer one specific result, then stop talking.", "Note the answer the same minute and set the follow-up date."], message: "Assalam o alaikum, I help [kind of business] in [city] with [result]. Is this a good time for two minutes, or should I message you?" },
  { slug: "contractor", name: "Contractor / builder", line: "Public works with closing dates and official notices", also: ["builder", "construction", "civil", "electrician", "plumber", "painter"], words: ["construction", "repair", "renovation", "road", "building", "civil", "electrical", "plumbing", "paint"], categories: ["Works"], jobs: "", leads: ["builders", "realestate", "hotel", "school"], tools: ["documents", "quote", "costing", "margin"],
    steps: ["Shortlist tenders that close at least seven days away.", "Check the registration and experience each asks for.", "Price materials and labour, then add your margin.", "Submit early and keep the receipt."], message: "Hello, we carry out [type of work] in [city]. We can visit and give a written estimate this week. Which day suits you?" },
  { slug: "shopkeeper", name: "Small shopkeeper", line: "Stock, credit and margins, plus bulk buyers nearby", also: ["shop", "retail", "kiryana", "store owner", "dukandar"], words: ["stationery", "grocery", "uniform", "furniture", "supplies"], categories: [], jobs: "", leads: ["offices", "school", "restaurant", "hotel"], tools: ["khata", "stock", "margin"],
    steps: ["Write every credit sale in the khata the same day.", "Check the low-stock list each morning.", "Raise the price or drop items whose margin is under your costs.", "Offer monthly supply to two nearby offices or schools."], message: "Assalam o alaikum, we supply [items] near you with free delivery and a monthly bill. May I send our rate list?" },
  { slug: "trader", name: "Trader / wholesaler", line: "Goods the government is buying right now", also: ["wholesaler", "importer", "distributor", "supplier"], words: ["supply", "purchase", "procurement", "equipment", "material"], categories: ["Goods"], jobs: "", leads: ["shops", "builders", "auto"], tools: ["documents", "margin", "quote", "stock"],
    steps: ["Filter open Goods tenders to lines you already stock.", "Get a written price from two suppliers before quoting.", "Include delivery, tax and bid security in your price.", "Keep samples and certificates ready."], message: "Hello, we supply [goods] in bulk in [city]. May I send current rates and delivery time?" },
  { slug: "real-estate", name: "Real estate agent", line: "Properties, clients and your commission", also: ["property", "estate agent", "broker", "dealer"], words: ["rent", "lease", "land", "property", "accommodation", "building"], categories: [], jobs: "", leads: ["realestate", "builders", "offices"], tools: ["commission", "quote"],
    steps: ["Keep one list of buyers with budget and area.", "Match each new listing to three buyers the same day.", "Confirm ownership papers before showing.", "Agree your commission in writing first."], message: "Hello, I have a [type] in [area] at [price]. Would you like photos and a viewing time?" },
  { slug: "manufacturer", name: "Manufacturer / workshop", line: "Bulk buyers, costing and supply tenders", also: ["factory", "workshop", "fabricator", "maker"], words: ["fabrication", "manufacturing", "uniform", "furniture", "steel", "packaging", "printing"], categories: ["Goods"], jobs: "", leads: ["builders", "shops", "school", "hotel"], tools: ["costing", "quote", "margin"],
    steps: ["Cost one unit including labour and power.", "Set a minimum order that still makes money.", "Show three finished pieces to each new buyer.", "Take an advance on custom work."], message: "Hello, we make [product] in [city], minimum order [quantity]. May I send a sample and price?" },
  { slug: "restaurant", name: "Restaurant / food", line: "Dish costing, stock and catering work", also: ["cafe", "catering", "caterer", "food", "bakery", "tea stall"], words: ["catering", "food", "canteen", "meal", "refreshment"], categories: [], jobs: "", leads: ["offices", "school", "hotel"], tools: ["costing", "stock", "margin"],
    steps: ["Cost your five best sellers.", "Price so ingredients stay near a third of the price.", "Record waste for a week and cut the worst item.", "Offer lunch boxes to two offices."], message: "Assalam o alaikum, we cater lunch and events near you. May I send our menu and per-person price?" },
  { slug: "consultant", name: "Consultant", line: "Consultancy tenders, proposals and clients", also: ["advisor", "accountant", "lawyer", "engineer", "trainer"], words: ["consultancy", "consultant", "audit", "training", "study", "survey", "legal"], categories: ["Consultancy Services", "Consulting Services"], jobs: "consultant", leads: ["offices", "school", "clinic"], tools: ["documents", "quote", "commission"],
    steps: ["Keep a one-page profile with past assignments.", "Answer the terms of reference point by point.", "Price by deliverable, not only by hour.", "Invoice on the day each stage is accepted."], message: "Hello, I help organisations with [area]. Could we speak for fifteen minutes about your plans this quarter?" },
  { slug: "it-services", name: "IT / software agency", line: "Software tenders, remote projects and local firms", also: ["software", "developer", "web developer", "it company", "agency", "programmer"], words: ["software", "website", "computer", "network", "server", "license", "erp", "it equipment"], categories: [], jobs: "developer", leads: ["offices", "clinic", "school", "shops"], tools: ["quote", "margin"],
    steps: ["Lead with one package you can deliver in two weeks.", "Find businesses without a website and show a sample.", "Quote support separately from building.", "Get the scope in writing."], message: "Hello, I noticed [business] could use [website or system]. I can show a sample made for you. Would Tuesday suit?" },
  { slug: "marketing", name: "Marketing and content", line: "Businesses that need to be seen", also: ["marketer", "social media", "content creator", "photographer", "videographer", "printing"], words: ["advertisement", "media", "publicity", "printing", "photography", "video", "campaign"], categories: [], jobs: "marketing", leads: ["restaurant", "salon", "gym", "clinic", "hotel"], tools: ["quote", "margin"],
    steps: ["Make one free sample for a real local business.", "Sell a monthly package, not single posts.", "Report numbers the client can understand.", "Ask for the testimonial in week four."], message: "Hello, I made a sample post for your business. May I send it? No charge to look." },
  { slug: "transport", name: "Transport and logistics", line: "Hiring of vehicles, delivery and haulage", also: ["driver", "transporter", "rent a car", "delivery", "logistics", "courier"], words: ["transport", "vehicle", "hiring", "carriage", "courier", "logistics", "rent a car"], categories: [], jobs: "driver", leads: ["builders", "shops", "school", "hotel"], tools: ["costing", "quote", "khata"],
    steps: ["Work out your real cost per kilometre.", "Offer fixed monthly routes to schools and firms.", "Keep fitness, insurance and licences current.", "Collect part payment in advance."], message: "Hello, we provide [vehicle] with driver in [city], daily or monthly. May I send rates?" },
  { slug: "health", name: "Clinic and medical supply", line: "Medical tenders and nearby practices", also: ["doctor", "clinic owner", "pharmacy", "medical supplier", "lab"], words: ["medical", "medicine", "surgical", "laboratory", "hospital", "pharma", "diagnostic"], categories: [], jobs: "", leads: ["clinic", "dentist"], tools: ["stock", "quote", "khata"],
    steps: ["Keep licences and batch records in order.", "Watch expiry dates in your stock list.", "Quote only approved brands where the tender says so.", "Deliver with a signed note."], message: "Hello, we supply [items] to clinics in [city] with batch and expiry on every delivery. May I send our list?" },
  { slug: "education", name: "Tutor and training", line: "Students, schools and training work", also: ["tutor", "teacher", "academy", "coach", "trainer"], words: ["training", "education", "books", "school", "teaching", "capacity building"], categories: [], jobs: "teacher", leads: ["school", "offices"], tools: ["khata", "quote"],
    steps: ["Offer one free trial class.", "Charge monthly in advance.", "Send parents a short weekly note.", "Run one group class to earn more per hour."], message: "Assalam o alaikum, I teach [subject] for [level]. The first class is free. Which evening works?" },
  { slug: "agriculture", name: "Farming and agri supply", line: "Inputs, produce and agriculture tenders", also: ["farmer", "agri", "dairy", "poultry", "seed", "fertilizer"], words: ["agriculture", "seed", "fertilizer", "irrigation", "livestock", "dairy", "poultry", "tractor"], categories: [], jobs: "", leads: ["shops", "restaurant", "hotel"], tools: ["khata", "costing", "margin"],
    steps: ["Record what each field or batch costs you.", "Ask three buyers before harvest.", "Sell a part directly to restaurants or shops.", "Check the tender list for supply lines you can meet."], message: "Hello, we have [produce] available from [date], delivered to [area]. How much would you take?" },
];

export const tradeBySlug = (slug: string) => TRADES.find((t) => t.slug === slug);
/** "i am a kiryana dukandar" → shopkeeper. Longest phrase wins. */
export function findTrade(text: string): Trade | undefined {
  const t = ` ${text.toLowerCase().replace(/[^a-z ]+/g, " ")} `;
  let best: { trade: Trade; size: number } | undefined;
  for (const trade of TRADES) for (const word of [trade.slug.replace("-", " "), trade.name.toLowerCase(), ...trade.also]) {
    if ((t.includes(` ${word} `) || t.includes(` ${word}s `)) && (!best || word.length > best.size)) best = { trade, size: word.length };
  }
  return best?.trade;
}
