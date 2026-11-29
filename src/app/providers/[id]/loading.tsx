import { Skeleton } from "@/components/ui/skeleton";

export default function ProviderProfileLoading() {
  return (
    <div className="min-h-screen bg-muted/10 pb-16">
      <section className="border-b py-10 bg-background">
        <div className="container max-w-5xl space-y-6">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-36 w-full rounded-2xl" />
        </div>
      </section>
      <div className="container max-w-5xl py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}
