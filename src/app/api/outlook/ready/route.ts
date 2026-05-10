import { NextResponse } from "next/server";
import { getReadyOutlookEmails } from "@/lib/outlookClient";

export async function GET() {
  try {
    return NextResponse.json({ emails: await getReadyOutlookEmails() });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Could not read Outlook emails." }, { status: 400 });
  }
}
