import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import mammoth from "mammoth";
import ExcelJS from "exceljs";
import { PDFParse } from "pdf-parse";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

type ExtractedDoc = { title: string; content: string; metadata?: Record<string, unknown> };

function chatDocs(value: unknown): ExtractedDoc[] {
  const conversations = Array.isArray(value) ? value : (value && typeof value === "object" && Array.isArray((value as { conversations?: unknown[] }).conversations) ? (value as { conversations: unknown[] }).conversations : null);
  if (!conversations) return [];
  return conversations.flatMap((raw, index) => {
    if (!raw || typeof raw !== "object") return [];
    const conversation = raw as { title?: string; id?: string; mapping?: Record<string, { message?: { author?: { role?: string }; content?: { parts?: unknown[]; text?: string }; create_time?: number } | null }> };
    const messages = Object.values(conversation.mapping ?? {}).flatMap((node) => {
      const message = node?.message;
      if (!message) return [];
      const role = message.author?.role;
      if (role !== "user" && role !== "assistant") return [];
      const parts = message.content?.parts ?? [];
      const text = parts.filter((part): part is string => typeof part === "string").join("\n") || message.content?.text || "";
      if (!text.trim()) return [];
      return [{ role, text: text.trim(), time: message.create_time ?? 0 }];
    }).sort((a, b) => a.time - b.time);
    if (!messages.length) return [];
    return [{ title: (conversation.title || `محادثة ${index + 1}`).slice(0, 180), content: messages.map((m) => `${m.role === "user" ? "المستخدم" : "ChatGPT"}: ${m.text}`).join("\n\n"), metadata: { conversation_id: conversation.id ?? null, message_count: messages.length } }];
  });
}

function splitDocument(doc: ExtractedDoc, fileName: string, sourceType: string, projectId: string | null) {
  const max = 16000;
  const chunks: string[] = [];
  for (let i = 0; i < doc.content.length; i += max) chunks.push(doc.content.slice(i, i + max));
  return chunks.filter((chunk) => chunk.trim()).map((content, index) => ({
    title: chunks.length > 1 ? `${doc.title} — جزء ${index + 1}` : doc.title,
    content_text: content,
    source_type: sourceType,
    source_name: fileName,
    project_id: projectId,
    metadata: { ...(doc.metadata ?? {}), chunk_index: index + 1, chunk_count: chunks.length },
    content_hash: createHash("sha256").update(content).digest("hex"),
  }));
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "سجّل الدخول أولًا." }, { status: 401 });
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "اختار ملفًا صالحًا." }, { status: 400 });
    if (file.size > 4 * 1024 * 1024) return NextResponse.json({ error: "الحد الأقصى للملف 4 ميجابايت حاليًا." }, { status: 413 });
    const projectIdValue = form.get("project_id");
    const projectId = typeof projectIdValue === "string" && projectIdValue ? projectIdValue : null;
    if (projectId) {
      const { data: project } = await supabase.from("projects").select("id").eq("id", projectId).eq("owner_id", user.id).maybeSingle();
      if (!project) return NextResponse.json({ error: "المشروع المحدد غير موجود في حسابك." }, { status: 400 });
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = file.name || "uploaded-file";
    const ext = fileName.toLowerCase().split(".").pop() ?? "";
    let docs: ExtractedDoc[] = [];
    let sourceType = "document";

    if (ext === "zip") {
      const zip = await JSZip.loadAsync(buffer);
      const jsonEntry = Object.values(zip.files).find((entry) => !entry.dir && entry.name.toLowerCase().endsWith("conversations.json"));
      if (!jsonEntry) return NextResponse.json({ error: "ملف ZIP لا يحتوي على conversations.json من تصدير ChatGPT." }, { status: 400 });
      const parsed = JSON.parse(await jsonEntry.async("string"));
      docs = chatDocs(parsed);
      sourceType = "chatgpt_export";
    } else if (ext === "json") {
      const parsed = JSON.parse(buffer.toString("utf8"));
      docs = chatDocs(parsed);
      sourceType = docs.length ? "chatgpt_export" : "document";
      if (!docs.length) docs = [{ title: fileName, content: JSON.stringify(parsed, null, 2) }];
    } else if (ext === "pdf") {
      const parser = new PDFParse({ data: buffer });
      try {
        const parsed = await parser.getText();
        docs = [{ title: fileName, content: parsed.text }];
      } finally {
        await parser.destroy();
      }
    } else if (ext === "docx") {
      const parsed = await mammoth.extractRawText({ buffer });
      docs = [{ title: fileName, content: parsed.value }];
    } else if (ext === "xlsx") {
      const workbook = new ExcelJS.Workbook();
      const excelData = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
      await workbook.xlsx.load(excelData);
      docs = workbook.worksheets.map((sheet) => {
        const lines: string[] = [];
        sheet.eachRow({ includeEmpty: true }, (row) => {
          const values = (row.values as unknown as unknown[]).slice(1).map((value) => value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value));
          lines.push(values.join(" | "));
        });
        return { title: `${fileName} — ${sheet.name}`, content: lines.join("\n") };
      });
    } else {
      const text = buffer.toString("utf8");
      if (!["txt", "md", "csv"].includes(ext)) return NextResponse.json({ error: "الصيغ المدعومة: ZIP وJSON وPDF وDOCX وXLSX وTXT وMD وCSV." }, { status: 415 });
      docs = [{ title: fileName, content: text }];
      sourceType = "text_file";
    }

    const rows = docs.flatMap((doc) => splitDocument(doc, fileName, sourceType, projectId));
    if (!rows.length) return NextResponse.json({ error: "لم أجد نصًا قابلًا للاستيراد داخل الملف." }, { status: 422 });
    const hashes = rows.map((row) => row.content_hash);
    const existing = new Set<string>();
    for (let i = 0; i < hashes.length; i += 100) {
      const { data } = await supabase.from("knowledge_documents").select("content_hash").eq("owner_id", user.id).in("content_hash", hashes.slice(i, i + 100));
      (data ?? []).forEach((row) => { if (row.content_hash) existing.add(row.content_hash); });
    }
    const seen = new Set<string>();
    const fresh = rows.filter((row) => !existing.has(row.content_hash) && !seen.has(row.content_hash) && (seen.add(row.content_hash), true)).map((row) => ({ ...row, owner_id: user.id }));
    for (let i = 0; i < fresh.length; i += 50) {
      const { error } = await supabase.from("knowledge_documents").insert(fresh.slice(i, i + 50));
      if (error) throw error;
    }
    return NextResponse.json({ imported: fresh.length, skipped: rows.length - fresh.length, documents: docs.length });
  } catch (error) {
    console.error("knowledge import failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "فشل استيراد الملف." }, { status: 500 });
  }
}
