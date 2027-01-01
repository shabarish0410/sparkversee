import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import {
  createAdminAccount,
  deleteAdminAccount,
  listAdminAccounts,
  updateAdminAccount,
} from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;
  if (auth.admin.assignedTrackId !== "all") {
    return NextResponse.json({ error: "Chief Admin access required." }, { status: 403 });
  }
  return NextResponse.json(
    { accounts: listAdminAccounts() },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const auth = requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;
  if (auth.admin.assignedTrackId !== "all") {
    return NextResponse.json({ error: "Chief Admin access required." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      adminId?: string;
      name?: string;
      role?: string;
      email?: string;
      password?: string;
      assignedTrackId?: string;
    };

    const adminId = String(body.adminId ?? "").trim().toUpperCase();
    const name = String(body.name ?? "").trim();
    const role = String(body.role ?? "Track Coordinator").trim();
    const email = body.email ? String(body.email).trim() : undefined;
    const password = String(body.password ?? "");
    const assignedTrackId = String(body.assignedTrackId ?? "all").trim();

    if (name.length < 2) {
      return NextResponse.json({ error: "Coordinator name is required." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    const account = createAdminAccount({
      adminId: adminId || undefined,
      name,
      role,
      email,
      password,
      assignedTrackId,
    });

    return NextResponse.json(
      { account, accounts: listAdminAccounts() },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to create coordinator login.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  const auth = requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;
  if (auth.admin.assignedTrackId !== "all") {
    return NextResponse.json({ error: "Chief Admin access required." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      adminId?: string;
      name?: string;
      role?: string;
      email?: string;
      password?: string;
      assignedTrackId?: string;
    };

    const adminId = String(body.adminId ?? "").trim().toUpperCase();
    const name = String(body.name ?? "").trim();
    const role = String(body.role ?? "Track Coordinator").trim();
    const email = body.email ? String(body.email).trim() : undefined;
    const password = String(body.password ?? "");
    const assignedTrackId = String(body.assignedTrackId ?? "all").trim();

    if (!adminId) {
      return NextResponse.json({ error: "Coordinator ID is required." }, { status: 400 });
    }
    if (name.length < 2) {
      return NextResponse.json({ error: "Coordinator name is required." }, { status: 400 });
    }
    if (password && password.length < 6) {
      return NextResponse.json({ error: "New password must be at least 6 characters." }, { status: 400 });
    }

    const account = updateAdminAccount({
      adminId,
      name,
      role,
      email,
      assignedTrackId,
      password: password || undefined,
    });

    return NextResponse.json(
      { account, accounts: listAdminAccounts() },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to update coordinator login.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const auth = requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;
  if (auth.admin.assignedTrackId !== "all") {
    return NextResponse.json({ error: "Chief Admin access required." }, { status: 403 });
  }

  try {
    const url = new URL(request.url);
    const adminId = url.searchParams.get("adminId") || "";
    if (!adminId.trim()) {
      return NextResponse.json({ error: "adminId is required." }, { status: 400 });
    }
    deleteAdminAccount(adminId);
    return NextResponse.json(
      { ok: true, accounts: listAdminAccounts() },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to delete coordinator login.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
