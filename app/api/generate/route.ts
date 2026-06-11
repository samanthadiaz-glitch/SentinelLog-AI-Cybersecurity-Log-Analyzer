import OpenAI from "openai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type ListingRequest = {
  marketplace: string;
  category: string;
  itemName: string;
  brand: string;
  condition: string;
  details: string;
  flaws: string;
  targetBuyer: string;
  zipCode: string;
  tone: string;
  images: string[];
};

const listingSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "title",
    "description",
    "priceRange",
    "shippingNotes",
    "tags",
    "itemSpecifics",
    "photoChecklist",
    "platformTips",
    "safetyNotes"
  ],
  properties: {
    title: { type: "string" },
    description: { type: "string" },
    priceRange: { type: "string" },
    shippingNotes: { type: "string" },
    tags: {
      type: "array",
      items: { type: "string" }
    },
    itemSpecifics: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "value"],
        properties: {
          label: { type: "string" },
          value: { type: "string" }
        }
      }
    },
    photoChecklist: {
      type: "array",
      items: { type: "string" }
    },
    platformTips: {
      type: "array",
      items: { type: "string" }
    },
    safetyNotes: {
      type: "array",
      items: { type: "string" }
    }
  }
} as const;

function cleanString(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 4000) : "";
}

function cleanImages(images: unknown) {
  if (!Array.isArray(images)) {
    return [];
  }

  return images
    .filter((image): image is string => typeof image === "string")
    .filter((image) => image.startsWith("data:image/"))
    .slice(0, 4);
}

function openAIErrorMessage(error: unknown) {
  if (!(error instanceof Error)) {
    return "OpenAI could not generate the listing. Try again in a moment.";
  }

  const maybeStatus = "status" in error ? Number(error.status) : undefined;
  const maybeCode = "code" in error && typeof error.code === "string" ? error.code : "";

  if (maybeCode === "insufficient_quota" || maybeStatus === 429) {
    return "OpenAI rejected the request because this API key has no remaining quota. Check billing or project limits, then try again.";
  }

  if (maybeStatus === 401) {
    return "OpenAI rejected the API key. Check OPENAI_API_KEY in .env.local and restart the dev server.";
  }

  if (maybeStatus === 400) {
    return "OpenAI could not process this listing request. Try fewer photos or shorter item notes.";
  }

  return "OpenAI could not generate the listing. Try again in a moment.";
}

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "Missing OPENAI_API_KEY. Add it to .env.local and restart the dev server." },
      { status: 500 }
    );
  }

  const body = (await request.json()) as Partial<ListingRequest>;
  const payload: ListingRequest = {
    marketplace: cleanString(body.marketplace) || "Facebook Marketplace",
    category: cleanString(body.category),
    itemName: cleanString(body.itemName),
    brand: cleanString(body.brand),
    condition: cleanString(body.condition) || "Good",
    details: cleanString(body.details),
    flaws: cleanString(body.flaws),
    targetBuyer: cleanString(body.targetBuyer),
    zipCode: cleanString(body.zipCode),
    tone: cleanString(body.tone) || "clear and trustworthy",
    images: cleanImages(body.images)
  };

  if (!payload.itemName && !payload.details && payload.images.length === 0) {
    return NextResponse.json(
      { error: "Add an item name, details, or at least one photo." },
      { status: 400 }
    );
  }

  const content: Array<
    | { type: "input_text"; text: string }
    | { type: "input_image"; image_url: string; detail: "auto" }
  > = [
    {
      type: "input_text",
      text: `Create a marketplace listing package from these seller notes:
Marketplace: ${payload.marketplace}
Category: ${payload.category || "unspecified"}
Item name: ${payload.itemName || "unspecified"}
Brand/model: ${payload.brand || "unspecified"}
Condition: ${payload.condition}
Known flaws: ${payload.flaws || "none provided"}
Target buyer: ${payload.targetBuyer || "local marketplace shoppers"}
Seller ZIP or region: ${payload.zipCode || "unspecified"}
Tone: ${payload.tone}
Details: ${payload.details || "none provided"}

Rules:
- Do not invent exact specs, dimensions, authenticity, warranties, or original prices unless clearly supplied or visible.
- Mention uncertainty plainly when useful.
- Make the title searchable and marketplace-appropriate.
- Keep the description honest, practical, and easy to skim.
- Include price guidance as a range with reasoning, not a guaranteed valuation.
- Tailor tips to the selected marketplace.`
    },
    ...payload.images.map((image) => ({
      type: "input_image" as const,
      image_url: image,
      detail: "auto" as const
    }))
  ];

  try {
    const client = new OpenAI();
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: [
        {
          role: "user",
          content
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "marketplace_listing",
          strict: true,
          schema: listingSchema
        }
      }
    });

    const outputText = response.output_text;
    if (!outputText) {
      return NextResponse.json({ error: "The model did not return a listing." }, { status: 502 });
    }

    return NextResponse.json(JSON.parse(outputText));
  } catch (error) {
    return NextResponse.json({ error: openAIErrorMessage(error) }, { status: 502 });
  }
}
