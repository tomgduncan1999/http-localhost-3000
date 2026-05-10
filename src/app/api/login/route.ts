import { NextResponse } from "next/server";
import { verifyUserLogin } from "@/lib/userAccounts";

export async function POST(request: Request) {
  const body = (await request.json()) as { email?: string; password?: string };
  if (!body.email?.trim() || !body.password) {
    return NextResponse.json({ ok: false, message: "Enter your email and password." }, { status: 400 });
  }
  const user = await verifyUserLogin(body.email, body.password);
  if (!user) {
    return NextResponse.json({ ok: false, message: "The email or password is incorrect." }, { status: 401 });
  }
  return NextResponse.json({ ok: true, user, staffName: user.name, message: "Signed in." });
}
