/** What each line of work sees on its own page: the words of its day book and the thing it keeps track of. */
import type { Words } from "@/components/DayBook";

export interface Field { key: string; label: string; type?: "number" | "date" | "tel" }
export interface Track {
  title: string; add: string; fields: Field[]; stages: string[];
  /** A figure worked out from the rows that are not finished, or from all of them. */
  total?: { label: string; plus: string; minus?: string[]; openOnly?: boolean };
}
export interface Desk { words: Words; goods: boolean; track: Track; daily: string[] }

const SHOP: Words = { sale: "Sale", expense: "Expense", gave: "Udhaar given", got: "Udhaar received", person: "Customer" };
const CLIENT: Words = { sale: "Payment", expense: "Expense", gave: "Client owes", got: "Client paid", person: "Client" };
const name = (label: string): Field => ({ key: "name", label });
const phone: Field = { key: "phone", label: "Phone", type: "tel" };
const due = (label: string): Field => ({ key: "due", label, type: "date" });
const amount = (label: string, key = "amount"): Field => ({ key, label, type: "number" });

export const DESKS: Record<string, Desk> = {
  shopkeeper: { words: SHOP, goods: true, daily: ["Note every sale and udhaar as it happens", "Check what is running low before the supplier calls", "Close the day and count the cash"],
    track: { title: "Supplier bills", add: "Add bill", fields: [name("Supplier"), amount("Amount"), due("Pay by"), phone], stages: ["To pay", "Paid"], total: { label: "Still to pay", plus: "amount", openOnly: true } } },
  trader: { words: SHOP, goods: true, daily: ["Confirm rates with two suppliers before quoting", "Follow up unpaid orders", "Check stock against promised deliveries"],
    track: { title: "Orders", add: "Add order", fields: [name("Buyer"), { key: "what", label: "Goods" }, amount("Order value"), due("Deliver by"), phone], stages: ["Quoted", "Confirmed", "Delivered", "Paid"], total: { label: "Orders not yet paid", plus: "amount", openOnly: true } } },
  contractor: { words: CLIENT, goods: false, daily: ["Mark who worked on each site", "Note material bought the same day", "Check tender closing dates"],
    track: { title: "Site jobs", add: "Add job", fields: [name("Site or client"), amount("Agreed price"), amount("Spent so far", "spent"), due("Finish by"), phone], stages: ["Estimate", "Working", "Finished", "Paid"], total: { label: "Margin on jobs listed", plus: "amount", minus: ["spent"] } } },
  freelancer: { words: CLIENT, goods: false, daily: ["Apply to the newest listings first", "Send what is due today", "Ask a finished client for a referral"],
    track: { title: "Projects", add: "Add project", fields: [name("Client"), { key: "what", label: "Work" }, amount("Fee"), due("Due"), phone], stages: ["Proposed", "Doing", "Delivered", "Paid"], total: { label: "Fees not yet paid", plus: "amount", openOnly: true } } },
  "cold-outreach": { words: CLIENT, goods: false, daily: ["Call at quiet hours", "Write the answer down the same minute", "Ring today's follow-ups first"],
    track: { title: "People to call", add: "Add person", fields: [name("Business or person"), phone, due("Call again on"), { key: "what", label: "What they said" }], stages: ["To call", "Called", "Interested", "Won"] } },
  "real-estate": { words: CLIENT, goods: false, daily: ["Match each new listing to three buyers", "Confirm papers before a viewing", "Follow up yesterday's viewings"],
    track: { title: "Properties and clients", add: "Add", fields: [name("Client"), { key: "what", label: "Property or wanted area" }, amount("Commission expected"), due("Viewing on"), phone], stages: ["New", "Viewing", "Offer", "Closed"], total: { label: "Commission still open", plus: "amount", openOnly: true } } },
  restaurant: { words: SHOP, goods: true, daily: ["Cost any dish whose price of ingredients moved", "Order before the evening rush", "Count cash and waste at closing"],
    track: { title: "Catering and bulk orders", add: "Add order", fields: [name("Customer"), { key: "what", label: "Food and people" }, amount("Price"), amount("Advance taken", "advance"), due("For date"), phone], stages: ["Booked", "Cooking", "Delivered", "Paid"], total: { label: "Balance to collect", plus: "amount", minus: ["advance"], openOnly: true } } },
  manufacturer: { words: SHOP, goods: true, daily: ["Check material for this week's orders", "Take an advance on custom work", "Show three finished pieces to a new buyer"],
    track: { title: "Production orders", add: "Add order", fields: [name("Buyer"), { key: "what", label: "Product and quantity" }, amount("Order value"), amount("Advance", "advance"), due("Ready by"), phone], stages: ["Ordered", "Making", "Ready", "Paid"], total: { label: "Balance to collect", plus: "amount", minus: ["advance"], openOnly: true } } },
  consultant: { words: CLIENT, goods: false, daily: ["Send the proposal you promised", "Write one short note to a past client", "Check consultancy tenders"],
    track: { title: "Proposals and clients", add: "Add", fields: [name("Client"), { key: "what", label: "Assignment" }, amount("Fee"), due("Due"), phone], stages: ["Lead", "Proposal sent", "Working", "Paid"], total: { label: "Fees in hand or proposed", plus: "amount", openOnly: true } } },
  "it-services": { words: CLIENT, goods: false, daily: ["Reply to open client issues", "Ship one small thing", "Invoice what was delivered"],
    track: { title: "Client projects", add: "Add project", fields: [name("Client"), { key: "what", label: "Project" }, amount("Value"), due("Milestone date"), phone], stages: ["Scoping", "Building", "Live", "Paid"], total: { label: "Not yet paid", plus: "amount", openOnly: true } } },
  marketing: { words: CLIENT, goods: false, daily: ["Post for each client on schedule", "Check what brought enquiries", "Make one sample for a new business"],
    track: { title: "Campaigns", add: "Add campaign", fields: [name("Client"), { key: "what", label: "Campaign" }, amount("Monthly fee"), due("Report due"), phone], stages: ["Planning", "Running", "Reporting", "Ended"], total: { label: "Fees from campaigns not ended", plus: "amount", openOnly: true } } },
  transport: { words: CLIENT, goods: false, daily: ["Write fuel and fare after every trip", "Check documents and tyres", "Collect yesterday's dues"],
    track: { title: "Trips", add: "Add trip", fields: [name("Route or customer"), amount("Fare"), amount("Fuel", "fuel"), amount("Other costs", "other"), due("Date"), phone], stages: ["Booked", "Done", "Paid"], total: { label: "Earned after fuel and costs", plus: "amount", minus: ["fuel", "other"] } } },
  health: { words: CLIENT, goods: true, daily: ["Check today's appointments", "Check medicines near expiry", "Note follow-up dates"],
    track: { title: "Appointments and follow-ups", add: "Add", fields: [name("Patient or buyer"), phone, due("Date"), { key: "what", label: "Note" }], stages: ["Booked", "Seen", "Follow up", "Done"] } },
  education: { words: CLIENT, goods: false, daily: ["Mark attendance", "Remind for fees that are due", "Offer one free trial class"],
    track: { title: "Students and fees", add: "Add student", fields: [name("Student"), { key: "what", label: "Class" }, amount("Monthly fee"), due("Fee due"), phone], stages: ["Fee due", "Paid", "Left"], total: { label: "Fees to collect", plus: "amount", openOnly: true } } },
  agriculture: { words: SHOP, goods: true, daily: ["Note water, seed and fertiliser used", "Check the mandi rate before selling", "Look at the week's weather"],
    track: { title: "Fields and crops", add: "Add field", fields: [name("Field or crop"), amount("Expected sale"), amount("Spent so far", "spent"), due("Harvest"), phone], stages: ["Sown", "Growing", "Harvested", "Sold"], total: { label: "Expected after costs", plus: "amount", minus: ["spent"], openOnly: true } } },
};
