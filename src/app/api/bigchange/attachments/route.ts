import { NextResponse } from "next/server";
import { uploadBigChangeAttachment } from "@/lib/bigchangeClient";

export async function POST(request: Request) {
  const body = (await request.json()) as { savedName?: string };
  if (!body.savedName) return NextResponse.json({ message: "Saved attachment name is required." }, { status: 400 });
  try {
    return NextResponse.json({ result: await uploadBigChangeAttachment(body.savedName) });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "BigChange attachment upload failed." }, { status: 400 });
  }
}
