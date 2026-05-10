import { NextResponse } from "next/server";
import { createOrUpdateBigChangeJob, getBigChangeConnectionStatus, type BigChangeImportPayload } from "@/lib/bigchangeClient";

export async function POST(request: Request) {
  const payload = (await request.json()) as BigChangeImportPayload;
  const status = getBigChangeConnectionStatus();
  if (!status.connected) {
    return NextResponse.json({ message: "BigChange integration not connected yet.", missingVariables: status.missingVariables }, { status: 400 });
  }
  try {
    return NextResponse.json({ result: await createOrUpdateBigChangeJob(payload) });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "BigChange import failed." }, { status: 400 });
  }
}
