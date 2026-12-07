import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { FaqItem, deleteFaqItem, getAllFaqs, saveAllFaqs, upsertFaqItem } from "@/lib/cms";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const faqs = await getAllFaqs(false);
  return NextResponse.json({ faqs });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<FaqItem> & { faqs?: FaqItem[] };
    // Bulk reorder / replace
    if (Array.isArray(body.faqs)) {
      const saved = await saveAllFaqs(
        body.faqs.map((f, i) => ({
          ...f,
          order: i + 1,
          updatedAt: new Date().toISOString(),
        }))
      );
      return NextResponse.json({ faqs: saved });
    }

    if (!body.question?.trim() || !body.answer?.trim()) {
      return NextResponse.json({ error: "Question and answer are required" }, { status: 400 });
    }

    const current = await getAllFaqs(false);
    const id = body.id || `faq-${Date.now()}`;
    const idx = current.findIndex((f) => f.id === id);
    const item: FaqItem = {
      id,
      question: body.question.trim(),
      answer: body.answer.trim(),
      category: body.category?.trim() || "General Moving",
      order: body.order ?? (idx >= 0 ? current[idx].order : current.length + 1),
      published: body.published ?? true,
      updatedAt: new Date().toISOString(),
    };

    const saved = await upsertFaqItem(item);
    return NextResponse.json({ faq: item, faqs: saved });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}

export async function PUT(req: NextRequest) {
  return POST(req);
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "FAQ id is required" }, { status: 400 });
  }
  const result = await deleteFaqItem(id);
  return NextResponse.json(result);
}
