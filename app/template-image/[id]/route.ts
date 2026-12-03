import { getTemplateImage } from "@/lib/data";

// Serves an uploaded template image. URLs carry ?v=<updated time>, so they can be cached for good.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const image = await getTemplateImage(Number((await params).id)).catch(() => null);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
