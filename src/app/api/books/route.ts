import type { NextRequest } from "next/server";
import {
  parseBookListSearchParams,
  queryBooks,
} from "@/features/catalog/server";

export function GET(request: NextRequest) {
  const parsed = parseBookListSearchParams(request.nextUrl.searchParams);

  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid query parameters",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  return Response.json(queryBooks(parsed.data));
}
