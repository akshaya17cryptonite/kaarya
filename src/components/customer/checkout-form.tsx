"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/utils";
import { submitCheckoutBookingAction } from "@/modules/bookings/actions";
import {
  CheckoutBookingSchema,
  extractFieldErrors,
} from "@/modules/bookings/validation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { useToast } from "@/components/ui/use-toast";
import {
  Calendar,
  MapPin,
  ShieldCheck,
  CreditCard,
  Banknote,
  CheckCircle,
  ArrowRight,
  Loader2,
  Star,
  Home,
  Briefcase,
  Building,
} from "lucide-react";

export interface CheckoutProviderOption {
  id: string;
  name: string;
  averageRating: number;
  totalReviews: number;
  experienceYears: number;
  distanceKm?: number;
}

export interface CheckoutSavedAddress {
  id: string;
  label?: string | null;
  streetAddress: string;
  landmark?: string | null;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

export interface CheckoutDateOption {
  iso: string;
  display: string;
  isTomorrow: boolean;
}

interface CheckoutFormProps {
  service: {
    id: string;
    name: string;
    categoryName: string;
    estimatedDurationMinutes: number;
  };
  providers: CheckoutProviderOption[];
  initialProviderId: string;
  availableDates: CheckoutDateOption[];
  savedAddresses: CheckoutSavedAddress[];
  defaultCustomerName: string;
  defaultCustomerPhone: string;
  pricing: {
    servicePrice: number;
    platformFee: number;
    taxOnFee: number;
    totalCustomerPayable: number;
  };
}

const TIME_SLOTS = [
  "09:00 AM - 11:00 AM",
  "11:30 AM - 01:30 PM",
  "02:30 PM - 04:30 PM",
  "05:00 PM - 07:00 PM",
];

export function CheckoutForm({
  service,
  providers,
  initialProviderId,
  availableDates,
  savedAddresses,
  defaultCustomerName,
  defaultCustomerPhone,
  pricing,
}: CheckoutFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const defaultAddr =
    savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null;

  const [selectedProviderId, setSelectedProviderId] = useState(
    initialProviderId || providers[0]?.id || "p1"
  );
  const [scheduledDate, setScheduledDate] = useState(
    availableDates[0]?.iso || new Date().toISOString().split("T")[0]
  );
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [customerName, setCustomerName] = useState(defaultCustomerName);
  const [customerPhone, setCustomerPhone] = useState(defaultCustomerPhone);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    defaultAddr?.id || null
  );
  const [streetAddress, setStreetAddress] = useState(
    defaultAddr?.streetAddress || ""
  );
  const [landmark, setLandmark] = useState(defaultAddr?.landmark || "");
  const [postalCode, setPostalCode] = useState(
    defaultAddr?.postalCode || "201301"
  );
  const [customerNotes, setCustomerNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"ONLINE" | "CASH">(
    "ONLINE"
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const selectedProvider =
    providers.find((p) => p.id === selectedProviderId) || providers[0];

  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const applySavedAddress = (addr: CheckoutSavedAddress) => {
    setSelectedAddressId(addr.id);
    setStreetAddress(addr.streetAddress);
    setLandmark(addr.landmark || "");
    setPostalCode(addr.postalCode || "201301");
    clearFieldError("streetAddress");
    clearFieldError("postalCode");
  };

  const getAddressLabelIcon = (label?: string | null) => {
    const normalized = label?.toLowerCase() || "";
    if (normalized.includes("office") || normalized.includes("work")) {
      return <Briefcase className="w-3.5 h-3.5" />;
    }
    if (normalized.includes("home")) {
      return <Home className="w-3.5 h-3.5" />;
    }
    return <Building className="w-3.5 h-3.5" />;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const payload = {
      serviceId: service.id,
      providerId: selectedProvider?.id || selectedProviderId,
      scheduledDate,
      timeSlot,
      customerName,
      customerPhone,
      streetAddress,
      landmark: landmark || undefined,
      postalCode: postalCode || undefined,
      city: "Noida",
      customerNotes: customerNotes || undefined,
      paymentMethod,
    };

    const parsed = CheckoutBookingSchema.safeParse(payload);
    if (!parsed.success) {
      const errors = extractFieldErrors(parsed.error);
      setFieldErrors(errors);
      setSubmitError(
        parsed.error.issues[0]?.message || "Please review highlighted fields."
      );
      return;
    }

    setFieldErrors({});

    startTransition(async () => {
      const formData = new FormData();
      formData.set("serviceId", payload.serviceId);
      formData.set("providerId", payload.providerId);
      formData.set("scheduledDate", payload.scheduledDate);
      formData.set("timeSlot", payload.timeSlot);
      formData.set("customerName", payload.customerName.trim());
      formData.set("customerPhone", payload.customerPhone.trim());
      formData.set("streetAddress", payload.streetAddress.trim());
      formData.set("landmark", payload.landmark?.trim() || "");
      formData.set("postalCode", payload.postalCode?.trim() || "201301");
      formData.set("city", "Noida");
      formData.set("customerNotes", payload.customerNotes?.trim() || "");
      formData.set("paymentMethod", payload.paymentMethod);

      const res = await submitCheckoutBookingAction(formData);
      if (!res.success || !res.bookingId) {
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors);
        }
        setSubmitError(res.error || "Could not complete booking.");
        toast({
          variant: "destructive",
          title: "Booking Failed",
          description: res.error || "Please check your details and try again.",
        });
        return;
      }

      toast({
        variant: "success",
        title: "Booking Confirmed!",
        description: `Booking ${res.bookingNumber || ""} scheduled with ${selectedProvider?.name || "your partner"}.`,
      });
      router.push(`/bookings/${res.bookingId}`);
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 lg:grid-cols-3 gap-8"
    >
      {/* Left Form Columns (2 cols) */}
      <div className="lg:col-span-2 space-y-6">
        {submitError && (
          <div
            role="alert"
            className="bg-destructive/10 border border-destructive/30 text-destructive text-xs p-3.5 rounded-xl font-medium"
          >
            {submitError}
          </div>
        )}

        {/* 1. Assigned Professional + Switcher */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Assigned Verified Professional
            </span>
            <Badge variant="success" className="text-[10px] gap-1">
              <ShieldCheck className="w-3 h-3" />
              KYC Verified
            </Badge>
          </div>

          {selectedProvider && (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-base border shrink-0">
                {selectedProvider.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-base text-foreground">
                  {selectedProvider.name}
                </h3>
                <p className="text-xs text-muted-foreground">
                  ⭐ {selectedProvider.averageRating} ({selectedProvider.totalReviews} reviews)
                  • {selectedProvider.experienceYears} yrs exp
                </p>
              </div>
            </div>
          )}

          {providers.length > 1 && (
            <div className="pt-2 border-t space-y-2">
              <span className="text-[11px] font-semibold text-muted-foreground block">
                Switch Professional ({providers.length} available in Noida):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {providers.slice(0, 4).map((p) => {
                  const isActive = p.id === selectedProvider?.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProviderId(p.id)}
                      className={`text-left p-2.5 rounded-xl border text-xs transition flex items-center justify-between gap-2 ${
                        isActive
                          ? "border-primary bg-primary/5 text-foreground ring-1 ring-primary/30"
                          : "border-border hover:border-primary/40 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span className="font-semibold truncate">{p.name}</span>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold shrink-0">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                        {p.averageRating}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* 2. Date & Time Slot */}
        <Card className="p-6 space-y-4">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <span>1. Select Date & Time Slot</span>
          </h3>

          <div className="space-y-3">
            <Label className="text-xs text-muted-foreground">
              Choose Service Date
            </Label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {availableDates.map((d) => {
                const selected = scheduledDate === d.iso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setScheduledDate(d.iso)}
                    aria-pressed={selected}
                    className={`border rounded-xl p-2.5 text-center transition ${
                      selected
                        ? "border-primary bg-primary/10 text-primary ring-1 ring-primary/30"
                        : "hover:border-primary/50 text-foreground"
                    }`}
                  >
                    <span className="block text-xs font-semibold">{d.display}</span>
                    {d.isTomorrow && (
                      <span className="text-[10px] text-primary block mt-0.5">
                        Tomorrow
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <Label className="text-xs text-muted-foreground">
              Choose Time Slot
            </Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {TIME_SLOTS.map((slot) => {
                const selected = timeSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    aria-pressed={selected}
                    className={`border rounded-xl p-2.5 text-center transition font-medium ${
                      selected
                        ? "border-primary bg-primary/10 text-primary ring-1 ring-primary/30"
                        : "hover:border-primary/50 text-foreground"
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* 3. Service Address & Contact */}
        <Card className="p-6 space-y-4">
          <h3 className="font-bold text-base flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            <span>2. Service Address & Contact</span>
          </h3>

          {savedAddresses.length > 0 && (
            <div className="space-y-2 pb-2 border-b">
              <span className="text-[11px] font-semibold text-muted-foreground block">
                Quick-Fill Saved Address:
              </span>
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((addr) => {
                  const isActive = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition ${
                        isActive
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-muted/30 hover:bg-muted text-foreground"
                      }`}
                    >
                      {getAddressLabelIcon(addr.label)}
                      <span>{addr.label || "Saved"}</span>
                      <span className="opacity-75 truncate max-w-[140px] hidden sm:inline">
                        ({addr.streetAddress.split(",")[0]})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="customerName" className="text-xs">
                Your Name *
              </Label>
              <Input
                id="customerName"
                name="customerName"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  clearFieldError("customerName");
                }}
                placeholder="e.g. Rohit Mehta"
                aria-invalid={Boolean(fieldErrors.customerName)}
                className={fieldErrors.customerName ? "border-destructive" : ""}
              />
              {fieldErrors.customerName && (
                <p className="text-[11px] text-destructive font-medium">
                  {fieldErrors.customerName}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="customerPhone" className="text-xs">
                Phone Number *
              </Label>
              <Input
                id="customerPhone"
                name="customerPhone"
                value={customerPhone}
                onChange={(e) => {
                  setCustomerPhone(e.target.value);
                  clearFieldError("customerPhone");
                }}
                placeholder="10-digit mobile number"
                aria-invalid={Boolean(fieldErrors.customerPhone)}
                className={fieldErrors.customerPhone ? "border-destructive" : ""}
              />
              {fieldErrors.customerPhone && (
                <p className="text-[11px] text-destructive font-medium">
                  {fieldErrors.customerPhone}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="streetAddress" className="text-xs">
                House / Flat No., Society / Building *
              </Label>
              <Input
                id="streetAddress"
                name="streetAddress"
                value={streetAddress}
                onChange={(e) => {
                  setStreetAddress(e.target.value);
                  setSelectedAddressId(null);
                  clearFieldError("streetAddress");
                }}
                placeholder="e.g. Flat 402, Stellar Park Apartments, Sector 62"
                aria-invalid={Boolean(fieldErrors.streetAddress)}
                className={fieldErrors.streetAddress ? "border-destructive" : ""}
              />
              {fieldErrors.streetAddress && (
                <p className="text-[11px] text-destructive font-medium">
                  {fieldErrors.streetAddress}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="landmark" className="text-xs">
                Landmark (Optional)
              </Label>
              <Input
                id="landmark"
                name="landmark"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. Near Fortis Hospital"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="postalCode" className="text-xs">
                Noida PIN Code
              </Label>
              <Input
                id="postalCode"
                name="postalCode"
                value={postalCode}
                onChange={(e) => {
                  setPostalCode(e.target.value);
                  clearFieldError("postalCode");
                }}
                placeholder="201301"
                maxLength={6}
                aria-invalid={Boolean(fieldErrors.postalCode)}
                className={fieldErrors.postalCode ? "border-destructive" : ""}
              />
              {fieldErrors.postalCode && (
                <p className="text-[11px] text-destructive font-medium">
                  {fieldErrors.postalCode}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="customerNotes" className="text-xs">
                Special Instructions (Optional)
              </Label>
              <Input
                id="customerNotes"
                name="customerNotes"
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="e.g. Please bring water pipe connector and ladder"
              />
            </div>
          </div>
        </Card>

        {/* 4. Payment Options */}
        <Card className="p-6 space-y-4">
          <h3 className="font-bold text-base flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary" />
            <span>3. Payment Mode</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <button
              type="button"
              onClick={() => setPaymentMethod("ONLINE")}
              aria-pressed={paymentMethod === "ONLINE"}
              className={`text-left border rounded-xl p-4 flex items-start gap-3 transition ${
                paymentMethod === "ONLINE"
                  ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                  : "hover:border-primary/50"
              }`}
            >
              <div
                className={`mt-1 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  paymentMethod === "ONLINE"
                    ? "border-primary bg-primary"
                    : "border-muted-foreground"
                }`}
              >
                {paymentMethod === "ONLINE" && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                )}
              </div>
              <div>
                <span className="font-bold text-foreground flex flex-wrap items-center gap-1.5">
                  <span>Online Payment</span>
                  <Badge variant="default" className="text-[10px] py-0 px-1.5">
                    Razorpay Escrow
                  </Badge>
                </span>
                <span className="text-xs text-muted-foreground block mt-0.5">
                  UPI (GPay/PhonePe), Credit/Debit Card, Netbanking. Held safely until completion.
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("CASH")}
              aria-pressed={paymentMethod === "CASH"}
              className={`text-left border rounded-xl p-4 flex items-start gap-3 transition ${
                paymentMethod === "CASH"
                  ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                  : "hover:border-primary/50"
              }`}
            >
              <div
                className={`mt-1 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  paymentMethod === "CASH"
                    ? "border-primary bg-primary"
                    : "border-muted-foreground"
                }`}
              >
                {paymentMethod === "CASH" && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                )}
              </div>
              <div>
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <Banknote className="w-4 h-4 text-emerald-600" />
                  <span>Pay on Service</span>
                </span>
                <span className="text-xs text-muted-foreground block mt-0.5">
                  Pay cash or UPI directly to the professional after job completion.
                </span>
              </div>
            </button>
          </div>
        </Card>
      </div>

      {/* Right Summary Sidebar (1 col) */}
      <div className="space-y-6">
        <Card className="p-6 space-y-5 lg:sticky lg:top-24">
          <div className="border-b pb-4 space-y-1">
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
              Booking Summary
            </span>
            <h3 className="font-bold text-lg text-foreground">{service.name}</h3>
            <p className="text-xs text-muted-foreground">
              {service.categoryName} in Noida • ~{service.estimatedDurationMinutes} mins
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Item Total</span>
              <span className="font-medium text-foreground">
                {formatCurrency(pricing.servicePrice)}
              </span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span className="flex items-center gap-1">
                <span>Platform Convenience Fee</span>
                <InfoTooltip text="Covers 24/7 Noida support, background verification, and escrow protection." />
              </span>
              <span className="font-medium text-foreground">
                {formatCurrency(pricing.platformFee)}
              </span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>GST on Fee (18%)</span>
              <span className="font-medium text-foreground">
                {formatCurrency(pricing.taxOnFee)}
              </span>
            </div>
            <div className="border-t pt-3 flex justify-between text-base font-bold text-foreground">
              <span>Total Amount</span>
              <span className="text-primary text-xl font-extrabold">
                {formatCurrency(pricing.totalCustomerPayable)}
              </span>
            </div>
          </div>

          <div className="bg-muted/40 p-3 rounded-xl space-y-1.5 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5 text-foreground font-semibold">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>30-Day Free Rework Guarantee</span>
            </div>
            <p>Standardized transparent pricing with zero hidden surcharges.</p>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={isPending}
            className="w-full gap-2 text-sm font-bold shadow-md min-h-[44px]"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Confirming Booking...</span>
              </>
            ) : (
              <>
                <span>Confirm & Book Now</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </Card>
      </div>
    </form>
  );
}
