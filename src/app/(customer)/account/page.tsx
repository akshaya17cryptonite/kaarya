import { redirect } from "next/navigation";
import Link from "next/link";
import { type Prisma, BookingStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import { getSession } from "@/modules/auth/service";
import { prisma, isMockMode } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getUserAddresses } from "@/modules/users/service";
import { getUserFavoriteProviders } from "@/modules/favorites/service";
import { AddAddressButton, AddressActions } from "@/components/customer/address-dialog";
import { ProfileEditorDialog } from "@/components/customer/profile-editor-dialog";
import { FavoriteButton } from "@/components/customer/favorite-button";
import { RecentlyViewedSection } from "@/components/customer/recently-viewed";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Calendar, Clock, Wrench, MessageSquare, ArrowRight, Heart, Star } from "lucide-react";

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

  return (
    <div className="container py-8 space-y-8">
      {/* Profile Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xl font-bold border-2 border-primary/20">
            {session.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{session.name}</h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2 mt-0.5">
              <span>{session.phone}</span>
              {session.email && <span>• {session.email}</span>}
              <Badge variant="secondary" className="ml-2">Customer Account</Badge>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ProfileEditorDialog
            initialName={session.name}
            initialEmail={session.email}
            phone={session.phone}
          />
          <Link href="/">
            <Button className="gap-2">
              <Wrench className="w-4 h-4" />
              <span>Book a New Service</span>
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Bookings Section (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight">Your Service Bookings</h2>
            <span className="text-xs text-muted-foreground font-medium">
              {bookings.length} {bookings.length === 1 ? "booking" : "bookings"} total
            </span>
          </div>

          {bookings.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent className="space-y-4">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">No bookings yet</h3>
                  <p className="text-sm text-muted-foreground">
                    Discover verified plumbers, electricians, and cleaners in Noida.
                  </p>
                </div>
                <Link href="/">
                  <Button variant="default">Browse Services</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => {
                const statusBadgeVariant =
                  booking.status === "COMPLETED"
                    ? "success"
                    : booking.status === "IN_PROGRESS"
                    ? "warning"
                    : booking.status === "ACCEPTED"
                    ? "info"
                    : "secondary";

                return (
                  <Card key={booking.id} className="overflow-hidden hover:shadow-md transition">
                    <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b bg-muted/10">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-muted-foreground">
                            {booking.bookingNumber}
                          </span>
                          <Badge variant={statusBadgeVariant}>{booking.status}</Badge>
                        </div>
                        <h3 className="font-bold text-lg mt-1">{booking.service.name}</h3>
                      </div>
                      <div className="text-left sm:text-right">
                        <span className="text-xs text-muted-foreground block">Total Amount</span>
                        <span className="text-lg font-bold text-foreground">
                          {formatCurrency(booking.totalAmount)}
                        </span>
                      </div>
                    </div>

                    <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground text-xs">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Scheduled Date: <strong>{formatDate(booking.scheduledDate)}</strong></span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground text-xs">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Time Slot: <strong>{booking.timeSlot}</strong></span>
                        </div>
                        {booking.customerNotes && (
                          <p className="text-xs text-muted-foreground mt-2 italic bg-muted/40 p-2 rounded">
                            &ldquo;{booking.customerNotes}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="space-y-2 sm:border-l sm:pl-4">
                        <span className="text-xs text-muted-foreground block">Assigned Professional</span>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                            {booking.provider.user.profile?.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-xs">{booking.provider.user.profile?.name}</p>
                            <p className="text-[11px] text-muted-foreground">
                              ⭐ {booking.provider.averageRating} ({booking.provider.totalReviews} reviews)
                            </p>
                          </div>
                        </div>

                        {booking.payment && (
                          <div className="pt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
                            <span className="font-medium">Payment:</span>
                            <Badge variant={booking.payment.status === "PAID" ? "success" : "warning"} className="text-[10px] py-0 px-1.5">
                              {booking.payment.status} ({booking.payment.method})
                            </Badge>
                          </div>
                        )}
                      </div>
                    </CardContent>

                    <div className="px-5 py-3 border-t bg-muted/20 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        Service updates & partner communication:
                      </span>
                      <Link href={`/bookings/${booking.id}`}>
                        <Button size="sm" variant="outline" className="gap-1.5 text-xs h-8">
                          <MessageSquare className="w-3.5 h-3.5 text-primary" />
                          <span>Track & Chat</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Recently Viewed Services & Providers */}
          <RecentlyViewedSection variant="embedded" maxItems={3} />
        </div>

        {/* Saved Addresses & Favorites Sidebar (1 Col) */}
        <div className="space-y-6">
          {/* Saved Professionals Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-500" />
                  <span>Saved Professionals</span>
                </CardTitle>
                <Badge variant="secondary" className="text-[11px]">
                  {favorites.length}
                </Badge>
              </div>
              <CardDescription>
                Quickly re-book your trusted service partners.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {favorites.length === 0 ? (
                <div className="text-center py-6 border border-dashed rounded-lg space-y-2 px-3">
                  <Heart className="w-6 h-6 text-muted-foreground mx-auto opacity-50" />
                  <p className="text-xs text-muted-foreground">
                    Tap the heart icon on any verified provider to save them here.
                  </p>
                  <Link href="/services">
                    <Button variant="outline" size="sm" className="text-xs h-8">
                      Explore Services
                    </Button>
                  </Link>
                </div>
              ) : (
                favorites.map((fav) => (
                  <div
                    key={fav.providerId}
                    className="border p-3 rounded-xl text-xs space-y-2.5 bg-muted/20"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 border border-primary/20">
                          {fav.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/providers/${fav.providerId}`}
                            className="font-bold text-foreground hover:text-primary truncate block"
                          >
                            {fav.name}
                          </Link>
                          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-0.5 font-semibold text-foreground">
                              <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                              {fav.averageRating}
                            </span>
                            <span>•</span>
                            <span className="truncate">{fav.categoryName}</span>
                          </div>
                        </div>
                      </div>
                      <FavoriteButton
                        providerId={fav.providerId}
                        providerName={fav.name}
                        initialFavorite={true}
                        variant="icon"
                        className="w-8 h-8 shrink-0"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <Link href={`/providers/${fav.providerId}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full h-7 text-[11px]">
                          Profile
                        </Button>
                      </Link>
                      <Link
                        href={`/checkout/${fav.defaultServiceId}?providerId=${fav.providerId}`}
                        className="flex-1"
                      >
                        <Button size="sm" className="w-full h-7 text-[11px]">
                          Book Again
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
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
                    {addr.landmark && <p className="text-muted-foreground text-[11px]">Near {addr.landmark}</p>}
                    <p className="font-medium text-foreground text-[11px]">{addr.city}, {addr.state} - {addr.postalCode}</p>
                    <AddressActions addressId={addr.id} isDefault={addr.isDefault} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
