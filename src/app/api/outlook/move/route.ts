import { NextResponse } from "next/server";
import { getOutlookConnectionStatus, moveOutlookEmail } from "@/lib/outlookClient";

export async function POST(request: Request) {
  const body = (await request.json()) as { emailId?: string; destination?: "imported" | "review" };
  if (!body.emailId || !body.destination) return NextResponse.json({ message: "Email ID and destination are required." }, { status: 400 });
  const status = getOutlookConnectionStatus();
  const folder = body.destination === "imported" ? status.importedFolder : status.reviewFolder;
  try {
    await moveOutlookEmail(body.emailId, folder);
    return NextResponse.json({ message: "Outlook email moved." });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Could not move Outlook email." }, { status: 400 });
  }
}
