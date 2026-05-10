import type { ParsedJobEmail } from "./parseJobEmail";

export type ImportQueueStatus = "Ready for review" | "Imported to BigChange" | "Needs Manual Review";

export type ImportQueueItem = {
  id: string;
  outlookEmailId: string;
  subject: string;
  status: ImportQueueStatus;
  extractedJob: ParsedJobEmail;
  attachmentNames: string[];
  createdAt: string;
};

export function createLocalQueueItem(subject: string, extractedJob: ParsedJobEmail): ImportQueueItem {
  return {
    id: crypto.randomUUID(),
    outlookEmailId: "local-test-only",
    subject: subject || "Local pasted email",
    status: "Ready for review",
    extractedJob,
    attachmentNames: extractedJob.attachmentFilenames.split(",").map((name) => name.trim()).filter(Boolean),
    createdAt: new Date().toISOString(),
  };
}

export function moveQueueItem(item: ImportQueueItem, status: ImportQueueStatus): ImportQueueItem {
  return { ...item, status };
}
