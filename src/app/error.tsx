"use client";

import { useEffect } from "react";
import { RouteError } from "@/components/common/route-error";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary caught:", error);
  }, [error]);

  return <RouteError error={error} reset={reset} />;
}
