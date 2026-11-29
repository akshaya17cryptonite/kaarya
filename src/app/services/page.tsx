import { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { getAllCategories } from "@/modules/catalog/service";
import { ServicesDirectory } from "@/components/customer/services-directory";
import { ShieldCheck, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All Home Services & Fixed Rate Card",
  description:
    "Browse all verified plumbing, electrical, and home cleaning services in Noida with transparent fixed pricing and 30-day rework warranty.",
};

export default async function AllServicesPage() {
  const categories = await getAllCategories();

  return (
    <div className="min-h-screen bg-muted/10 pb-16">
      <section className="bg-gradient-to-b from-primary/10 via-background to-background border-b py-10">
        <div className="container space-y-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <span>/</span>
            <span className="text-foreground font-semibold">Services</span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
                Explore All Home Services in {siteConfig.defaultCity.name}
              </h1>
              <p className="text-sm md:text-base text-muted-foreground">
                Transparent upfront pricing, background-checked professionals, and a 30-day service warranty on every booking.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 bg-card border px-3 py-1.5 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                Verified KYC Partners
              </span>
              <span className="inline-flex items-center gap-1.5 bg-card border px-3 py-1.5 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                No Hidden Charges
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="container py-8">
        <ServicesDirectory
          categories={categories}
          defaultCitySlug={siteConfig.defaultCity.slug}
          defaultCityName={siteConfig.defaultCity.name}
        />
      </div>
    </div>
  );
}
