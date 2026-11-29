"use client";

import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { type FavoriteProviderItem } from "@/modules/favorites/service";
import { FavoriteButton } from "@/components/customer/favorite-button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  Clock,
  MessageSquare,
  ArrowRight,
  Heart,
  Star,
  CheckCircle2,
  XCircle,
} from "lucide-react";

export interface SerializedCustomerBooking {
  id: string;
  bookingNumber: string;
  status: string;
  scheduledDate: string;
  timeSlot: string;
  customerNotes: string | null;
  totalAmount: number;
  service: {
    id: string;
    name: string;
  };
  provider: {
    id: string;
    averageRating: number;
    totalReviews: number;
    name: string;
  };
  payment: {
    status: string;
    method: string;
  } | null;
}

interface AccountBookingsPanelProps {
  bookings: SerializedCustomerBooking[];
  favorites: FavoriteProviderItem[];
}

export function AccountBookingsPanel({
  bookings,
  favorites,
}: AccountBookingsPanelProps) {
  const activeBookings = bookings.filter(
    (b) =>
      b.status === "REQUESTED" ||
      b.status === "ACCEPTED" ||
      b.status === "IN_PROGRESS"
  );
  const completedBookings = bookings.filter((b) => b.status === "COMPLETED");
  const cancelledBookings = bookings.filter(
    (b) => b.status === "CANCELLED" || b.status === "REJECTED"
  );

  const renderBookingCard = (booking: SerializedCustomerBooking) => {
    const statusBadgeVariant =
      booking.status === "COMPLETED"
        ? "success"
        : booking.status === "IN_PROGRESS"
        ? "warning"
        : booking.status === "ACCEPTED"
        ? "info"
        : booking.status === "CANCELLED" || booking.status === "REJECTED"
        ? "destructive"
        : "secondary";

    return (
      <Card
        key={booking.id}
        className="overflow-hidden hover:shadow-md transition"
      >
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b bg-muted/10">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-muted-foreground">
                {booking.bookingNumber}
              </span>
              <Badge variant={statusBadgeVariant}>{booking.status}</Badge>
            </div>
            <h3 className="font-bold text-lg mt-1">{booking.service.name}</h3>
          </div>
          <div className="text-left sm:text-right">
            <span className="text-xs text-muted-foreground block">
              Total Amount
            </span>
            <span className="text-lg font-bold text-foreground">
              {formatCurrency(booking.totalAmount)}
            </span>
          </div>
        </div>

        <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-muted-foreground text-xs">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>
                Scheduled Date:{" "}
                <strong>{formatDate(booking.scheduledDate)}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground text-xs">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>
                Time Slot: <strong>{booking.timeSlot}</strong>
              </span>
            </div>
            {booking.customerNotes && (
              <p className="text-xs text-muted-foreground mt-2 italic bg-muted/40 p-2 rounded">
                &ldquo;{booking.customerNotes}&rdquo;
              </p>
            )}
          </div>

          <div className="space-y-2 sm:border-l sm:pl-4">
            <span className="text-xs text-muted-foreground block">
              Assigned Professional
            </span>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                {booking.provider.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <Link
                  href={`/providers/${booking.provider.id}`}
                  className="font-semibold text-xs hover:text-primary truncate block"
                >
                  {booking.provider.name}
                </Link>
                <p className="text-[11px] text-muted-foreground">
                  ⭐ {booking.provider.averageRating} (
                  {booking.provider.totalReviews} reviews)
                </p>
              </div>
            </div>

            {booking.payment && (
              <div className="pt-2 text-[11px] text-muted-foreground flex flex-wrap items-center gap-1.5">
                <span className="font-medium">Payment:</span>
                <Badge
                  variant={
                    booking.payment.status === "PAID" ? "success" : "warning"
                  }
                  className="text-[10px] py-0 px-1.5"
                >
                  {booking.payment.status} ({booking.payment.method})
                </Badge>
              </div>
            )}
          </div>
        </CardContent>

        <div className="px-5 py-3 border-t bg-muted/20 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            Track timeline, chat, or request 30-day rework:
          </span>
          <Link href={`/bookings/${booking.id}`}>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-xs h-8"
            >
              <MessageSquare className="w-3.5 h-3.5 text-primary" />
              <span>Track & Chat</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </Card>
    );
  };

  const renderEmptyBookings = (
    title: string,
    description: string,
    icon: "calendar" | "completed" | "cancelled" = "calendar"
  ) => {
    const Icon =
      icon === "completed"
        ? CheckCircle2
        : icon === "cancelled"
        ? XCircle
        : Calendar;

    return (
      <Card className="text-center py-10 border-dashed">
        <CardContent className="space-y-3">
          <div className="w-11 h-11 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
            <Icon className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-semibold text-base">{title}</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {description}
            </p>
          </div>
          <Link href="/services">
            <Button size="sm" variant="outline" className="text-xs">
              Browse Standardized Services
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  };

  return (
    <Tabs defaultValue="all" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">
          Service Bookings & Favorites
        </h2>
        <span className="text-xs text-muted-foreground font-medium">
          {bookings.length} {bookings.length === 1 ? "booking" : "bookings"} •{" "}
          {favorites.length} saved pros
        </span>
      </div>

      <TabsList className="grid grid-cols-2 sm:grid-cols-5 h-auto p-1.5 gap-1 w-full">
        <TabsTrigger value="all" className="text-xs py-2">
          All ({bookings.length})
        </TabsTrigger>
        <TabsTrigger value="active" className="text-xs py-2">
          Active ({activeBookings.length})
        </TabsTrigger>
        <TabsTrigger value="completed" className="text-xs py-2">
          Completed ({completedBookings.length})
        </TabsTrigger>
        <TabsTrigger value="cancelled" className="text-xs py-2">
          Cancelled ({cancelledBookings.length})
        </TabsTrigger>
        <TabsTrigger value="favorites" className="text-xs py-2 gap-1">
          <Heart className="w-3 h-3 text-rose-500" />
          <span>Saved ({favorites.length})</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="all" className="space-y-4">
        {bookings.length === 0
          ? renderEmptyBookings(
              "No bookings yet",
              "Book verified plumbers, electricians, and deep cleaners in Noida with transparent pricing."
            )
          : bookings.map(renderBookingCard)}
      </TabsContent>

      <TabsContent value="active" className="space-y-4">
        {activeBookings.length === 0
          ? renderEmptyBookings(
              "No active bookings",
              "Scheduled visits and in-progress jobs appear here with live status updates."
            )
          : activeBookings.map(renderBookingCard)}
      </TabsContent>

      <TabsContent value="completed" className="space-y-4">
        {completedBookings.length === 0
          ? renderEmptyBookings(
              "No completed jobs yet",
              "Finished visits and 30-day warranty receipts will show up here.",
              "completed"
            )
          : completedBookings.map(renderBookingCard)}
      </TabsContent>

      <TabsContent value="cancelled" className="space-y-4">
        {cancelledBookings.length === 0
          ? renderEmptyBookings(
              "No cancelled bookings",
              "You have no cancelled or declined bookings.",
              "cancelled"
            )
          : cancelledBookings.map(renderBookingCard)}
      </TabsContent>

      <TabsContent value="favorites" className="space-y-4">
        {favorites.length === 0 ? (
          <Card className="text-center py-10 border-dashed">
            <CardContent className="space-y-3">
              <div className="w-11 h-11 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
                <Heart className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold text-base">
                  No saved professionals yet
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Tap the heart icon on any verified provider card or profile page
                  to keep them handy for 1-click rebooking.
                </p>
              </div>
              <Link href="/services">
                <Button size="sm" variant="default" className="text-xs">
                  Explore Verified Partners
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {favorites.map((fav) => (
              <Card
                key={fav.providerId}
                className="p-4 space-y-3 hover:shadow-md transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0 border border-primary/20">
                      {fav.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/providers/${fav.providerId}`}
                        className="font-bold text-sm text-foreground hover:text-primary truncate block"
                      >
                        {fav.name}
                      </Link>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-foreground">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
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
                  />
                </div>

                <p className="text-xs text-muted-foreground truncate">
                  📍 {fav.currentAddress} • {fav.experienceYears} yrs exp
                </p>

                <div className="flex items-center gap-2 pt-1">
                  <Link href={`/providers/${fav.providerId}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full h-8 text-xs">
                      View Profile
                    </Button>
                  </Link>
                  <Link
                    href={`/checkout/${fav.defaultServiceId}?providerId=${fav.providerId}`}
                    className="flex-1"
                  >
                    <Button size="sm" className="w-full h-8 text-xs gap-1">
                      <span>Book Again</span>
                      <ArrowRight className="w-3 h-3" />
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
