import { writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getUploadsDirectory } from "@/lib/serverStorage";

function cleanFilename(filename: string) {
  return filename.replace(/[^a-zA-Z0-9._ -]/g, "_");
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const files = formData.getAll("files").filter((file): file is File => file instanceof File);
  if (!files.length) return NextResponse.json({ message: "Choose at least one attachment." }, { status: 400 });

  const uploadsDirectory = await getUploadsDirectory();
  const savedFiles = [];
  for (const file of files) {
    const savedName = `${Date.now()}-${cleanFilename(file.name)}`;
    await writeFile(path.join(uploadsDirectory, savedName), Buffer.from(await file.arrayBuffer()));
    savedFiles.push({ originalName: file.name, savedName, size: file.size, type: file.type || "unknown" });
  }
  return NextResponse.json({ savedFiles });
}
