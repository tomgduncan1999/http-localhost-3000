import { NextResponse } from "next/server";
import { findAuditLogDuplicates } from "@/lib/auditDatabase";
import { buildReferenceKey } from "@/lib/jobSafety";
import type { ParsedJobEmail } from "@/lib/parseJobEmail";

export async function POST(request: Request) {
  const body = (await request.json()) as { jobDetails: ParsedJobEmail };
  const referenceKey = buildReferenceKey(body.jobDetails);
  const matches = await findAuditLogDuplicates(referenceKey);
  return NextResponse.json({ referenceKey, duplicateFound: matches.length > 0, matches });
}
