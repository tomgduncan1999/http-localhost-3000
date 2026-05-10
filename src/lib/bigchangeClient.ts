import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ParsedJobEmail } from "./parseJobEmail";
import { getUploadsDirectory } from "./serverStorage";

export type BigChangeImportPayload = {
  jobDetails: ParsedJobEmail;
  notes: string;
  attachmentNames: string[];
  attachmentFileIds?: string[];
  humanApproved: boolean;
  reviewedBy?: string;
  safeTestMode?: boolean;
};

export function getBigChangeConnectionStatus() {
  const requiredVariables = ["BIGCHANGE_API_KEY", "BIGCHANGE_BASE_URL", "BIGCHANGE_CREATE_JOB_PATH"];
  const missingVariables = requiredVariables.filter((name) => !process.env[name]);
  return { connected: missingVariables.length === 0, missingVariables, baseUrl: process.env.BIGCHANGE_BASE_URL || "" };
}

export function getBigChangeAttachmentStatus() {
  return { configured: Boolean(process.env.BIGCHANGE_ATTACHMENT_UPLOAD_PATH), uploadPath: process.env.BIGCHANGE_ATTACHMENT_UPLOAD_PATH || "" };
}

function assertCanSend(payload?: Pick<BigChangeImportPayload, "humanApproved" | "safeTestMode">) {
  const status = getBigChangeConnectionStatus();
  if (!status.connected) throw new Error(`BigChange is missing: ${status.missingVariables.join(", ")}`);
  if (payload && !payload.humanApproved) throw new Error("Human approval is required before sending to BigChange.");
  if (payload?.safeTestMode) throw new Error("Safe test mode is on. Live BigChange sending is blocked.");
}

export async function uploadBigChangeAttachment(savedName: string) {
  assertCanSend();
  if (!getBigChangeAttachmentStatus().configured) throw new Error("BigChange attachment upload path is not configured.");
  const uploadsDirectory = await getUploadsDirectory();
  const safeName = path.basename(savedName);
  const fileBuffer = await readFile(path.join(uploadsDirectory, safeName));
  const formData = new FormData();
  formData.append("file", new Blob([fileBuffer]), safeName);
  const baseUrl = (process.env.BIGCHANGE_BASE_URL || "").replace(/\/$/, "");
  const response = await fetch(`${baseUrl}${process.env.BIGCHANGE_ATTACHMENT_UPLOAD_PATH}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.BIGCHANGE_API_KEY}`,
      ...(process.env.BIGCHANGE_API_SECRET ? { "X-API-Secret": process.env.BIGCHANGE_API_SECRET } : {}),
    },
    body: formData,
  });
  if (!response.ok) throw new Error(`BigChange attachment upload failed: ${response.status}`);
  return response.json();
}

export async function createOrUpdateBigChangeJob(payload: BigChangeImportPayload) {
  assertCanSend(payload);
  const baseUrl = (process.env.BIGCHANGE_BASE_URL || "").replace(/\/$/, "");
  const response = await fetch(`${baseUrl}${process.env.BIGCHANGE_CREATE_JOB_PATH}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.BIGCHANGE_API_KEY}`,
      "Content-Type": "application/json",
      ...(process.env.BIGCHANGE_API_SECRET ? { "X-API-Secret": process.env.BIGCHANGE_API_SECRET } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`BigChange request failed: ${response.status}`);
  return response.json();
}
