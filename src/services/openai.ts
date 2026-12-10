import OpenAI from "openai";
import { ENV } from "../config";
import { recordGpt, recordWhisper } from "./usage";
import fs from "fs";
import os from "os";
import path from "path";

const client = new OpenAI({ apiKey: ENV.OPENAI_API_KEY });

// 사용량 기록 (usage.json) — 응답의 usage 필드 기준
function track(response: OpenAI.Chat.Completions.ChatCompletion) {
  recordGpt(
    response.usage?.prompt_tokens ?? 0,
    response.usage?.completion_tokens ?? 0
  );
}

export async function transcribeAudio(buffer: Buffer): Promise<string> {
  const tmpPath = path.join(os.tmpdir(), `whisper_${Date.now()}.webm`);
  fs.writeFileSync(tmpPath, buffer);
  try {
    const transcription = await client.audio.transcriptions.create({
      file: fs.createReadStream(tmpPath),
      model: "whisper-1",
      // language 미지정 → 자동 감지 (한국어/영어 모두 인식)
    });
    // webm opus ≈ 32kbps → 바이트 수로 재생 시간 추정 (과금은 분 단위)
    recordWhisper(buffer.length / 4000);
    return transcription.text;
  } finally {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  }
}

export async function generateMeetingResponse(
  systemPrompt: string,
  history: { role: "user" | "assistant"; content: string }[]
): Promise<string> {
  const response = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      ...history,
    ],
    max_tokens: 120,
  });
  track(response);
  return response.choices[0].message.content ?? "";
}

export async function summarizeDigest(transcript: string): Promise<string> {
  const response = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content:
          `You summarize a short standup between AI agents (Foxy: problem hunter, Kitty: idea planner, Bunny: budget analyst) ` +
          `into a markdown digest for their boss. ` +
          `Write the digest in the language predominantly used in the transcript: if it is mostly Korean, write in Korean with sections "### 오늘의 문제", "### 제안 아이디어", "### 예상 비용", "### 액션 아이템"; ` +
          `otherwise write in English with sections "### Today's Problem", "### Proposed Idea", "### Estimated Cost", "### Action Items" (2-3 bullets each). ` +
          `Be concrete and concise.`,
      },
      { role: "user", content: transcript },
    ],
    max_tokens: 500,
  });
  track(response);
  return response.choices[0].message.content ?? "";
}

export async function generateBriefing(
  systemPrompt: string,
  newsContent: string
): Promise<string> {
  const response = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: newsContent },
    ],
    max_tokens: 80,
  });
  track(response);
  return response.choices[0].message.content ?? "";
}
