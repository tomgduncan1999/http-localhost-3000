import { NextResponse } from "next/server";
import { createUserAccount, listUsers } from "@/lib/userAccounts";

export async function GET() {
  return NextResponse.json({ users: await listUsers() });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { name?: string; email?: string; password?: string };
    const user = await createUserAccount({
      name: body.name || "",
      email: body.email || "",
      password: body.password || "",
    });
    return NextResponse.json({ user, message: "User account created." });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Could not create user account." }, { status: 400 });
  }
}
