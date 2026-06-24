import OpenAI from "openai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type AnalyzeRequest = {
  logs?: string;
  fileName?: string;
  environment?: string;
};

const severityEnum = ["Critical", "High", "Medium", "Low", "Informational"] as const;

const analysisSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "executiveSummary",
    "riskLevel",
    "suspiciousActivity",
    "notablePatterns",
    "trafficStats",
    "timeline",
    "immediateActions",
    "followUpQuestions"
  ],
  properties: {
    executiveSummary: { type: "string" },
    riskLevel: { type: "string", enum: severityEnum },
    suspiciousActivity: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "type",
          "severity",
          "confidence",
          "plainEnglish",
          "evidence",
          "affectedAssets",
          "recommendedActions"
        ],
        properties: {
          type: {
            type: "string",
            enum: [
              "Brute force attempts",
              "Port scanning",
              "Failed logins",
              "Unusual traffic",
              "Other suspicious activity"
            ]
          },
          severity: { type: "string", enum: severityEnum },
          confidence: { type: "number", minimum: 0, maximum: 100 },
          plainEnglish: { type: "string" },
          evidence: { type: "array", items: { type: "string" } },
          affectedAssets: { type: "array", items: { type: "string" } },
          recommendedActions: { type: "array", items: { type: "string" } }
        }
      }
    },
    notablePatterns: { type: "array", items: { type: "string" } },
    trafficStats: {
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
    timeline: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["time", "event", "severity"],
        properties: {
          time: { type: "string" },
          event: { type: "string" },
          severity: { type: "string", enum: severityEnum }
        }
      }
    },
    immediateActions: { type: "array", items: { type: "string" } },
    followUpQuestions: { type: "array", items: { type: "string" } }
  }
} as const;

function cleanString(value: unknown, maxLength = 120000) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function openAIErrorMessage(error: unknown) {
  if (!(error instanceof Error)) {
    return "OpenAI could not analyze these logs. Try again in a moment.";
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
    return "OpenAI could not process this log sample. Try a smaller file or remove binary data.";
  }

  return "OpenAI could not analyze these logs. Try again in a moment.";
}

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "Missing OPENAI_API_KEY. Add it to .env.local and restart the dev server." },
      { status: 500 }
    );
  }

  const body = (await request.json()) as AnalyzeRequest;
  const logs = cleanString(body.logs);
  const fileName = cleanString(body.fileName, 255) || "pasted logs";
  const environment = cleanString(body.environment, 255) || "general firewall environment";

  if (!logs) {
    return NextResponse.json({ error: "Upload or paste firewall logs before analyzing." }, { status: 400 });
  }

  try {
    const client = new OpenAI();
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content:
            "You are a defensive cybersecurity analyst. Explain firewall and authentication logs in plain English for a non-expert admin. Identify suspicious activity, cite evidence from the logs, and recommend defensive actions. Do not provide offensive instructions, exploit steps, or malware guidance."
        },
        {
          role: "user",
          content: `Analyze these logs for brute force attempts, port scanning, failed logins, unusual traffic, and any other suspicious behavior.

Environment: ${environment}
File name: ${fileName}

Rules:
- Keep the executive summary understandable to a small business owner.
- Use only evidence present in the logs. Do not invent IP reputation, geolocation, usernames, ports, or intent.
- If evidence is weak, lower the confidence and say what additional logs would confirm it.
- Include concrete defensive recommendations such as blocking source IPs, enforcing MFA, rate limiting, reviewing exposed services, and preserving logs.
- Use short evidence strings copied or summarized from the log lines.

Logs:
${logs}`
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "cybersecurity_log_analysis",
          strict: true,
          schema: analysisSchema
        }
      }
    });

    const outputText = response.output_text;
    if (!outputText) {
      return NextResponse.json({ error: "The model did not return an analysis." }, { status: 502 });
    }

    return NextResponse.json(JSON.parse(outputText));
  } catch (error) {
    return NextResponse.json({ error: openAIErrorMessage(error) }, { status: 502 });
  }
}
