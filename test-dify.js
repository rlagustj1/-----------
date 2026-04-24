import dotenv from "dotenv";
dotenv.config();

import DifyClient from "./src/lib/difyClient.js";

async function testDify() {
  const client = new DifyClient({
    apiKey: process.env.DIFY_API_KEY || process.env.OPENAI_API_KEY,
    baseURL: process.env.DIFY_BASE_URL || "http://dify.phyedu.net/v1",
  });
  
  const res = await client.chat.completions.create({
    messages: [
      { role: "system", content: "You are a helpful assistant." },
      { role: "user", content: "Give me a simple JSON object with a 'message' key." }
    ],
    response_format: { type: "json_object" }
  });
  
  console.log("RAW RESPONSE:");
  console.log("-------------------");
  console.log(res.choices[0].message.content);
  console.log("-------------------");
}

testDify().catch(console.error);
