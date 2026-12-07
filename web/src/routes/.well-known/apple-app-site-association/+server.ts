import { json } from "@sveltejs/kit";

// Serve JSON directly. Static asset servers infer a binary MIME type for
// this extensionless filename. The application prefix is in sign-in-setup.md.
export function GET() {
  return json({
    applinks: {
      details: [
        {
          appIDs: ["42SV97WV96.app.shaxda.play"],
          components: [
            { "/": "/online" },
            { "/": "/match/*/*", exclude: true },
            { "/": "/match/?*" },
            { "/": "/u/*/*", exclude: true },
            { "/": "/u/?*" },
          ],
        },
      ],
    },
  });
}
