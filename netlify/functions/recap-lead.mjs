import { serveRecapLead } from "../../integrations/google-sheets/recap-lead.mjs";

export const config = { path: "/api/recap-lead" };

export default function recapLead(request) {
  return serveRecapLead(request, process.env);
}
