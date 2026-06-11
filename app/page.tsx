"use client";

import {
  AlertCircle,
  Clipboard,
  DollarSign,
  ImagePlus,
  Loader2,
  PackageCheck,
  Send,
  Sparkles,
  Tag,
  Trash2,
  Wand2
} from "lucide-react";
import { ChangeEvent, FormEvent, useMemo, useState } from "react";

type ListingResult = {
  title: string;
  description: string;
  priceRange: string;
  shippingNotes: string;
  tags: string[];
  itemSpecifics: Array<{ label: string; value: string }>;
  photoChecklist: string[];
  platformTips: string[];
  safetyNotes: string[];
};

type FormState = {
  marketplace: string;
  category: string;
  price: string;
  itemName: string;
  brand: string;
  condition: string;
  details: string;
  flaws: string;
  targetBuyer: string;
  zipCode: string;
  tone: string;
};

const marketplaces = [
  "Cut The Lock",
  "Facebook Marketplace",
  "eBay",
  "Etsy",
  "Poshmark",
  "Depop"
];
const conditions = ["New", "Like new", "Excellent", "Good", "Fair", "For parts"];
const tones = ["Clear and trustworthy", "Warm and casual", "Premium and polished", "Quick local sale"];

const initialForm: FormState = {
  marketplace: "Cut The Lock",
  category: "",
  price: "",
  itemName: "",
  brand: "",
  condition: "Good",
  details: "",
  flaws: "",
  targetBuyer: "",
  zipCode: "",
  tone: "Clear and trustworthy"
};

const sample = {
  itemName: "Walnut standing desk",
  brand: "FlexiSpot",
  category: "Furniture",
  price: "125",
  condition: "Good",
  details:
    "48 inch adjustable standing desk with walnut top and black legs. Motor works well. Used in a home office for two years.",
  flaws: "Small nick on back left corner, not noticeable against wall.",
  targetBuyer: "remote workers, students, apartment office setup"
};

function copyText(text: string) {
  navigator.clipboard?.writeText(text);
}

function dataUrlFromFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Home() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [images, setImages] = useState<string[]>([]);
  const [result, setResult] = useState<ListingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [publishError, setPublishError] = useState("");
  const [publishSuccess, setPublishSuccess] = useState("");

  const completionScore = useMemo(() => {
    const fields = [form.itemName, form.category, form.price, form.condition, form.details, form.flaws, form.brand];
    return Math.round((fields.filter(Boolean).length / fields.length) * 100);
  }, [form]);

  function updateField(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []).slice(0, 4 - images.length);
    const encoded = await Promise.all(files.map(dataUrlFromFile));
    setImages((current) => [...current, ...encoded].slice(0, 4));
    event.target.value = "";
  }

  async function generateListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setPublishError("");
    setPublishSuccess("");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, images })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to generate a listing.");
      }

      setResult(data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function fillSample() {
    setForm((current) => ({ ...current, ...sample }));
  }

  async function publishListing(status: "draft" | "active") {
    if (!result) {
      return;
    }

    setPublishing(true);
    setPublishError("");
    setPublishSuccess("");

    try {
      const response = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: result.title,
          description: result.description,
          price: form.price,
          category: form.category,
          condition: form.condition,
          photos: images,
          status
        })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to publish listing.");
      }

      const listingId = data.listing?.id ? ` #${data.listing.id}` : "";
      setPublishSuccess(`Published${listingId} as ${status}.`);
    } catch (caught) {
      setPublishError(caught instanceof Error ? caught.message : "Unable to publish listing.");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <main className="shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">AI marketplace lister</p>
          <h1>Listwise AI</h1>
        </div>
        <div className="status-pill">
          <Sparkles size={16} />
          <span>{completionScore}% ready</span>
        </div>
      </section>

      <section className="workspace">
        <form className="panel input-panel" onSubmit={generateListing}>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Input</p>
              <h2>Item details</h2>
            </div>
            <button className="ghost-button" type="button" onClick={fillSample}>
              <Wand2 size={16} />
              Sample
            </button>
          </div>

          <div className="segmented" role="tablist" aria-label="Marketplace">
            {marketplaces.map((marketplace) => (
              <button
                key={marketplace}
                className={form.marketplace === marketplace ? "active" : ""}
                type="button"
                onClick={() => updateField("marketplace", marketplace)}
              >
                {marketplace}
              </button>
            ))}
          </div>

          <div className="field-grid">
            <label>
              <span>Item</span>
              <input
                value={form.itemName}
                onChange={(event) => updateField("itemName", event.target.value)}
                placeholder="Vintage leather jacket"
              />
            </label>
            <label>
              <span>Brand or model</span>
              <input
                value={form.brand}
                onChange={(event) => updateField("brand", event.target.value)}
                placeholder="Sony WH-1000XM5"
              />
            </label>
            <label>
              <span>Category</span>
              <input
                value={form.category}
                onChange={(event) => updateField("category", event.target.value)}
                placeholder="Electronics, furniture, clothing"
              />
            </label>
            <label>
              <span>Asking price</span>
              <input
                inputMode="decimal"
                value={form.price}
                onChange={(event) => updateField("price", event.target.value)}
                placeholder="125"
              />
            </label>
            <label>
              <span>Condition</span>
              <select
                value={form.condition}
                onChange={(event) => updateField("condition", event.target.value)}
              >
                {conditions.map((condition) => (
                  <option key={condition}>{condition}</option>
                ))}
              </select>
            </label>
          </div>

          <label>
            <span>What should buyers know?</span>
            <textarea
              value={form.details}
              onChange={(event) => updateField("details", event.target.value)}
              placeholder="Size, age, measurements, included accessories, why you're selling, pickup details..."
              rows={6}
            />
          </label>

          <div className="field-grid">
            <label>
              <span>Flaws</span>
              <input
                value={form.flaws}
                onChange={(event) => updateField("flaws", event.target.value)}
                placeholder="Scratches, stains, missing parts"
              />
            </label>
            <label>
              <span>Buyer type</span>
              <input
                value={form.targetBuyer}
                onChange={(event) => updateField("targetBuyer", event.target.value)}
                placeholder="collectors, parents, students"
              />
            </label>
            <label>
              <span>ZIP or region</span>
              <input
                value={form.zipCode}
                onChange={(event) => updateField("zipCode", event.target.value)}
                placeholder="60601"
              />
            </label>
            <label>
              <span>Tone</span>
              <select value={form.tone} onChange={(event) => updateField("tone", event.target.value)}>
                {tones.map((tone) => (
                  <option key={tone}>{tone}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="photo-strip">
            <label className="photo-drop">
              <ImagePlus size={20} />
              <span>Add photos</span>
              <input accept="image/*" multiple type="file" onChange={handleImages} />
            </label>
            {images.map((image, index) => (
              <div className="preview" key={image}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt={`Uploaded item photo ${index + 1}`} src={image} />
                <button
                  aria-label="Remove photo"
                  type="button"
                  onClick={() => setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>

          {error ? (
            <div className="error-box">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          ) : null}

          <button className="primary-button" disabled={loading} type="submit">
            {loading ? <Loader2 className="spin" size={18} /> : <Sparkles size={18} />}
            Generate listing
          </button>
        </form>

        <section className="panel output-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Output</p>
              <h2>Listing package</h2>
            </div>
            {result ? (
              <button
                className="ghost-button"
                type="button"
                onClick={() => copyText(`${result.title}\n\n${result.description}`)}
              >
                <Clipboard size={16} />
                Copy
              </button>
            ) : null}
          </div>

          {result ? (
            <div className="result-stack">
              <article className="result-block publish-block">
                <div>
                  <div className="result-label">
                    <Send size={16} />
                    Cut The Lock
                  </div>
                  <p>Send this listing to your website as a draft, or publish it live when it is ready.</p>
                </div>
                <div className="publish-actions">
                  <button
                    className="ghost-button"
                    disabled={publishing}
                    type="button"
                    onClick={() => publishListing("draft")}
                  >
                    {publishing ? <Loader2 className="spin" size={16} /> : <Send size={16} />}
                    Publish draft
                  </button>
                  <button
                    className="primary-button compact"
                    disabled={publishing}
                    type="button"
                    onClick={() => publishListing("active")}
                  >
                    {publishing ? <Loader2 className="spin" size={16} /> : <Sparkles size={16} />}
                    Publish live
                  </button>
                </div>
                {publishError ? (
                  <div className="error-box">
                    <AlertCircle size={18} />
                    <span>{publishError}</span>
                  </div>
                ) : null}
                {publishSuccess ? <div className="success-box">{publishSuccess}</div> : null}
              </article>

              <article className="result-block hero-result">
                <div className="result-label">
                  <Tag size={16} />
                  Title
                </div>
                <h3>{result.title}</h3>
              </article>

              <article className="result-block">
                <div className="result-label">
                  <PackageCheck size={16} />
                  Description
                </div>
                <p>{result.description}</p>
              </article>

              <div className="two-column">
                <article className="result-block">
                  <div className="result-label">
                    <DollarSign size={16} />
                    Price
                  </div>
                  <p>{result.priceRange}</p>
                </article>
                <article className="result-block">
                  <div className="result-label">Shipping</div>
                  <p>{result.shippingNotes}</p>
                </article>
              </div>

              <article className="result-block">
                <div className="result-label">Item specifics</div>
                <dl className="specifics">
                  {result.itemSpecifics.map((specific) => (
                    <div key={`${specific.label}-${specific.value}`}>
                      <dt>{specific.label}</dt>
                      <dd>{specific.value}</dd>
                    </div>
                  ))}
                </dl>
              </article>

              <ListBlock title="Tags" items={result.tags} chip />
              <ListBlock title="Photo checklist" items={result.photoChecklist} />
              <ListBlock title="Platform tips" items={result.platformTips} />
              <ListBlock title="Safety notes" items={result.safetyNotes} />
            </div>
          ) : (
            <div className="empty-state">
              <Sparkles size={34} />
              <h3>Your listing will appear here</h3>
              <p>Add the details you know. Photos help the AI spot style, condition, materials, and missing angles.</p>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function ListBlock({ title, items, chip = false }: { title: string; items: string[]; chip?: boolean }) {
  return (
    <article className="result-block">
      <div className="result-label">{title}</div>
      {chip ? (
        <div className="chips">
          {items.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </article>
  );
}
