import type { Metadata } from "next";
import { cookies } from "next/headers";
import AdminDashboard from "@/components/AdminDashboard";
import AdminGateLogin from "@/components/AdminGateLogin";
import { ADMIN_SESSION_COOKIE_NAME } from "@/lib/adminAuth";
import { getAdminBySessionToken, getSiteContent, listCoordinators } from "@/lib/db";
import "./admin.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Coordinator Studio — SPARKVERSE",
  description: "Protected Sparkverse coordinator & admin content management studio.",
};

export default async function AdminPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  const admin = getAdminBySessionToken(token);

  if (!admin) {
    return <AdminGateLogin />;
  }

  const content = getSiteContent();
  const coordinators = listCoordinators();

  return (
    <AdminDashboard
      admin={admin}
      initialContent={content}
      initialCoordinators={coordinators}
    />
  );
}
