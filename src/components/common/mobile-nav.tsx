"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type SessionUser } from "@/modules/auth/constants";
import { signOutAction } from "@/modules/auth/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Menu,
  X,
  Wrench,
  Zap,
  Sparkles,
  LayoutGrid,
  MapPin,
  User,
  Briefcase,
  SlidersHorizontal,
  LogOut,
  ShieldCheck,
} from "lucide-react";

interface MobileNavProps {
  session: SessionUser | null;
  cityName: string;
}

export function MobileNav({ session, cityName }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const close = () => setOpen(false);

  const navLinkClass = (href: string) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      pathname === href
        ? "bg-primary/10 text-primary"
        : "text-foreground/80 hover:bg-muted hover:text-foreground"
    }`;

  return (
    <div className="md:hidden">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={open}
        className="h-10 w-10"
      >
        <Menu className="w-5 h-5" />
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={close}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            className="relative ml-auto w-full max-w-xs bg-background h-full shadow-2xl border-l flex flex-col justify-between p-5 overflow-y-auto animate-in slide-in-from-right duration-200"
          >
            <div className="space-y-6">
              {/* Top Row */}
              <div className="flex items-center justify-between border-b pb-4">
                <Link
                  href="/"
                  onClick={close}
                  className="flex items-center gap-2 font-bold text-lg text-primary"
                >
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span>LocConnect</span>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={close}
                  aria-label="Close navigation menu"
                  className="h-9 w-9"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              {/* City Indicator */}
              <div className="flex items-center justify-between bg-muted/60 border px-3 py-2 rounded-lg text-xs">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <MapPin className="w-3.5 h-3.5 text-primary" />
                  Serving {cityName}
                </span>
                <Badge variant="secondary" className="text-[10px]">
                  NCR Live
                </Badge>
              </div>

              {/* Browse Services */}
              <div className="space-y-1">
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Browse Services
                </p>
                <Link href="/services" onClick={close} className={navLinkClass("/services")}>
                  <LayoutGrid className="w-4 h-4 text-primary" />
                  <span>All Services</span>
                </Link>
                <Link
                  href="/services/plumber/noida"
                  onClick={close}
                  className={navLinkClass("/services/plumber/noida")}
                >
                  <Wrench className="w-4 h-4 text-emerald-600" />
                  <span>Plumbing</span>
                </Link>
                <Link
                  href="/services/electrician/noida"
                  onClick={close}
                  className={navLinkClass("/services/electrician/noida")}
                >
                  <Zap className="w-4 h-4 text-amber-500" />
                  <span>Electrical</span>
                </Link>
                <Link
                  href="/services/cleaner/noida"
                  onClick={close}
                  className={navLinkClass("/services/cleaner/noida")}
                >
                  <Sparkles className="w-4 h-4 text-blue-500" />
                  <span>Home Cleaning</span>
                </Link>
              </div>

              {/* Account / Role Links */}
              {session && (
                <div className="space-y-1 border-t pt-4">
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                    Your Account
                  </p>
                  {session.role === "ADMIN" && (
                    <Link href="/admin" onClick={close} className={navLinkClass("/admin")}>
                      <SlidersHorizontal className="w-4 h-4 text-primary" />
                      <span>Admin Panel</span>
                    </Link>
                  )}
                  {session.role === "PROVIDER" && (
                    <Link href="/provider" onClick={close} className={navLinkClass("/provider")}>
                      <Briefcase className="w-4 h-4 text-emerald-600" />
                      <span>Jobs Dashboard</span>
                    </Link>
                  )}
                  <Link href="/account" onClick={close} className={navLinkClass("/account")}>
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span>My Bookings & Profile</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Bottom Auth Footer */}
            <div className="border-t pt-4 mt-6 space-y-3">
              {session ? (
                <>
                  <div className="flex items-center justify-between px-1">
                    <div>
                      <p className="text-sm font-semibold">{session.name}</p>
                      <p className="text-xs text-muted-foreground">{session.phone}</p>
                    </div>
                    <Badge variant="secondary">{session.role}</Badge>
                  </div>
                  <form action={signOutAction} onSubmit={close}>
                    <Button
                      type="submit"
                      variant="outline"
                      className="w-full gap-2 text-destructive border-destructive/30 hover:bg-destructive/10"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </Button>
                  </form>
                </>
              ) : (
                <div className="space-y-2">
                  <Link href="/login" onClick={close} className="block">
                    <Button className="w-full">Sign In / Register</Button>
                  </Link>
                  <Link href="/login?role=PROVIDER" onClick={close} className="block">
                    <Button variant="outline" className="w-full text-xs">
                      Register as Service Partner
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
