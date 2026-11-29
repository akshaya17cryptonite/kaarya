export type SupportIssueCategory =
  | "SERVICE_QUALITY"
  | "LATE_ARRIVAL"
  | "PRICING_DISPUTE"
  | "PAYMENT_ISSUE"
  | "PARTNER_BEHAVIOR"
  | "OTHER";

export interface SupportIssueCategoryOption {
  id: SupportIssueCategory;
  label: string;
}

export const SUPPORT_ISSUE_CATEGORIES: SupportIssueCategoryOption[] = [
  { id: "SERVICE_QUALITY", label: "Service Quality / 30-Day Rework" },
  { id: "LATE_ARRIVAL", label: "Late Arrival / No-Show" },
  { id: "PRICING_DISPUTE", label: "Billing / Extra Charges" },
  { id: "PAYMENT_ISSUE", label: "Payment / Escrow Issue" },
  { id: "PARTNER_BEHAVIOR", label: "Partner Conduct / Safety" },
  { id: "OTHER", label: "Other Issue" },
];

export function getSupportCategoryLabel(category: string): string {
  return (
    SUPPORT_ISSUE_CATEGORIES.find((c) => c.id === category)?.label || category
  );
}
