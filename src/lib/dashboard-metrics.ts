export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  href?: string;
  hint?: string;
}

export interface ReadinessSummary {
  completedCount: number;
  totalCount: number;
  percentage: number;
  items: ChecklistItem[];
}

export interface CustomerBookingSummaryInput {
  status: string;
  totalAmount: number;
}

export interface CustomerDashboardStats {
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalSpent: number;
}

/**
 * Computes customer dashboard KPI statistics from actual booking records.
 */
export function computeCustomerDashboardStats(
  bookings: CustomerBookingSummaryInput[]
): CustomerDashboardStats {
  let activeBookings = 0;
  let completedBookings = 0;
  let cancelledBookings = 0;
  let totalSpent = 0;

  for (const b of bookings) {
    if (b.status === "COMPLETED") {
      completedBookings += 1;
      totalSpent += b.totalAmount;
    } else if (b.status === "CANCELLED" || b.status === "REJECTED") {
      cancelledBookings += 1;
    } else {
      activeBookings += 1;
      totalSpent += b.totalAmount;
    }
  }

  return {
    totalBookings: bookings.length,
    activeBookings,
    completedBookings,
    cancelledBookings,
    totalSpent,
  };
}

/**
 * Evaluates customer profile completeness from session/user profile and saved addresses.
 */
export function computeCustomerProfileCompletion(params: {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  addressCount: number;
}): ReadinessSummary {
  const items: ChecklistItem[] = [
    {
      id: "name",
      label: "Full name added",
      completed: Boolean(params.name && params.name.trim().length >= 2),
      hint: "Personalizes bookings with service partners",
    },
    {
      id: "phone",
      label: "Mobile number verified",
      completed: Boolean(params.phone && params.phone.trim().length >= 10),
      hint: "Used for partner arrival alerts",
    },
    {
      id: "email",
      label: "Email linked for receipts",
      completed: Boolean(params.email && params.email.trim().length > 0),
      hint: "Add your email via Edit Profile",
    },
    {
      id: "address",
      label: "Saved Noida service address",
      completed: params.addressCount > 0,
      hint: "Enables 1-click checkout",
    },
  ];

  const completedCount = items.filter((item) => item.completed).length;
  const totalCount = items.length;
  const percentage = Math.round((completedCount / totalCount) * 100);

  return { completedCount, totalCount, percentage, items };
}

/**
 * Evaluates partner onboarding & operational readiness from real provider records.
 */
export function computeProviderReadiness(params: {
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  kycDocumentsCount: number;
  activeServicesCount: number;
  availabilitySlotsCount: number;
  hasPayoutDetails: boolean;
  hasBioAndAddress: boolean;
}): ReadinessSummary {
  const items: ChecklistItem[] = [
    {
      id: "kyc",
      label:
        params.verificationStatus === "VERIFIED"
          ? "Government KYC verified"
          : params.kycDocumentsCount > 0
          ? "KYC documents submitted (awaiting approval)"
          : "Upload Aadhaar / PAN verification",
      completed: params.verificationStatus === "VERIFIED",
      href: "/provider/onboarding",
    },
    {
      id: "services",
      label: "Active service rate card configured",
      completed: params.activeServicesCount > 0,
      href: "/provider/services",
    },
    {
      id: "availability",
      label: "Weekly time slots scheduled",
      completed: params.availabilitySlotsCount > 0,
      href: "/provider/availability",
    },
    {
      id: "payout",
      label: "Bank account or UPI payout linked",
      completed: params.hasPayoutDetails,
      href: "/provider/onboarding",
    },
    {
      id: "profile",
      label: "Bio & Noida coverage address complete",
      completed: params.hasBioAndAddress,
      href: "/provider/onboarding",
    },
  ];

  const completedCount = items.filter((item) => item.completed).length;
  const totalCount = items.length;
  const percentage = Math.round((completedCount / totalCount) * 100);

  return { completedCount, totalCount, percentage, items };
}
