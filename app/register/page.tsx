import type { Metadata } from "next";
import TrackRegistrationClient from "@/components/TrackRegistrationClient";
import { getSiteContent } from "@/lib/db";
import "./register.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Track Registration — SPARKVERSE",
  description: "Register for your selected SPARKVERSE track by Spark Innovation Centre.",
};

export default function RegisterPage() {
  const content = getSiteContent();
  return (
    <TrackRegistrationClient
      registrationContent={content.registration}
      tracksContent={content.tracks}
    />
  );
}
