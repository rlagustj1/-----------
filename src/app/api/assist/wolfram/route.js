import { NextResponse } from "next/server";

export async function GET(req) {
    const { searchParams } = new URL(req.url);
    const input = searchParams.get("input");
    let appId = searchParams.get("bp"); // Expecting AppID from client

    // Server-side fallback to environment variable
    if (!appId) {
        appId = process.env.WOLFRAM_APP_ID;
    }

    if (!input) {
        return NextResponse.json({ error: "Input is required" }, { status: 400 });
    }

    if (!appId) {
        return NextResponse.json({
            error: "Wolfram AppID 설정을 찾을 수 없습니다. (AppID is missing)"
        }, { status: 400 });
    }

    try {
        const url = `http://api.wolframalpha.com/v2/query?appid=${appId}&input=${encodeURIComponent(input)}&output=JSON`;

        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Wolfram API Error: ${response.statusText}`);
        }

        const data = await response.json();
        return NextResponse.json(data);
    } catch (error) {
        console.error("Wolfram Proxy Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
