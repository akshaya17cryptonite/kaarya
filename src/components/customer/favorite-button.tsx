"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { toggleFavoriteAction } from "@/modules/favorites/actions";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  providerId: string;
  providerName?: string;
  initialFavorite?: boolean;
  variant?: "icon" | "pill";
  className?: string;
}

/**
 * Interactive save/favorite toggle button for verified service providers.
 */
export function FavoriteButton({
  providerId,
  providerName,
  initialFavorite = false,
  variant = "icon",
  className,
}: FavoriteButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isFavorite, setIsFavorite] = useState(initialFavorite);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setIsFavorite(initialFavorite);
  }, [initialFavorite]);

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const nextState = !isFavorite;
    setIsFavorite(nextState);

    startTransition(async () => {
      const res = await toggleFavoriteAction(providerId);

      if (!res.success) {
        setIsFavorite(!nextState);
        if (res.requiresAuth) {
          toast({
            title: "Sign in to save professionals",
            description: "Keep track of your trusted local experts in one place.",
            action: (
              <ToastAction
                altText="Sign In"
                onClick={() => router.push("/login")}
              >
                Sign In
              </ToastAction>
            ),
          });
        } else {
          toast({
            variant: "destructive",
            title: "Could not update favorites",
            description: res.error || "Please try again in a moment.",
          });
        }
        return;
      }

      setIsFavorite(res.isFavorite);
      toast({
        variant: "success",
        title: res.isFavorite ? "Saved to Favorites" : "Removed from Favorites",
        description: res.isFavorite
          ? `${providerName || "Professional"} added to your saved list in Account.`
          : `${providerName || "Professional"} removed from your saved list.`,
      });
    });
  };

  const label = isFavorite
    ? `Remove ${providerName || "professional"} from saved favorites`
    : `Save ${providerName || "professional"} to favorites`;

  if (variant === "pill") {
    return (
      <Button
        type="button"
        variant={isFavorite ? "secondary" : "outline"}
        onClick={handleToggle}
        disabled={isPending}
        aria-label={label}
        aria-pressed={isFavorite}
        className={cn(
          "gap-2 transition-colors",
          isFavorite &&
            "border-rose-500/40 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-300",
          className
        )}
      >
        {isPending ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Heart
            className={cn(
              "w-4 h-4 transition-transform",
              isFavorite ? "fill-rose-500 text-rose-500 scale-110" : "text-muted-foreground"
            )}
          />
        )}
        <span>{isFavorite ? "Saved" : "Save"}</span>
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      aria-label={label}
      aria-pressed={isFavorite}
      title={label}
      className={cn(
        "inline-flex items-center justify-center w-9 h-9 rounded-full border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isFavorite
          ? "border-rose-500/40 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400"
          : "border-border bg-background text-muted-foreground hover:text-rose-600 hover:border-rose-500/30 hover:bg-rose-50/50",
        className
      )}
    >
      {isPending ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Heart
          className={cn(
            "w-4 h-4 transition-transform",
            isFavorite ? "fill-rose-500 text-rose-500 scale-110" : ""
          )}
        />
      )}
    </button>
  );
}
