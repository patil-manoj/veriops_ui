interface ContactEnvironment {
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
}

interface ContactMessage {
  name: string;
  company: string;
  email: string;
  message: string;
  website: string;
}

const jsonResponse = (message: string, status: number): Response =>
  Response.json({ message }, { status, headers: { "Cache-Control": "no-store" } });

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });

const readField = (form: FormData, key: keyof ContactMessage): string => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
};

const parseContact = async (request: Request): Promise<ContactMessage | null> => {
  const contentType = request.headers.get("content-type") ?? "";
  let values: ContactMessage;

  if (contentType.includes("multipart/form-data") || contentType.includes("application/x-www-form-urlencoded")) {
    const form = await request.formData();
    values = {
      name: readField(form, "name"),
      company: readField(form, "company"),
      email: readField(form, "email"),
      message: readField(form, "message"),
      website: readField(form, "website"),
    };
  } else if (contentType.includes("application/json")) {
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null) return null;
    const record = body as Record<string, unknown>;
    if (Object.values(record).some((value) => typeof value !== "string")) return null;
    values = {
      name: String(record.name ?? "").trim(),
      company: String(record.company ?? "").trim(),
      email: String(record.email ?? "").trim(),
      message: String(record.message ?? "").trim(),
      website: String(record.website ?? "").trim(),
    };
  } else {
    return null;
  }

  return values;
};

export const onRequestPost = async ({
  request,
  env,
}: {
  request: Request;
  env: ContactEnvironment;
}): Promise<Response> => {
  const accept = request.headers.get("accept") ?? "";
  const wantsJson = accept.includes("application/json");
  const reply = (message: string, status: number): Response => {
    if (wantsJson) return jsonResponse(message, status);
    const state = status < 400 ? "sent" : "error";
    const destination = new URL(request.url);
    destination.pathname = "/";
    destination.searchParams.set("contact", state);
    destination.hash = "contact";
    return Response.redirect(destination, 303);
  };

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > 12_000) return reply("The message is too large. Please shorten it and try again.", 413);

  let contact: ContactMessage | null;
  try {
    contact = await parseContact(request);
  } catch {
    return reply("We couldn't read your message. Please check the form and try again.", 400);
  }

  if (!contact) return reply("Please submit the contact form with valid details.", 400);
  if (contact.website) return reply("Please leave the anti-spam field blank and try again.", 400);

  const { name, company, email, message } = contact;
  if (
    !name ||
    name.length > 100 ||
    company.length > 120 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    message.length < 1 ||
    message.length > 3000
  ) {
    return reply("Please check the required fields and try again.", 400);
  }

  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) {
    return reply("The contact service is not configured yet. Please email rakesh@veriops.in.", 503);
  }

  let providerResponse: Response;
  try {
    providerResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.RESEND_FROM_EMAIL,
        to: ["rakesh@veriops.in"],
        reply_to: email,
        subject: "New website enquiry for VeriOps",
        html: [
          `<p><strong>Name:</strong> ${escapeHtml(name)}</p>`,
          `<p><strong>Company:</strong> ${escapeHtml(company || "Not provided")}</p>`,
          `<p><strong>Email:</strong> ${escapeHtml(email)}</p>`,
          `<p><strong>Message:</strong></p><p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>`,
        ].join(""),
      }),
    });
  } catch {
    console.error("Contact email provider request failed.");
    return reply("We couldn't send your message right now. Please email rakesh@veriops.in.", 502);
  }

  if (!providerResponse.ok) {
    console.error(`Contact email provider returned HTTP ${providerResponse.status}.`);
    return reply("We couldn't send your message right now. Please email rakesh@veriops.in.", 502);
  }

  return reply("Thank you. Your message has been sent.", 200);
};
