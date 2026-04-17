import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const { resume, jobs } = (await req.json()) as {
    resume: string;
    jobs: { id: string; title: string; company: string; description: string }[];
  };
  if (!process.env.ANTHROPIC_API_KEY)
    return NextResponse.json({ error: "Missing ANTHROPIC_API_KEY" }, { status: 500 });

  const client = new Anthropic();
  const compact = jobs.map((j) => ({
    id: j.id,
    title: j.title,
    company: j.company,
    description: j.description.slice(0, 1500),
  }));

  const msg = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4000,
    system:
      "You are an expert technical recruiter. Score how well each job matches the candidate's resume on a 0–100 scale. Return ONLY JSON: {scores:[{id, score, reasons:[string,string,string], gaps:[string]}]}",
    messages: [
      {
        role: "user",
        content: `RESUME:\n${resume.slice(0, 8000)}\n\nJOBS:\n${JSON.stringify(compact)}\n\nReturn only JSON.`,
      },
    ],
  });

  const text = msg.content.find((b) => b.type === "text")?.text || "{}";
  const json = text.match(/\{[\s\S]*\}/)?.[0] || "{}";
  try {
    return NextResponse.json(JSON.parse(json));
  } catch {
    return NextResponse.json({ scores: [] });
  }
}
