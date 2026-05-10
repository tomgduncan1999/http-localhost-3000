import { NextResponse } from "next/server";
import { getBigChangeAttachmentStatus, getBigChangeConnectionStatus } from "@/lib/bigchangeClient";

export async function GET() {
  return NextResponse.json({ ...getBigChangeConnectionStatus(), attachmentUpload: getBigChangeAttachmentStatus() });
}
