// The 24 directory groups, and how an imported business is put in one.
// Framer let members type any industry, so each label they typed maps to a
// group; a few businesses whose label doesn't fit (or that share one label
// across several businesses) are named below instead. No member names here:
// this repository is public.

export const GROUPS = [
  "Accounting & Tax",
  "Automotive & Transportation",
  "Banking & Lending",
  "Business Services & Consulting",
  "Cleaning & Janitorial",
  "Construction & Trades",
  "Events & Hospitality",
  "Financial Planning",
  "Fitness & Sports",
  "Food & Beverage",
  "Health & Wellness",
  "Healthcare",
  "Home Services",
  "Insurance",
  "Landscaping & Outdoor Living",
  "Legal Services",
  "Marketing & Advertising",
  "Nonprofit & Community",
  "Pest & Wildlife Control",
  "Photography & Video",
  "Real Estate",
  "Senior Living & Care",
  "Technology & IT",
  "Web Design & Branding",
] as const;

export type Group = (typeof GROUPS)[number];

const LABELS: Record<string, Group> = {
  "accounting services": "Accounting & Tax",
  "accounting": "Accounting & Tax",
  "advertising": "Marketing & Advertising",
  "aerial documentation": "Photography & Video",
  "all - manufacturing, healthcare, retail, industrial, etc": "Business Services & Consulting",
  "automotive": "Automotive & Transportation",
  "banking and finance": "Banking & Lending",
  "banking": "Banking & Lending",
  "branding & web design services": "Web Design & Branding",
  "business coaching": "Business Services & Consulting",
  "business internet and security": "Technology & IT",
  "business services": "Accounting & Tax",
  "business solutions": "Business Services & Consulting",
  "catering": "Food & Beverage",
  "cleaning & janitorial services": "Cleaning & Janitorial",
  "commercial & corporate photography": "Photography & Video",
  "commercial and residential painting": "Construction & Trades",
  "comprehensive financial planning": "Financial Planning",
  "construction / civil engineering": "Construction & Trades",
  "construction": "Construction & Trades",
  "custom software solutions": "Technology & IT",
  "digital market": "Marketing & Advertising",
  "digital print, promotional products, custom apparel": "Marketing & Advertising",
  "dryer and hvac duct cleaning and repairs": "Home Services",
  "events, weddings, funerals": "Events & Hospitality",
  "events": "Food & Beverage",
  "finance & insurance": "Financial Planning",
  "financial services": "Financial Planning",
  "fitness / health": "Fitness & Sports",
  "fitness": "Fitness & Sports",
  "food/beverage": "Food & Beverage",
  "funeral & cremation pre-planning": "Senior Living & Care",
  "grant consultant and donor development strategist": "Nonprofit & Community",
  "health & wellness": "Health & Wellness",
  "health and wellness": "Health & Wellness",
  "health care": "Healthcare",
  "health insurance": "Insurance",
  "healthcare": "Healthcare",
  "hospitality": "Events & Hospitality",
  "insurance": "Insurance",
  "janitorial": "Cleaning & Janitorial",
  "legal services": "Legal Services",
  "magazine publisher": "Marketing & Advertising",
  "mechanic, automotive & diesel": "Automotive & Transportation",
  "media": "Marketing & Advertising",
  "merchant services": "Business Services & Consulting",
  "non-profit": "Nonprofit & Community",
  "outdoor living, hardscaping, landscaping": "Landscaping & Outdoor Living",
  "painting": "Construction & Trades",
  "personal insurance": "Insurance",
  "pest control": "Pest & Wildlife Control",
  "photography": "Photography & Video",
  "plumbing": "Home Services",
  "professional organizing & move management services": "Home Services",
  "professional services / interior design": "Construction & Trades",
  "public accounting": "Accounting & Tax",
  "real estate": "Real Estate",
  "realty": "Real Estate",
  "restaurant success": "Business Services & Consulting",
  "roofing": "Construction & Trades",
  "senior housing": "Senior Living & Care",
  "senior living": "Senior Living & Care",
  "senior transitions": "Senior Living & Care",
  "sports performance": "Fitness & Sports",
  "supplemental benefits": "Insurance",
  "tax mitigation consulting": "Accounting & Tax",
  "technology computer support": "Technology & IT",
  "technology/ security": "Technology & IT",
  "various industries": "Senior Living & Care",
  "waste industry": "Construction & Trades",
  "web & graphic design": "Web Design & Branding",
  "website design": "Web Design & Branding",
  "wellness": "Health & Wellness",
  "wildlife / pest / termite / crawlspaces": "Pest & Wildlife Control",
};

// Business name (lower case) → group, where the label alone gets it wrong.
const BUSINESSES: Record<string, Group> = {
  "people international": "Nonprofit & Community",
  "preferred care at home of east tn - chattanooga": "Senior Living & Care",
  "styled & staged": "Real Estate",
  "three ladies and a plan": "Business Services & Consulting",
  "b.o.s.s. lady chattanooga": "Business Services & Consulting",
  "onepagerr": "Technology & IT",
  "johan photographer": "Photography & Video",
  "sabado ventures": "Business Services & Consulting",
};

// Framer lists one industry per line. When there's one per business they
// pair up in order; otherwise the first applies to all of them.
export function groupFor(labels: string[], businessName: string, index: number, businessCount: number): Group | null {
  const byName = BUSINESSES[businessName.trim().toLowerCase()];
  if (byName) return byName;
  const label = (labels.length === businessCount ? labels[index] : labels[0]) ?? "";
  return LABELS[label.trim().toLowerCase()] ?? null;
}
