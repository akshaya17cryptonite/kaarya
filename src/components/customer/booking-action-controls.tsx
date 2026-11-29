"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  cancelBookingWithFeedbackAction,
  confirmOnlinePaymentWithFeedbackAction,
} from "@/modules/bookings/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { CreditCard, Loader2 } from "lucide-react";

const CANCELLATION_PRESETS = [
  "Schedule conflict / Rescheduling",
  "Booked wrong service or time slot",
  "Issue resolved on my own",
  "Found another provider",
];

interface CancelBookingControlProps {
  bookingId: string;
  bookingNumber: string;
}

export function CancelBookingControl({
  bookingId,
  bookingNumber,
}: CancelBookingControlProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState(CANCELLATION_PRESETS[0]);
  const [isPending, startTransition] = useTransition();

  const handleConfirmCancel = () => {
    startTransition(async () => {
      const formData = new FormData();
      formData.set("bookingId", bookingId);
      formData.set("reason", reason.trim() || "Customer cancelled before slot");

      const res = await cancelBookingWithFeedbackAction(formData);
      if (!res.success) {
        setConfirmOpen(false);
        if (res.requiresAuth) {
          toast({
            title: "Sign in required",
            description: "Please sign in to manage or cancel this booking.",
            action: (
              <ToastAction
                altText="Sign In"
                onClick={() => router.push(`/login?redirectTo=/bookings/${bookingId}`)}
              >
                Sign In
              </ToastAction>
            ),
          });
        } else {
          toast({
            variant: "destructive",
            title: "Cancellation Failed",
            description: res.error || "Could not cancel this booking.",
          });
        }
        return;
      }

      setConfirmOpen(false);
      toast({
        variant: "success",
        title: "Booking Cancelled",
        description: `Booking #${bookingNumber} has been cancelled cleanly.`,
      });
      router.refresh();
    });
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setConfirmOpen(true)}
        className="text-xs text-destructive border-destructive/30 hover:bg-destructive/10 min-h-[36px]"
      >
        Cancel Booking
      </Button>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Cancel Booking #${bookingNumber}?`}
        description="This action cancels your scheduled service slot and notifies your assigned professional. Free cancellation applies up to 2 hours before arrival."
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
        variant="destructive"
        isPending={isPending}
        onConfirm={handleConfirmCancel}
      >
        <div className="space-y-2">
          <Label htmlFor="cancel-reason-input" className="text-xs font-semibold">
            Reason for cancellation
          </Label>
          <div className="flex flex-wrap gap-1.5">
            {CANCELLATION_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                  reason === preset
                    ? "bg-primary/10 border-primary text-primary font-medium"
                    : "bg-muted/30 border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <Input
            id="cancel-reason-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional details..."
            className="text-xs"
          />
        </div>
      </ConfirmDialog>
    </>
  );
}

interface PayOnlineEscrowButtonProps {
  bookingId: string;
  amountLabel: string;
}

export function PayOnlineEscrowButton({
  bookingId,
  amountLabel,
}: PayOnlineEscrowButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const handlePay = () => {
    startTransition(async () => {
      const res = await confirmOnlinePaymentWithFeedbackAction(bookingId);
      if (!res.success) {
        toast({
          variant: "destructive",
          title: "Payment Failed",
          description: res.error || "Unable to authorize escrow payment.",
        });
        return;
      }

      toast({
        variant: "success",
        title: "Payment Authorized in Escrow",
        description: `${amountLabel} is safely held in escrow until service completion.`,
      });
      router.refresh();
    });
  };

  return (
    <Button
      type="button"
      size="sm"
      disabled={isPending}
      onClick={handlePay}
      className="w-full text-xs font-bold gap-1.5 mt-1 min-h-[38px]"
    >
      {isPending ? (
        <>
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Processing Payment...</span>
        </>
      ) : (
        <>
          <CreditCard className="w-3.5 h-3.5" />
          <span>Pay {amountLabel} Now</span>
        </>
      )}
    </Button>
  );
}
