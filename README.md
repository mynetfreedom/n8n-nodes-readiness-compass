# n8n-nodes-readiness-compass

This is an n8n community node for **Readiness Compass** ([readinesscompass.com](https://readinesscompass.com)) — the change readiness intelligence platform for ERP, CRM, and enterprise transformations.

It lets you query suppression-safe three-wave **Readiness Compass Scores (RCS)**, read and update **Change Management Toolkit** registers (RAID, Change Impacts, Stakeholders, 5 Why, Complexity, Fishbone), run **AI Intelligence** briefings, and react in real time to signed Readiness Compass webhooks directly inside your n8n workflows.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

- [Installation](#installation)
- [Operations](#operations)
- [Credentials](#credentials)
- [Usage Examples](#usage-examples)
- [Compatibility](#compatibility)
- [Resources](#resources)

---

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation.

1. Open your n8n instance and go to **Settings → Community Nodes**.
2. Click **Install a community node**.
3. Enter `n8n-nodes-readiness-compass` and confirm the installation.

---

## Operations

This package provides two nodes: **Readiness Compass** (action node) and **Readiness Compass Trigger** (webhook trigger node).

### Readiness Compass (Action Node)

| Resource | Operation | Description | Required API Key Scope |
| --- | --- | --- | --- |
| **Project** | List Projects | List all transformation projects in the authorized workspace | `read:projects` |
| **Project** | Get Command Center Overview | Fetch project metadata, headline RCS scores, toolkit summaries, and latest AI report | `read:projects` |
| **Results** | Get Wave Results | Fetch suppression-safe (`n >= 5`) Wave 1–3 Core, Stage, and Overall RCS scores and Day-1 Preparedness | `read:results` |
| **Toolkit** | Get Toolkit Data | Read `complexity`, `impacts`, `stakeholders`, `raid`, `5why`, or `fishbone` records for a project | `read:toolkit` |
| **Toolkit** | Add RAID Item | Create a Risk, Assumption, Issue, or Dependency item | `write:toolkit` |
| **Toolkit** | Add Change Impact | Log a change impact with priority, red-flag status, and mitigation plan | `write:toolkit` |
| **Toolkit** | Upsert Stakeholder Group | Create or update a stakeholder group and engagement strategy | `write:toolkit` |
| **Toolkit** | Add 5 Why Analysis | Record a root-cause 5 Why analysis entry | `write:toolkit` |
| **AI Intelligence** | Ask RCS | Ask a grounded natural-language question about a project's readiness data | `run:ai` |
| **AI Intelligence** | Run Executive AI Insights | Generate an executive readiness analysis for a project | `run:ai` |

### Readiness Compass Trigger (Webhook Node)

Receives outbound `POST` webhooks from Readiness Compass and optionally filters by event type:

- **All Events** (`all`)
- **Red-Flagged Change Impact** (`impact.red_flagged`)
- **Critical RAID Created** (`raid.critical_created`)
- **AI Analysis Completed** (`ai.analysis_completed`)

Includes built-in **HMAC-SHA256 `X-RCS-Signature` verification** using your webhook signing secret.

---

## Credentials

To use the **Readiness Compass** action node, create a **Readiness Compass API** credential in n8n.

### Prerequisites

- A **Readiness Compass Business or Enterprise** workspace at [app.readinesscompass.com](https://app.readinesscompass.com).
- A scoped API key (`rcs_live_...`) generated in **Workspace → MCP and API → API Keys**.

### Credential Fields

| Field | Required | Default | Description |
| --- | --- | --- | --- |
| **Base URL** | Yes | `https://app.readinesscompass.com` | Origin URL of your Readiness Compass workspace. Leave the default unless you use a dedicated/custom deployment. |
| **API Key** | Yes | — | Scoped Bearer token (`rcs_live_...`) created in **Workspace → MCP and API**. Sent in the `Authorization: Bearer <apiKey>` header. |

When you click **Test** in n8n, the credential verifies access by calling `GET <Base URL>/api/v1/projects`.

### API Key Scopes

Follow least-privilege principles when generating your API key in Readiness Compass:

| Scope | Grants Access To |
| --- | --- |
| `read:projects` | List projects and fetch Command Center overviews (also required for the n8n credential test) |
| `read:results` | Fetch suppression-safe Wave 1–3 RCS results |
| `read:toolkit` | Read Complexity, Change Impacts, Stakeholders, RAID, 5 Why, and Fishbone records |
| `write:toolkit` | Create or update RAID items, Change Impacts, Stakeholder groups, and 5 Why analyses |
| `run:ai` | Run Ask RCS and Executive AI Insights |

### Webhook Signing Secret (Readiness Compass Trigger)

The **Readiness Compass Trigger** node does not require an API credential, but setting the **Webhook Signing Secret** is strongly recommended so n8n rejects forged requests:

1. Add a **Readiness Compass Trigger** node to your workflow and copy its **Production URL** (e.g. `https://<your-n8n-host>/webhook/readiness-compass`).
2. In Readiness Compass, open **Workspace → MCP and API → Webhooks** and click **Add Webhook**.
3. Paste the n8n Production URL, select the events you want to subscribe to (`impact.red_flagged`, `raid.critical_created`, `ai.analysis_completed`), and save.
4. Copy the generated signing secret (`whsec_...`) shown once on creation.
5. Back in the n8n **Readiness Compass Trigger** node, open **Additional Options → Add Option → Webhook Signing Secret (Recommended)** and paste `whsec_...`.

When configured, the trigger validates `X-RCS-Signature` (`sha256=<hex>`) against `HMAC-SHA256(secret, "<x-rcs-timestamp>.<rawBody>")` in constant time and returns HTTP `401` for invalid signatures.

---

## Usage Examples

### Example 1: List Projects and Fetch Latest Wave RCS Results

Use this pattern to build a scheduled weekly readiness summary (for example, sent to Slack or email every Monday morning):

1. **Schedule Trigger**: Set to run weekly (e.g. Mondays at 08:00).
2. **Readiness Compass** (`List Projects`):
   - **Credential**: Select your **Readiness Compass API** credential (requires `read:projects` and `read:results` scopes).
   - **Resource**: `Project`
   - **Operation**: `List Projects`
   - Outputs one item per active transformation project with `id`, `name`, `status`, and `goLiveDate`.
3. **Readiness Compass** (`Get Wave Results`):
   - **Resource**: `Results`
   - **Operation**: `Get Wave Results`
   - **Project ID**: `={{ $json.id }}`
   - **Wave**: `All Waves` (or choose `Wave 1`, `Wave 2`, or `Wave 3`)
4. **Slack / Email / Google Sheets**: Format the returned wave metrics, for example:
   ```text
   Project: {{ $('Readiness Compass').item.json.name }}
   Latest Overall RCS: {{ $json.waves?.[0]?.overallRcs ?? 'Pending (n < 5)' }}
   Core RCS: {{ $json.waves?.[0]?.coreRcs ?? '—' }} | Stage RCS: {{ $json.waves?.[0]?.stageRcs ?? '—' }}
   ```

### Example 2: Real-Time Slack Alerts on Critical RAID Items & Red-Flagged Impacts

Use the trigger node to alert your change management team the moment a high-severity risk is logged, enriched with live readiness scores:

1. **Readiness Compass Trigger**:
   - **Event Filter**: `Critical RAID Created (raid.critical_created)` (or `All Events`).
   - **Additional Options → Webhook Signing Secret**: Paste your `whsec_...` secret from Readiness Compass.
   - Register the node's **Production URL** in **Readiness Compass → Workspace → MCP and API → Webhooks**.
2. **Readiness Compass** (`Get Wave Results`):
   - **Resource**: `Results`
   - **Operation**: `Get Wave Results`
   - **Project ID**: `={{ $json.data.projectId }}`
3. **Slack** (`Send a Message`):
   - Select your `#change-management` channel.
   - Use expressions referencing both the trigger payload (`{{ $('Readiness Compass Trigger').item.json.data.title }}`) and the latest RCS results (`{{ $json.waves?.[0]?.overallRcs ?? 'Pending (n < 5)' }}`).
4. Activate the workflow. Whenever a critical RAID item is created in Readiness Compass, n8n verifies the `X-RCS-Signature` header, fetches the latest suppression-safe RCS score, and posts the alert to Slack.

---

## Compatibility

- Tested with **n8n v1.80.0+** (`n8nNodesApiVersion: 1`).
- Requires a **Readiness Compass Business or Enterprise** workspace for API keys and outbound webhooks.

---

## Resources

- [Readiness Compass Documentation & MCP/API Guide](https://readinesscompass.com/mcp-connector/)
- [Readiness Compass Help Center](https://readinesscompass.com/help/)
- [n8n Community Nodes Documentation](https://docs.n8n.io/integrations/community-nodes/)
- Support: [support@readinesscompass.com](mailto:support@readinesscompass.com)
