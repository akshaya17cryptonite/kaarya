import { redirect } from "next/navigation";
import Link from "next/link";
import { type Prisma, BookingStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import { getSession } from "@/modules/auth/service";
import { prisma, isMockMode } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import {
  computeCustomerDashboardStats,
  computeCustomerProfileCompletion,
} from "@/lib/dashboard-metrics";
import { getUserAddresses } from "@/modules/users/service";
import { getUserFavoriteProviders } from "@/modules/favorites/service";
import { siteConfig } from "@/config/site";
import { AddAddressButton, AddressActions } from "@/components/customer/address-dialog";
import { ProfileEditorDialog } from "@/components/customer/profile-editor-dialog";
import { RecentlyViewedSection } from "@/components/customer/recently-viewed";
import {
  AccountBookingsPanel,
  type SerializedCustomerBooking,
} from "@/components/customer/account-bookings-panel";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import {
  MapPin,
  Wrench,
  ShoppingBag,
  Clock,
  Wallet,
  Heart,
  CheckCircle2,
  Circle,
  Zap,
  Sparkles,
  ArrowRight,
} from "lucide-react";

export const dynamic = "force-dynamic";

type CustomerWithBookings = Prisma.UserGetPayload<{
  include: {
    profile: true;
    addresses: true;
    bookings: {
      include: {
        service: true;
        provider: {
          include: {
            user: {
              include: { profile: true };
            };
          };
        };
        payment: true;
        review: true;
      };
    };
  };
}>;

export default async function CustomerAccountPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login?redirectTo=/account");
  }

  // Load customer bookings & addresses safely
  let customer: CustomerWithBookings | null = null;
  if (!isMockMode) {
    try {
      customer = await prisma.user.findUnique({
        where: { id: session.id },
        include: {
          profile: true,
          addresses: true,
          bookings: {
            include: {
              service: true,
              provider: {
                include: {
                  user: {
                    include: { profile: true },
                  },
                },
              },
              payment: true,
              review: true,
            },
            orderBy: { createdAt: "desc" },
          },
        },
      });
    } catch (err) {
      console.warn("DB not connected for account page, using default:", (err as Error).message);
    }
  }

  const fallbackBookings = isMockMode
    ? [
        {
          id: "bk_seed_001",
          bookingNumber: "BK-202610-8401",
          status: BookingStatus.ACCEPTED,
          scheduledDate: new Date(Date.now() + 24 * 3600 * 1000),
          timeSlot: "10:00 AM - 12:00 PM",
          customerNotes: "Bathroom flush tank is leaking continuously into the bowl.",
          totalAmount: 513,
          service: { id: "cat_plumbing_s_2", name: "Toilet & Washbasin Fitting" },
          provider: {
            id: "p1",
            averageRating: 4.8,
            totalReviews: 42,
            user: { profile: { name: "Ramesh Verma" } },
          },
          payment: { status: PaymentStatus.PAID, method: PaymentMethod.ONLINE },
          review: null,
        },
        {
          id: "bk_seed_003",
          bookingNumber: "BK-202610-8403",
          status: BookingStatus.COMPLETED,
          scheduledDate: new Date(Date.now() - 3 * 24 * 3600 * 1000),
          timeSlot: "02:30 PM - 04:30 PM",
          customerNotes: "Ceiling fan regulator replacement in master bedroom.",
          totalAmount: 369,
          service: { id: "cat_elec_s_0", name: "Ceiling Fan Installation & Repair" },
          provider: {
            id: "p2",
            averageRating: 4.9,
            totalReviews: 67,
            user: { profile: { name: "Suresh Sharma" } },
          },
          payment: { status: PaymentStatus.PAID, method: PaymentMethod.ONLINE },
          review: { rating: 5 },
        },
      ]
    : [];

  const bookings = customer?.bookings?.length ? customer.bookings : fallbackBookings;
  const [addresses, favorites] = await Promise.all([
    customer?.addresses && customer.addresses.length > 0
      ? Promise.resolve(customer.addresses)
      : getUserAddresses(session.id),
    getUserFavoriteProviders(session.id),
  ]);

  // Serialize bookings safely for client tabs
  const serializedBookings: SerializedCustomerBooking[] = bookings.map((b) => ({
    id: b.id,
    bookingNumber: b.bookingNumber,
    status: b.status,
    scheduledDate:
      b.scheduledDate instanceof Date
        ? b.scheduledDate.toISOString()
        : String(b.scheduledDate),
    timeSlot: b.timeSlot,
    customerNotes: b.customerNotes ?? null,
    totalAmount: b.totalAmount,
    service: {
      id: b.service.id,
      name: b.service.name,
    },
    provider: {
      id: b.provider.id,
      averageRating: b.provider.averageRating,
      totalReviews: b.provider.totalReviews,
      name: b.provider.user.profile?.name || "Verified Partner",
    },
    payment: b.payment
      ? {
          status: b.payment.status,
          method: b.payment.method,
        }
      : null,
  }));

  // Compute KPI stats and Profile Completion via shared metrics helpers
  const customerStats = computeCustomerDashboardStats(serializedBookings);
  const profileCompletion = computeCustomerProfileCompletion({
    name: session.name,
    phone: session.phone,
    email: session.email,
    addressCount: addresses.length,
  });
  const profileChecks = profileCompletion.items;
  const profileCompletionPct = profileCompletion.percentage;

  return (
    <div className="container py-8 space-y-6">
      {/* Personalized Welcome & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xl font-bold border-2 border-primary/20 shrink-0">
            {session.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight truncate">
              Welcome back, {session.name.split(" ")[0]}
            </h1>
            <p className="text-sm text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
              <span>{session.phone}</span>
              {session.email && <span className="truncate">• {session.email}</span>}
              <Badge variant="secondary">Customer Account</Badge>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ProfileEditorDialog
            initialName={session.name}
            initialEmail={session.email}
            phone={session.phone}
          />
          <Link href="/services">
            <Button className="gap-2">
              <Wrench className="w-4 h-4" />
              <span>Book a New Service</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 sm:p-5">
          <span className="text-xs font-medium text-muted-foreground flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5">
              <ShoppingBag className="w-4 h-4 text-primary" />
              Total Bookings
            </span>
            <InfoTooltip text="Total service requests placed from your customer account." />
          </span>
          <p className="text-2xl font-bold mt-2">{customerStats.totalBookings}</p>
          <span className="text-[11px] text-muted-foreground">
            {customerStats.completedBookings} completed successfully
          </span>
        </Card>

        <Card className="p-4 sm:p-5">
          <span className="text-xs font-medium text-muted-foreground flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-500" />
              Active Jobs
            </span>
            <InfoTooltip text="Bookings currently requested, partner-confirmed, or in progress." />
          </span>
          <p className="text-2xl font-bold mt-2">{customerStats.activeBookings}</p>
          <span className="text-[11px] text-muted-foreground">
            {customerStats.activeBookings > 0
              ? "Live tracking & chat available"
              : "No upcoming visits scheduled"}
          </span>
        </Card>

        <Card className="p-4 sm:p-5">
          <span className="text-xs font-medium text-muted-foreground flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-emerald-600" />
              Total Spent
            </span>
            <InfoTooltip text="Sum of all active and completed bookings including platform fee and GST." />
          </span>
          <p className="text-2xl font-bold mt-2 text-emerald-600">
            {formatCurrency(customerStats.totalSpent)}
          </p>
          <span className="text-[11px] text-muted-foreground">
            Protected by 30-day warranty
          </span>
        </Card>

        <Card className="p-4 sm:p-5">
          <span className="text-xs font-medium text-muted-foreground flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-rose-500" />
              Saved Partners
            </span>
            <InfoTooltip text="Verified local professionals saved for fast 1-click rebooking." />
          </span>
          <p className="text-2xl font-bold mt-2">{favorites.length}</p>
          <span className="text-[11px] text-muted-foreground">
            Noida verified specialists
          </span>
        </Card>
      </div>

      {/* Profile Completion Meter */}
      <Card className="p-4 sm:p-5 bg-muted/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-foreground">
                Account Readiness: {profileCompletionPct}%
              </span>
              {profileCompletionPct === 100 ? (
                <Badge variant="success" className="text-[10px]">
                  Ready for 1-Click Checkout
                </Badge>
              ) : (
                <Badge variant="warning" className="text-[10px]">
                  Complete profile for faster booking
                </Badge>
              )}
            </div>
            <div className="w-full max-w-md bg-muted rounded-full h-2 overflow-hidden">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{ width: `${profileCompletionPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {profileChecks.map((check) => (
              <span
                key={check.id}
                title={check.hint}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                  check.completed
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                    : "bg-background border-border text-muted-foreground"
                }`}
              >
                {check.completed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Circle className="w-3.5 h-3.5" />
                )}
                <span>{check.label}</span>
              </span>
            ))}
          </div>
        </div>
      </Card>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Main Area (2 Cols): Filterable Bookings, Saved Pros & Recently Viewed */}
        <div className="lg:col-span-2 space-y-8">
          <AccountBookingsPanel
            bookings={serializedBookings}
            favorites={favorites}
          />

          <RecentlyViewedSection variant="embedded" maxItems={3} />
        </div>

        {/* Right Sidebar (1 Col): Saved Addresses & Quick Book Shortcuts */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span>Saved Addresses</span>
                </CardTitle>
                <AddAddressButton />
              </div>
              <CardDescription>
                Service locations in Noida for rapid booking.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {addresses.length === 0 ? (
                <div className="text-center py-6 border border-dashed rounded-lg space-y-2">
                  <MapPin className="w-6 h-6 text-muted-foreground mx-auto opacity-50" />
                  <p className="text-xs text-muted-foreground">No saved addresses yet.</p>
                  <AddAddressButton />
                </div>
              ) : (
                addresses.map((addr) => (
                  <div key={addr.id} className="border p-3 rounded-lg text-xs space-y-2 bg-muted/20">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground">{addr.label || "Address"}</span>
                      {addr.isDefault && (
                        <Badge variant="secondary" className="text-[10px]">Default</Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground leading-relaxed">{addr.streetAddress}</p>
                    {addr.landmark && (
                      <p className="text-muted-foreground text-[11px]">Near {addr.landmark}</p>
                    )}
                    <p className="font-medium text-foreground text-[11px]">
                      {addr.city}, {addr.state} - {addr.postalCode}
                    </p>
                    <AddressActions addressId={addr.id} isDefault={addr.isDefault} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Quick Book Shortcuts */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Service Shortcuts</CardTitle>
              <CardDescription>
                Instant fixed-rate dispatch across Noida sectors
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {siteConfig.categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/services/${cat.slug}/${siteConfig.defaultCity.slug}`}
                  className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/20 hover:bg-muted/50 hover:border-primary/40 transition-colors text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    {cat.slug === "plumber" ? (
                      <Wrench className="w-4 h-4 text-emerald-600" />
                    ) : cat.slug === "electrician" ? (
                      <Zap className="w-4 h-4 text-amber-500" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-blue-500" />
                    )}
                    <div>
                      <span className="font-semibold text-foreground block">{cat.name}</span>
                      <span className="text-[11px] text-muted-foreground">
                        From {formatCurrency(cat.startingPrice)}
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
