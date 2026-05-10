import { readJsonFile, writeJsonFile } from "./serverStorage";
import { buildReferenceKey, createAuditLogEntry, type AuditLogEntry } from "./jobSafety";
import type { ParsedJobEmail } from "./parseJobEmail";

const auditFile = "audit-log.json";

export async function listAuditLogEntries() {
  return readJsonFile<AuditLogEntry[]>(auditFile, []);
}

export async function insertAuditLogEntry(input: {
  jobDetails: ParsedJobEmail;
  safeTestMode: boolean;
  reviewedBy: string;
}) {
  const entry = createAuditLogEntry(
    input.jobDetails,
    input.safeTestMode,
    input.reviewedBy,
    "server-file",
  );
  const entries = await listAuditLogEntries();
  await writeJsonFile(auditFile, [entry, ...entries].slice(0, 500));
  return entry;
}

export async function findAuditLogDuplicates(referenceKey: string) {
  if (!referenceKey) return [];
  const entries = await listAuditLogEntries();
  return entries.filter((entry) => entry.referenceKey === referenceKey);
}

export function getDuplicateKey(jobDetails: ParsedJobEmail) {
  return buildReferenceKey(jobDetails);
}
