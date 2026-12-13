/** Guide pages: each answers one question a customer types into a search box. Add a page by adding an entry. */
export interface Guide {
  slug: string; title: string; description: string; answer: string;
  sections: [heading: string, points: string[]][];
  faq: [question: string, answer: string][];
  next: [href: string, label: string][];
}

export const GUIDES: Guide[] = [
  {
    slug: "how-to-bid-on-a-ppra-tender",
    title: "How to bid on a PPRA tender in Pakistan",
    description: "The steps from finding a federal tender notice to handing in your bid, and what to check before you spend money on it.",
    answer: "Find the notice, read the bidding documents to see whether you qualify, gather your papers and bid security, price the work, and submit through the way the notice names before the closing time.",
    sections: [
      ["1. Find a notice you can actually do", ["Search by your city and kind of work.", "Open the original notice and note the closing date and time.", "Skip it if there is not enough time to prepare properly."]],
      ["2. Check you qualify", ["Read the eligibility part of the bidding documents first.", "Look for required registrations, such as tax registration or a PEC category for construction.", "Look for experience and turnover you must be able to prove."]],
      ["3. Prepare the papers and the money", ["Collect registration certificates, past work orders and financial documents.", "Arrange the bid security in the form and amount the documents ask for.", "Note the document fee, if any."]],
      ["4. Price and submit", ["Cost materials, labour, transport, tax and your margin.", "Follow the submission method in the notice: many federal notices use the government's electronic system, others ask for sealed envelopes.", "Submit early and keep the receipt."]],
    ],
    faq: [
      ["Do I need to be registered to bid?", "It depends on the tender. The bidding documents say which registrations are required. Check them before you pay for anything."],
      ["Can EarnOS submit the bid for me?", "No. EarnOS helps you find and plan. You submit to the organisation that issued the tender."],
      ["What if the closing date changes?", "The issuing organisation can extend or amend a notice. Check the original page again before you submit."],
    ],
    next: [["/opportunities", "See tenders open now"], ["/tools", "Plan your closing date"], ["/pricing", "What the paid plan adds"]],
  },
  {
    slug: "best-way-to-find-tenders-in-pakistan",
    title: "The best way to find government tenders in Pakistan",
    description: "Where federal tender notices are published, how to search them by city and trade, and how not to miss a closing date.",
    answer: "Check the official source often, filter by your city and kind of work, save the searches you repeat, and keep the closing dates of the ones you want in your calendar.",
    sections: [
      ["Where the notices come from", ["Federal notices are published by the Public Procurement Regulatory Authority (PPRA).", "Projects financed by the World Bank publish their own procurement notices.", "Provinces and some organisations publish separately, so no single list is complete."]],
      ["A routine that works", ["Choose your trade and city once, and look at what matches.", "Save the words you search for, and check what is new in them.", "Save a tender as soon as it interests you, so you are reminded before it closes."]],
      ["Before you act", ["Open the original notice: a copy anywhere else can be out of date.", "Read the documents before deciding you can bid."]],
    ],
    faq: [
      ["Is it free to search tenders on EarnOS?", "Yes. Searching, the notices and the closing dates are free."],
      ["Does EarnOS list every tender in Pakistan?", "No. It reads PPRA and World Bank notices. Coverage is partial, and each result links to its source."],
    ],
    next: [["/opportunities", "Search tenders"], ["/alerts", "Save a search"], ["/pricing", "What the paid plan adds"]],
  },
  {
    slug: "how-to-keep-udhaar-khata-for-your-shop",
    title: "How to keep an udhaar khata for your shop and get paid on time",
    description: "A simple daily habit for recording credit, reminding customers politely and knowing your cash at closing time.",
    answer: "Write every credit sale the moment it happens, record payments against the same name, send a polite reminder when a balance grows old, and total your cash every evening.",
    sections: [
      ["Write it at the counter", ["Record the name and amount before the customer leaves.", "Use one spelling for each customer, so the balance stays in one place."]],
      ["Remind politely", ["Send a short, friendly message with the amount.", "Agree a day for payment and note it.", "Decide a limit for each customer and keep to it."]],
      ["Close the day", ["Cash from today is cash sales plus money received back, less what you spent.", "Credit you gave is not cash, however good the customer."]],
    ],
    faq: [
      ["Is the EarnOS day book free?", "Yes. Sales, expenses, udhaar, reminders and the reorder list are free."],
      ["Where is my khata kept?", "Only on your own phone or computer. Download a copy now and then, so it is not lost with the phone."],
    ],
    next: [["/daybook", "Open the day book"], ["/business/shopkeeper", "Tools for shopkeepers"], ["/pricing", "What the paid plan adds"]],
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
/** The FAQ in the form search engines read. "<" is escaped so text can never close the script tag. */
export const faqJson = (g: Guide) => JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: g.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }).replace(/</g, "\\u003c");
