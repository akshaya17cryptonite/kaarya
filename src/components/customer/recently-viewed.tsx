"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  clearRecentlyViewed,
  getRecentlyViewedItems,
  RECENTLY_VIEWED_EVENT,
  recordRecentlyViewed,
  type RecentlyViewedItem,
} from "@/lib/recently-viewed";
import { formatCurrency } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  History,
  ArrowRight,
  Star,
  Wrench,
  Zap,
  Sparkles,
  UserCheck,
  Trash2,
} from "lucide-react";

interface RecentlyViewedTrackerProps {
  item: Omit<RecentlyViewedItem, "viewedAt">;
}

/**
 * Records visits to service checkout pages and provider profiles in local history.
 */
export function RecentlyViewedTracker({ item }: RecentlyViewedTrackerProps) {
  const { id, type, title, subtitle, href, categorySlug, price, rating } = item;

  useEffect(() => {
    recordRecentlyViewed({
      id,
      type,
      title,
      subtitle,
      href,
      categorySlug,
      price,
      rating,
    });
  }, [id, type, title, subtitle, href, categorySlug, price, rating]);

  return null;
}

interface RecentlyViewedSectionProps {
  variant?: "section" | "embedded";
  maxItems?: number;
  title?: string;
}

/**
 * Displays a "Continue Where You Left Off" strip from client-side recent history.
 * Renders nothing when no history exists to keep first-time visits uncluttered.
 */
export function RecentlyViewedSection({
  variant = "section",
  maxItems = 4,
  title = "Continue Where You Left Off",
}: RecentlyViewedSectionProps) {
  const [items, setItems] = useState<RecentlyViewedItem[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const sync = () => setItems(getRecentlyViewedItems().slice(0, maxItems));
    sync();

    window.addEventListener(RECENTLY_VIEWED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(RECENTLY_VIEWED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [maxItems]);

  if (!mounted || items.length === 0) {
    return null;
  }

  const getItemIcon = (item: RecentlyViewedItem) => {
    if (item.type === "provider") {
      return <UserCheck className="w-4 h-4 text-primary" />;
    }
    if (item.categorySlug === "electrician") {
      return <Zap className="w-4 h-4 text-amber-500" />;
    }
    if (item.categorySlug === "cleaner") {
      return <Sparkles className="w-4 h-4 text-blue-500" />;
    }
    return <Wrench className="w-4 h-4 text-emerald-600" />;
  };

  const content = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
              {title}
            </h2>
            <p className="text-xs text-muted-foreground">
              Recently viewed services and verified professionals
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => clearRecentlyViewed()}
          className="text-xs text-muted-foreground hover:text-foreground h-8 gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear History</span>
        </Button>
      </div>

      <div
        className={
          variant === "section"
            ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        }
      >
        {items.map((item) => (
          <Link
            key={`${item.type}:${item.id}`}
            href={item.href}
            className="group block"
          >
            <Card className="p-4 h-full flex flex-col justify-between gap-3 hover:shadow-md hover:border-primary/40 transition-all">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="p-1.5 rounded-lg bg-muted/60">
                    {getItemIcon(item)}
                  </div>
                  <Badge variant="secondary" className="text-[10px] font-medium">
                    {item.type === "provider" ? "Verified Pro" : "Service"}
                  </Badge>
                </div>

                <div>
                  <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">
                    {item.title}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t flex items-center justify-between text-xs">
                {typeof item.price === "number" ? (
                  <span className="font-bold text-primary">
                    {formatCurrency(item.price)}
                  </span>
                ) : typeof item.rating === "number" ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    {item.rating}
                  </span>
                ) : (
                  <span className="text-muted-foreground">View details</span>
                )}

                <span className="inline-flex items-center gap-1 font-medium text-primary group-hover:translate-x-0.5 transition-transform">
                  <span>{item.type === "provider" ? "View Profile" : "Book"}</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );

  if (variant === "embedded") {
    return content;
  }

  return (
    <section className="py-10 bg-muted/20 border-b">
      <div className="container">{content}</div>
    </section>
  );
}
