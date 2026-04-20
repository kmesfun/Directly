import { NextRequest, NextResponse } from "next/server";
import { groqChat } from "@/lib/groq";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const { resume, job, mode } = (await req.json()) as {
    resume: string;
    job: { title: string; company: string; description: string };
    mode: "resume" | "cover-letter";
  };

  if (!process.env.GROQ_API_KEY)
    return NextResponse.json({ error: "Missing GROQ_API_KEY" }, { status: 500 });

  const system =
    mode === "resume"
      ? "Rewrite the candidate's resume tailored to the job. Keep every fact truthful — do NOT invent experience. Reorder, reword, and emphasize matching skills/achievements. Mirror key phrases from the JD where truthful. Return clean plain text resume, ready to paste."
      : "Write a concise, compelling cover letter (300–400 words) for this specific job. Use the candidate's real background. Open with a hook tied to the company/role, 2 body paragraphs with concrete achievements mapped to JD requirements, and a confident close. No fluff, no clichés. Return plain text only.";

  try {
    const text = await groqChat(
      system,
      `JOB: ${job.title} @ ${job.company}\n\nJOB DESCRIPTION:\n${job.description.slice(0, 3000)}\n\nCANDIDATE RESUME:\n${resume.slice(0, 6000)}`
    );
    return NextResponse.json({ text });
  } catch (e: any) {
    console.error("tailor error:", e.message);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
