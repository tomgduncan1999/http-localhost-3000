import { NextResponse } from "next/server";
import { getOutlookConnectionStatus } from "@/lib/outlookClient";

export async function GET() {
  return NextResponse.json(getOutlookConnectionStatus());
}
