# n8n-nodes-readiness-compass

Official **n8n Community Node** for **Readiness Compass** (`https://readinesscompass.com`).

## Nodes Included

1. **Readiness Compass (Action Node):**
   - **Project:** List Projects, Get Command Center Overview
   - **Results:** Get Wave 1–3 RCS Results (suppression-safe `n >= 5`)
   - **Toolkit:** Get Toolkit Data (`complexity`, `impacts`, `stakeholders`, `raid`, `5why`, `fishbone`), Add RAID Item, Add Change Impact, Upsert Stakeholder Group, Add 5 Why Analysis
   - **AI Intelligence:** Ask RCS, Run Executive AI Insights
2. **Readiness Compass Trigger (Webhook Node):**
   - Receives signed outbound webhooks (`impact.red_flagged`, `raid.critical_created`, `ai.analysis_completed`) with built-in **HMAC-SHA256 `X-RCS-Signature` verification**.

## Setup

1. Requires a **Readiness Compass Business or Enterprise** workspace.
2. In **Workspace → MCP and API**, create a scoped API key (`rcs_live_...`).
3. In n8n, install `n8n-nodes-readiness-compass` under **Settings → Community Nodes**, add your **Readiness Compass API** credential, and start automating.

## Publish to npm

```bash
npm install
npm run build
npm publish --access public
```
