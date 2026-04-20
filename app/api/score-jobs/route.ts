import { NextRequest, NextResponse } from "next/server";
import { groqChat } from "@/lib/groq";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const { resume, jobs } = (await req.json()) as {
    resume: string;
    jobs: { id: string; title: string; company: string; description: string }[];
  };

  if (!process.env.GROQ_API_KEY)
    return NextResponse.json({ error: "Missing GROQ_API_KEY" }, { status: 500 });

  const compact = jobs.map((j) => ({
    id: j.id,
    title: j.title,
    company: j.company,
    description: j.description.slice(0, 1200),
  }));

  try {
    const text = await groqChat(
      "You are an expert technical recruiter. Score how well each job matches the candidate's resume on a 0–100 scale. Return ONLY valid JSON with no markdown, no code fences: {\"scores\":[{\"id\":\"...\",\"score\":85,\"reasons\":[\"reason1\",\"reason2\",\"reason3\"],\"gaps\":[\"gap1\"]}]}",
      `RESUME:\n${resume.slice(0, 6000)}\n\nJOBS:\n${JSON.stringify(compact)}\n\nReturn only JSON.`
    );

    const json = text.match(/\{[\s\S]*\}/)?.[0] || "{}";
    return NextResponse.json(JSON.parse(json));
  } catch (e: any) {
    console.error("score-jobs error:", e.message);
    return NextResponse.json({ scores: [] });
  }
}
