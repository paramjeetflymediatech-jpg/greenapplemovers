import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { LeadItem, deleteLead, getAllLeads, updateLeadStatus } from "@/lib/cms";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const leads = await getAllLeads();
  return NextResponse.json({ leads });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as { id?: string; status?: LeadItem["status"] };
    if (!body.id || !body.status) {
      return NextResponse.json({ error: "Lead id and status are required" }, { status: 400 });
    }
    const updated = await updateLeadStatus(body.id, body.status);
    if (!updated) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }
    const leads = await getAllLeads();
    return NextResponse.json({ lead: updated, leads });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Lead id is required" }, { status: 400 });
  }
  const deleted = await deleteLead(id);
  const leads = await getAllLeads();
  return NextResponse.json({ deleted, leads });
}
