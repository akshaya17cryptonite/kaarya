import { Skeleton } from "@/components/ui/skeleton";

export default function CategoryServicesLoading() {
  return (
    <div className="min-h-screen bg-muted/10 pb-16">
      <section className="border-b py-12 bg-background">
        <div className="container space-y-4">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-11 w-96 max-w-full" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
      </section>
      <div className="container py-8 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-16 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-52 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
