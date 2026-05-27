import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";

export async function POST(request) {
  try {
    const data = await request.formData();
    const file = data.get("file");

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 고유 파일명 생성
    const originalName = file.name || "upload.png";
    const extension = path.extname(originalName) || ".png";
    const uniqueFilename = `${uuidv4()}${extension}`;

    // public/uploads 폴더 경로 설정 및 생성 (없으면 생성)
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });

    // 파일 저장
    const filePath = path.join(uploadDir, uniqueFilename);
    await writeFile(filePath, buffer);

    // 클라이언트에서 접근 가능한 URL 반환
    const fileUrl = `/uploads/${uniqueFilename}`;

    return NextResponse.json({ url: fileUrl });
  } catch (error) {
    console.error("Upload Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
