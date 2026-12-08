import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  FaqItem,
  deleteFaqItem,
  getAllFaqs,
  normalizeRoute,
  saveAllFaqs,
  upsertFaqItem,
} from "@/lib/cms";

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const routeParam = req.nextUrl.searchParams.get("pageRoute");
  const faqs = await getAllFaqs(false, routeParam || undefined);
  return NextResponse.json({ faqs });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<FaqItem> & { faqs?: FaqItem[] };
    if (Array.isArray(body.faqs)) {
      const saved = await saveAllFaqs(
        body.faqs.map((f) => ({
          ...f,
          pageRoute: normalizeRoute(f.pageRoute || "/faqs"),
          updatedAt: new Date().toISOString(),
        }))
      );
      return NextResponse.json({ faqs: saved });
    }

    if (!body.question?.trim() || !body.answer?.trim()) {
      return NextResponse.json({ error: "Question and answer are required" }, { status: 400 });
    }

    const pageRoute = normalizeRoute(body.pageRoute || "/faqs");
    const routeFaqs = await getAllFaqs(false, pageRoute);
    const id = body.id || `faq-${pageRoute.replace(/\//g, "-")}-${Date.now()}`;
    const existing = routeFaqs.find((f) => f.id === id);

    const item: Omit<FaqItem, "updatedAt"> = {
      id,
      pageRoute,
      question: body.question.trim(),
      answer: body.answer.trim(),
      category: body.category?.trim() || "General Moving",
      order: body.order ?? (existing ? existing.order : routeFaqs.length + 1),
      published: body.published ?? true,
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
