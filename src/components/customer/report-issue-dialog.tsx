"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { reportBookingIssueAction } from "@/modules/support/actions";
import {
  SUPPORT_ISSUE_CATEGORIES,
  getSupportCategoryLabel,
  type SupportIssueCategory,
} from "@/modules/support/constants";
import type { SupportTicketItem } from "@/modules/support/service";
import { formatDate } from "@/lib/utils";
import { LifeBuoy, Loader2, X, ShieldAlert, CheckCircle2 } from "lucide-react";

interface BookingSupportCardProps {
  bookingId: string;
  bookingNumber: string;
  initialTickets: SupportTicketItem[];
}

/**
 * Interactive support card and modal dialog on Booking Status page
 * allowing customers to raise rework claims or report service issues.
 */
export function BookingSupportCard({
  bookingId,
  bookingNumber,
  initialTickets,
}: BookingSupportCardProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [tickets, setTickets] = useState<SupportTicketItem[]>(initialTickets);
  const [isOpen, setIsOpen] = useState(false);
  const [category, setCategory] = useState<SupportIssueCategory>("SERVICE_QUALITY");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setTickets(initialTickets);
  }, [initialTickets]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isPending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (subject.trim().length < 4) {
      setError("Please enter a concise subject (minimum 4 characters).");
      return;
    }

    if (description.trim().length < 10) {
      setError("Please describe what went wrong in at least 10 characters.");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.set("bookingId", bookingId);
      formData.set("bookingNumber", bookingNumber);
      formData.set("category", category);
      formData.set("subject", subject.trim());
      formData.set("description", description.trim());

      const res = await reportBookingIssueAction(formData);
      if (!res.success) {
        if (res.requiresAuth) {
          setIsOpen(false);
          toast({
            title: "Sign in required",
            description: "Sign in to submit an issue report for this booking.",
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
          setError(res.error || "Unable to submit issue report.");
        }
        return;
      }

      if (res.ticket) {
        setTickets((prev) => [res.ticket!, ...prev]);
      }

      setSubject("");
      setDescription("");
      setIsOpen(false);

      toast({
        variant: "success",
        title: "Support Ticket Raised",
        description: `Reference ${res.ticket?.id || bookingNumber} created. Our team will contact you shortly.`,
      });
    });
  };

  return (
    <>
      <Card className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-2 border-b pb-3">
          <div>
            <span className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1.5">
              <LifeBuoy className="w-3.5 h-3.5 text-primary" />
              <span>Help & Rework Support</span>
            </span>
            <p className="text-[11px] text-muted-foreground mt-1">
              Covered by LocConnect 30-day free rework warranty and escrow protection.
            </p>
          </div>
        </div>

        {tickets.length > 0 && (
          <div className="space-y-2.5">
            <span className="text-[11px] font-semibold text-foreground block">
              Reported Issues ({tickets.length})
            </span>
            {tickets.map((t) => (
              <div
                key={t.id}
                className="p-3 rounded-xl border bg-muted/25 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold text-muted-foreground">
                    {t.id}
                  </span>
                  <Badge
                    variant={
                      t.status === "RESOLVED" || t.status === "CLOSED"
                        ? "success"
                        : t.status === "IN_REVIEW"
                        ? "info"
                        : "warning"
                    }
                    className="text-[10px] py-0 px-1.5"
                  >
                    {t.status}
                  </Badge>
                </div>
                <p className="font-semibold text-foreground">{t.subject}</p>
                <p className="text-[11px] text-muted-foreground line-clamp-2">
                  {t.description}
                </p>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1">
                  <span>{getSupportCategoryLabel(t.category)}</span>
                  <span>{formatDate(t.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsOpen(true)}
          className="w-full gap-2 text-xs h-9"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
          <span>Report an Issue / Request Rework</span>
        </Button>
      </Card>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-issue-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isPending) {
              setIsOpen(false);
            }
          }}
        >
          <div className="bg-card border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in-50 zoom-in-95">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <LifeBuoy className="w-5 h-5 text-primary" />
                <div>
                  <h3 id="report-issue-title" className="font-bold text-base text-foreground">
                    Report a Booking Issue
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Booking #{bookingNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isPending}
                aria-label="Close issue report modal"
                className="text-muted-foreground hover:text-foreground p-1 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive text-xs p-3 rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="issue-category" className="text-xs font-semibold">
                  Issue Category *
                </Label>
                <select
                  id="issue-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SupportIssueCategory)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {SUPPORT_ISSUE_CATEGORIES.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="issue-subject" className="text-xs font-semibold">
                  Issue Summary *
                </Label>
                <Input
                  id="issue-subject"
                  required
                  minLength={4}
                  maxLength={120}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Tap started leaking again after repair"
                  className="text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="issue-description" className="text-xs font-semibold">
                    Describe What Happened *
                  </Label>
                  <span className="text-[10px] text-muted-foreground">
                    {description.trim().length}/1000
                  </span>
                </div>
                <Textarea
                  id="issue-description"
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Include specific details so our Noida support team can schedule free rework or assist with refund..."
                  className="text-sm resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isPending} className="gap-2">
                  {isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>Submit Report</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
