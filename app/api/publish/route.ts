import { NextResponse } from "next/server";

export const runtime = "nodejs";

type PublishRequest = {
  title?: string;
  description?: string;
  price?: string;
  category?: string;
  condition?: string;
  photos?: string[];
  status?: string;
};

function cleanString(value: unknown, maxLength = 4000) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function cleanPhotos(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((photo): photo is string => typeof photo === "string")
    .filter((photo) => photo.startsWith("data:image/") || photo.startsWith("http://") || photo.startsWith("https://"))
    .slice(0, 8);
}

function normalizePrice(value: string) {
  const numeric = Number(value.replace(/[^0-9.]/g, ""));
  return Number.isFinite(numeric) && numeric > 0 ? numeric.toFixed(2) : "";
}

function marketplaceBaseUrl() {
  return (process.env.CUTTHELOCK_MARKETPLACE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export async function POST(request: Request) {
  const adminPassword = process.env.CUTTHELOCK_ADMIN_PASSWORD;

  if (!adminPassword) {
    return NextResponse.json(
      {
        error:
          "Missing CUTTHELOCK_ADMIN_PASSWORD. Add it to .env.local and restart this dev server before publishing."
      },
      { status: 500 }
    );
  }

  const body = (await request.json()) as PublishRequest;
  const price = normalizePrice(cleanString(body.price, 80));
  const payload = {
    title: cleanString(body.title, 255),
    description: cleanString(body.description),
    price,
    category: cleanString(body.category, 255),
    condition: cleanString(body.condition, 255) || "good",
    photos: cleanPhotos(body.photos),
    status: cleanString(body.status, 40) || "draft",
    featured: false
  };

  if (!payload.title || !payload.description || !payload.price || !payload.category) {
    return NextResponse.json(
      { error: "Title, description, price, and category are required before publishing." },
      { status: 400 }
    );
  }

  const response = await fetch(`${marketplaceBaseUrl()}/api/admin/listings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-admin-password": adminPassword
    },
    body: JSON.stringify(payload)
  });

  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const message =
      data && typeof data === "object" && "message" in data && typeof data.message === "string"
        ? data.message
        : "cutthelock marketplace rejected the listing.";
    return NextResponse.json({ error: message }, { status: response.status });
  }

  return NextResponse.json(data, { status: response.status });
}
