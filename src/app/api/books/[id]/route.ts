import type { NextRequest } from "next/server";
import { getBookById } from "@/features/catalog/server";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/books/[id]">,
) {
  const { id } = await ctx.params;
  const book = getBookById(id);

  if (!book) {
    return Response.json({ error: "Book not found" }, { status: 404 });
  }

  return Response.json(book);
}
