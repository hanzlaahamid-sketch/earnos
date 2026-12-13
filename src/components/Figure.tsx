/** One professional icon for each thing (the Lucide set), so it can be recognised before a word is read. */
import { BriefcaseBusiness, Building2, Calculator, CodeXml, Factory, FileSearch, GraduationCap, HardHat, HeartPulse, KeyRound, Laptop, Lightbulb, Megaphone, MessagesSquare, MonitorPlay, Newspaper, NotebookPen, Package, PhoneCall, ShoppingBasket, Stethoscope, Store, Tractor, Truck, UtensilsCrossed, Wheat, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  "shops-and-trade": Store, "construction-and-property": Building2, "freelancing-and-entrepreneurship": Laptop, "clinics-and-education": HeartPulse, "food-and-farming": Wheat,
  shopkeeper: ShoppingBasket, trader: Package, manufacturer: Factory, contractor: HardHat, "real-estate": KeyRound, transport: Truck,
  freelancer: BriefcaseBusiness, "it-services": CodeXml, marketing: Megaphone, consultant: Lightbulb, "cold-outreach": PhoneCall,
  health: Stethoscope, education: GraduationCap, restaurant: UtensilsCrossed, agriculture: Tractor,
  find: FileSearch, sale: NotebookPen, price: Calculator, watch: MonitorPlay, news: Newspaper, message: MessagesSquare,
};

export function Figure({ name, size = 28 }: { name: string; size?: number }) {
  const Shape = ICONS[name] ?? FileSearch;
  return <Shape className="figure-art" size={size} strokeWidth={1.5} aria-hidden="true" focusable="false" />;
}
