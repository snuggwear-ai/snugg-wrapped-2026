const maxBodySize = 12000;

function json(result, status, extraHeaders = {}) {
  return Response.json(result, {
    status, headers: { "Cache-Control": "no-store", ...extraHeaders }
  });
}

async function readSubmission(request) {
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    size += value.byteLength;
    if (size > maxBodySize) {
      await reader.cancel();
      throw new Error("Payload too large");
    }
    text += decoder.decode(value, { stream: true });
  }
}

export async function serveRecapLead(request, env, fetchGoogle = fetch) {
  const endpoint = env.RECAP_SHEETS_URL ?? "";
  const secret = env.RECAP_SHEETS_SECRET ?? "";
  const configured = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint) &&
    /^[a-f0-9]{64}$/.test(secret);
  if (request.method === "GET") return json({ enabled: configured }, 200);
  if (request.method !== "POST") return json({ error: "method" }, 405, { Allow: "GET, POST" });
  if (request.headers.get("Origin") !== new URL(request.url).origin) return json({ error: "origin" }, 403);
  if (!configured) return json({ error: "not_configured" }, 503);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("Content-Type") ?? "")) {
    return json({ error: "content_type" }, 415);
  }

  let submission;
  try {
    submission = await readSubmission(request);
    if (!submission || typeof submission !== "object" || Array.isArray(submission)) {
      return json({ error: "invalid_submission" }, 400);
    }
  } catch {
    return json({ error: "invalid_submission" }, 400);
  }

  try {
    const upstream = await fetchGoogle(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, submission }),
      signal: AbortSignal.timeout(12000),
      redirect: "manual"
    });
    let confirmation = upstream;
    if (upstream.status === 302 || upstream.status === 303) {
      const redirect = new URL(upstream.headers.get("Location"));
      if (redirect.origin !== "https://script.googleusercontent.com" || redirect.username || redirect.password) {
        return json({ error: "storage_unavailable" }, 502);
      }
      confirmation = await fetchGoogle(redirect, {
        method: "GET", signal: AbortSignal.timeout(4500), redirect: "error"
      });
    }
    if (!confirmation.ok) return json({ error: "storage_unavailable" }, 502);

    const result = await confirmation.json();
    if (result.ok === true && result.submissionId === submission.submissionId) return json({ ok: true }, 200);
    if (result.code === "invalid_submission") return json({ error: "invalid_submission" }, 400);
    return json({ error: "storage_unavailable" }, 502);
  } catch {
    return json({ error: "storage_unavailable" }, 502);
  }
}
