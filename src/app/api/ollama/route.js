import { NextResponse } from "next/server";

export async function POST(req) {
    try {
        const { prompt, model } = await req.json();

        const response = await fetch("http://localhost:11434/api/generate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: model || "gemma2:latest",
                prompt: prompt,
                stream: false,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error("Ollama API Error:", errorText);
            return NextResponse.json(
                { error: `Ollama error: ${response.statusText}` },
                { status: response.status }
            );
        }

        const data = await response.json();
        return NextResponse.json(data);
    } catch (error) {
        console.error("API Route Error:", error);
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}
