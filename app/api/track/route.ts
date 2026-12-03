import { NextResponse } from "next/server";
import { TRACKED, track, type TrackedAction } from "@/lib/data";

// Records a view, download, copy or share. Anonymous: only the certificate and the action.
export async function POST(request: Request) {
  try {
    const { id, action } = (await request.json()) as { id?: string; action?: string };
    if (typeof id === "string" && (TRACKED as readonly string[]).includes(action ?? "")) {
      await track(id, action as TrackedAction);
    }
  } catch {}
  return new NextResponse(null, { status: 204 });
}
