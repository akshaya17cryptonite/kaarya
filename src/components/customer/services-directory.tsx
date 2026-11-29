"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { type CategoryDetail } from "@/modules/catalog/service";
import { formatCurrency } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  Clock,
  ArrowRight,
  Wrench,
  Zap,
  Sparkles,
  SlidersHorizontal,
  X,
} from "lucide-react";

interface ServicesDirectoryProps {
  categories: CategoryDetail[];
  defaultCitySlug: string;
  defaultCityName: string;
}

export function ServicesDirectory({
  categories,
  defaultCitySlug,
  defaultCityName,
}: ServicesDirectoryProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<"default" | "price_asc" | "price_desc" | "duration">("default");

  const allServices = useMemo(() => {
    return categories.flatMap((cat) =>
      cat.services.map((srv) => ({
        ...srv,
        categoryName: cat.name,
        categorySlug: cat.slug,
      }))
    );
  }, [categories]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allServices.filter((s) => {
      const matchesCat = selectedCategory === "all" || s.categorySlug === selectedCategory;
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.categoryName.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => a.basePrice - b.basePrice);
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => b.basePrice - a.basePrice);
    }
    if (sortBy === "duration") {
      return [...list].sort((a, b) => a.estimatedDurationMinutes - b.estimatedDurationMinutes);
    }
    return list;
  }, [allServices, selectedCategory, searchQuery, sortBy]);

  const getCategoryIcon = (slug: string) => {
    if (slug === "plumber") return <Wrench className="w-3.5 h-3.5 text-emerald-600" />;
    if (slug === "electrician") return <Zap className="w-3.5 h-3.5 text-amber-500" />;
    return <Sparkles className="w-3.5 h-3.5 text-blue-500" />;
  };

  return (
    <div className="space-y-8">
      {/* Search & Filter Controls */}
      <div className="bg-card border rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search services (e.g. tap repair, fan installation, deep cleaning)..."
              className="pl-10 pr-9 h-10"
              aria-label="Search services"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 bg-muted/50 border rounded-lg px-3 py-2 text-xs shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
            <span className="text-muted-foreground">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="bg-transparent font-medium text-foreground focus:outline-none cursor-pointer"
              aria-label="Sort services"
            >
              <option value="default">Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="duration">Quickest First</option>
            </select>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
              selectedCategory === "all"
                ? "bg-primary text-primary-foreground border-primary shadow-sm"
                : "bg-background text-muted-foreground hover:text-foreground hover:border-foreground/30"
            }`}
          >
            All Services ({allServices.length})
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                selectedCategory === cat.slug
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-background text-muted-foreground hover:text-foreground hover:border-foreground/30"
              }`}
            >
              {getCategoryIcon(cat.slug)}
              <span>{cat.name}</span>
              <span className="opacity-75">({cat.services.length})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Showing <strong className="text-foreground">{filteredServices.length}</strong> standardized{" "}
          {filteredServices.length === 1 ? "service" : "services"} in {defaultCityName}
        </p>

        {selectedCategory !== "all" && (
          <Link
            href={`/services/${selectedCategory}/${defaultCitySlug}`}
            className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
          >
            <span>View verified {selectedCategory} specialists in {defaultCityName}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Service Cards Grid */}
      {filteredServices.length === 0 ? (
        <Card className="p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
            <Search className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-lg">No matching services found</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Try clearing your search query or switching back to all service categories.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedCategory("all");
              setSearchQuery("");
              setSortBy("default");
            }}
          >
            Reset Filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredServices.map((service) => (
            <Card
              key={service.id}
              className="p-5 flex flex-col justify-between hover:shadow-md hover:border-primary/30 transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="text-[11px] font-medium gap-1">
                    {getCategoryIcon(service.categorySlug)}
                    <span>{service.categoryName}</span>
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    ~{service.estimatedDurationMinutes} mins
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-base text-foreground">{service.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                    {service.description}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] text-muted-foreground block">Fixed Rate</span>
                  <span className="font-bold text-lg text-primary">
                    {formatCurrency(service.basePrice)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Link href={`/services/${service.categorySlug}/${defaultCitySlug}`}>
                    <Button variant="outline" size="sm" className="h-9 text-xs">
                      Providers
                    </Button>
                  </Link>
                  <Link href={`/checkout/${service.id}`}>
                    <Button size="sm" className="h-9 text-xs gap-1">
                      <span>Book</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
