import type { ParsedJobEmail } from "./parseJobEmail";

export type AuditLogEntry = {
  id: string;
  createdAt: string;
  action: string;
  referenceKey: string;
  reviewedBy: string;
  customerName: string;
  registration: string;
  claimNumber: string;
  jobReference: string;
  safeTestMode: boolean;
  source: "browser-local" | "server-file" | "server-database";
};

export function buildReferenceKey(jobDetails: ParsedJobEmail) {
  return [
    jobDetails.existingBigChangeReference,
    jobDetails.apiJobNumber,
    jobDetails.jobReference,
    jobDetails.claimNumber,
    jobDetails.registration,
  ]
    .map((value) => value.trim().toUpperCase())
    .filter(Boolean)
    .join(" | ");
}

export function createAuditLogEntry(
  jobDetails: ParsedJobEmail,
  safeTestMode: boolean,
  reviewedBy = "Unknown",
  source: AuditLogEntry["source"] = "server-database",
): AuditLogEntry {
  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    action: "Review saved",
    referenceKey: buildReferenceKey(jobDetails),
    reviewedBy,
    customerName: jobDetails.customerName,
    registration: jobDetails.registration,
    claimNumber: jobDetails.claimNumber,
    jobReference: jobDetails.jobReference,
    safeTestMode,
    source,
  };
}
