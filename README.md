# SentinelLog AI: Cybersecurity Log Analyzer

SentinelLog AI is a Next.js app that helps users understand firewall, SSH, VPN, IDS, and access logs in plain English. Users can upload or paste logs, then the app uses the OpenAI API to identify suspicious activity and recommend defensive next steps.

## Features

- Upload `.log`, `.txt`, or `.csv` log files
- Paste raw firewall or authentication logs
- Detect brute force attempts, port scanning, failed logins, unusual traffic, and other suspicious activity
- Generate a plain-English security summary for non-expert users
- Show severity, confidence, evidence, affected assets, timeline, and recommended actions

## Tech Stack

- Next.js
- React
- TypeScript
- OpenAI API
- Lucide React icons

## Run Locally

Install dependencies:

```bash
npm install
```

Create `.env.local`:

```bash
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4.1-mini
```

Start the app:

```bash
npm run dev
```

Open the local URL shown in the terminal, usually:

```text
http://localhost:3000
```

## Example Use Case

A user uploads firewall or SSH logs containing repeated failed login attempts from the same IP address. SentinelLog AI explains that the pattern may indicate a brute force attack, cites the relevant log lines, and recommends defensive actions such as blocking the source IP, enforcing multi-factor authentication, and preserving logs for investigation.
