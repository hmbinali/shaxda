import { json } from "@sveltejs/kit";
import { z } from "zod";

export const prerender = true;

const certificate = z.string().regex(/^(?:[\dA-F]{2}:){31}[\dA-F]{2}$/i);

export function GET() {
  // Use the Play app-signing certificate on the public host. A local test
  // host gets a separate build with its dev client's signing certificate.
  const configured = import.meta.env.PUBLIC_ANDROID_APP_LINKS_SHA256?.trim();
  if (!configured) return json([]);
  const fingerprints = certificate
    .array()
    .parse(
      configured.split(",").map((value: string) => value.trim().toUpperCase()),
    );
  return json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: "app.shaxda.play",
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ]);
}
