import { redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

// Privacy and terms live on the one /legal page.
export const GET: RequestHandler = () => redirect(308, "/legal#shuruudaha");
