import { notFound } from "next/navigation";
import Link from "next/link";
import { getServiceById } from "@/modules/catalog/service";
import { getFilteredProviders } from "@/modules/providers/service";
import { getSession } from "@/modules/auth/service";
import { getUserAddresses } from "@/modules/users/service";
import { calculateMarketplaceSplit } from "@/modules/payments";
import { RecentlyViewedTracker } from "@/components/customer/recently-viewed";
import { CheckoutForm } from "@/components/customer/checkout-form";

export const dynamic = "force-dynamic";

interface CheckoutPageProps {
  params: {
    serviceId: string;
  };
  searchParams: {
    providerId?: string;
  };
}

export default async function CheckoutPage({
  params,
  searchParams,
}: CheckoutPageProps) {
  const service = await getServiceById(params.serviceId);
  if (!service) {
    notFound();
  }

  const session = await getSession();
  const [providers, savedAddresses] = await Promise.all([
    getFilteredProviders({
      categorySlug: service.category?.slug,
      radiusKm: 25,
    }),
    session ? getUserAddresses(session.id) : Promise.resolve([]),
  ]);

  const normalizedProviders =
    providers.length > 0
      ? providers.map((p) => ({
          id: p.id,
          name: p.name,
          averageRating: p.averageRating,
          totalReviews: p.totalReviews,
          experienceYears: p.experienceYears,
          distanceKm: p.distanceKm,
        }))
      : [
          {
            id: "p1",
            name: "Ramesh Verma",
            averageRating: 4.8,
            totalReviews: 42,
            experienceYears: 8,
            distanceKm: 3.2,
          },
        ];

  const initialProvider =
    normalizedProviders.find((p) => p.id === searchParams.providerId) ||
    normalizedProviders[0];

  const split = calculateMarketplaceSplit(service.basePrice);

  // Available dates (Next 5 days)
  const availableDates = Array.from({ length: 5 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return {
      iso: d.toISOString().split("T")[0],
      display: d.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
      isTomorrow: i === 0,
    };
  });

  const serializedAddresses = savedAddresses.map((a) => ({
    id: a.id,
    label: a.label,
    streetAddress: a.streetAddress,
    landmark: a.landmark,
    city: a.city,
    postalCode: a.postalCode,
    isDefault: a.isDefault,
  }));

  return (
    <div className="min-h-screen bg-muted/10 py-10">
      <RecentlyViewedTracker
        item={{
          id: service.id,
          type: "service",
          title: service.name,
          subtitle: service.category?.name || "Standardized Home Service",
          href: `/checkout/${service.id}`,
          categorySlug: service.category?.slug,
          price: service.basePrice,
        }}
      />
      <div className="container max-w-4xl space-y-8">
        {/* Navigation Breadcrumb */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <Link
            href={`/services/${service.category?.slug || "plumber"}/noida`}
            className="hover:text-foreground"
          >
            {service.category?.name || "Services"}
          </Link>
          <span>/</span>
          <span className="text-foreground font-semibold">
            Book {service.name}
          </span>
        </div>

        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Confirm & Book Service
          </h1>
          <p className="text-sm text-muted-foreground">
            Complete your booking in 60 seconds with verified local
            professionals in Noida.
          </p>
        </div>

        <CheckoutForm
          service={{
            id: service.id,
            name: service.name,
            categoryName: service.category?.name || "Home Service",
            estimatedDurationMinutes: service.estimatedDurationMinutes || 60,
          }}
          providers={normalizedProviders}
          initialProviderId={initialProvider.id}
          availableDates={availableDates}
          savedAddresses={serializedAddresses}
          defaultCustomerName={session?.name || ""}
          defaultCustomerPhone={session?.phone || ""}
          pricing={split}
        />
      </div>
    </div>
  );
}
