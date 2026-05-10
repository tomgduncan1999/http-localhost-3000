import { NextResponse } from "next/server";
import { insertAuditLogEntry, listAuditLogEntries } from "@/lib/auditDatabase";
import type { ParsedJobEmail } from "@/lib/parseJobEmail";

export async function GET() {
  return NextResponse.json({ auditLog: await listAuditLogEntries() });
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    jobDetails: ParsedJobEmail;
    safeTestMode: boolean;
    reviewedBy: string;
  };
  if (!body.reviewedBy?.trim()) {
    return NextResponse.json({ message: "A signed-in staff name is required." }, { status: 400 });
  }
  await insertAuditLogEntry(body);
  return NextResponse.json({ auditLog: await listAuditLogEntries() });
}
