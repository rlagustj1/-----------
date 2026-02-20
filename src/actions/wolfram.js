"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

export async function solveMathAction(input, clientAppId) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      throw new Error("Unauthorized: 로그인이 필요합니다.");
    }

    const appId = clientAppId || process.env.WOLFRAM_APP_ID;

    if (!appId) {
      throw new Error("Wolfram AppID 설정을 찾을 수 없습니다.");
    }

    const url = `http://api.wolframalpha.com/v2/query?appid=${appId}&input=${encodeURIComponent(input)}&output=JSON`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Wolfram API Error: ${response.statusText}`);
    }

    const data = await response.json();
    return { data };
  } catch (error) {
    console.error("Wolfram Action Error:", error);
    return { error: error.message };
  }
}
