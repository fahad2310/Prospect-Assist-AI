import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getCustomer } from "@/lib/data";
import { PRODUCT_LABEL } from "@/components/ui";
import { inr } from "@/lib/utils";
import type { LoanProduct } from "@/lib/types";

export const runtime = "nodejs";

function templatedPitch(name: string, product: string, amount: number, intent: string | null): string {
  const opener = intent
    ? `Hi ${name.split(" ")[0]}, we noticed you may be planning something important.`
    : `Hi ${name.split(" ")[0]}, as a valued IDBI customer you've been pre-selected.`;
  return `${opener} Based on your relationship with us, you're pre-approved for a ${product} of up to ${inr(
    amount,
    { compact: true },
  )} at preferential rates — no fresh documentation needed.${
    intent ? ` We're here to make ${intent.toLowerCase()} simpler.` : ""
  } Shall I have your relationship manager walk you through it?`;
}

export async function POST(req: Request) {
  const { customerId, product } = (await req.json()) as { customerId: string; product: LoanProduct };
  const customer = getCustomer(customerId);
  if (!customer) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const s = customer.scores[product];
  const label = PRODUCT_LABEL[product];
  const intent = s.intentSignals[0]?.label ?? null;
  const fallback = templatedPitch(customer.name, label, s.preApprovedAmount, intent);

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ pitch: fallback, source: "fallback" });
  }

  try {
    const client = new Anthropic();
    const signals = s.intentSignals.map((x) => `- ${x.label}: ${x.evidence}`).join("\n") || "- No explicit intent signal; relationship-led offer.";
    const prompt = `You are an outreach copywriter for IDBI Bank's retail lending team. Write a warm, concise, personalized outreach message (max 3 sentences, ~60 words) a relationship manager can send to a pre-qualified customer. Be specific but never pushy, and never fabricate numbers beyond what's given. No emojis.

Customer: ${customer.name}, ${customer.segment}, ${customer.city}.
Recommended product: ${label}.
Pre-approved amount: ${inr(s.preApprovedAmount)} at ${s.recommendedRoi}% p.a.
Intent signals detected from transaction data:
${signals}

Write only the message text.`;

    const msg = await client.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 600,
      messages: [{ role: "user", content: prompt }],
    });
    const text = msg.content.find((b) => b.type === "text");
    const pitch = text && "text" in text ? text.text.trim() : fallback;
    return NextResponse.json({ pitch, source: "ai" });
  } catch {
    return NextResponse.json({ pitch: fallback, source: "fallback" });
  }
}
