import type { Party } from "../../lib/invoice";

/** The own details of a business, which are only kept when somebody asks for it. Cleared with the other saved options too. */
const KEY = "fr-invoice-generator-business";
export interface Business {
  seller: Party;
  payment: string;
}

export function savedBusiness(): Business | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Business> | null;
    const { seller, payment } = saved ?? {};
    return seller && ["name", "address", "gstin", "state", "contact"].every((key) => typeof seller[key as keyof Party] === "string") && typeof payment === "string" ? { seller, payment } : null;
  } catch {
    return null;
  }
}

/** `null` deletes them. */
export function keepBusiness(business: Business | null): void {
  try {
    if (business) localStorage.setItem(KEY, JSON.stringify(business));
    else localStorage.removeItem(KEY);
  } catch {
    // Works without it.
  }
}
