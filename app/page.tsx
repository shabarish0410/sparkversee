import HomeClient from "@/components/HomeClient";
import { getSiteContent } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const content = getSiteContent();
  return <HomeClient initialContent={content} />;
}
