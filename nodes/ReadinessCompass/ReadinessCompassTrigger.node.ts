import {
  NodeConnectionTypes,
  type IDataObject,
  type IHookFunctions,
  type INodeType,
  type INodeTypeDescription,
  type IWebhookFunctions,
  type IWebhookResponseData,
} from "n8n-workflow";

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export class ReadinessCompassTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: "Readiness Compass Trigger",
    name: "readinessCompassTrigger",
    icon: {
      light: "file:readiness-compass.svg",
      dark: "file:readiness-compass.svg",
    },
    group: ["trigger"],
    version: 1,
    subtitle: '={{$parameter["eventFilter"]}}',
    description:
      "Trigger workflows when Readiness Compass fires signed events (impact.red_flagged, raid.critical_created, ai.analysis_completed).",
    defaults: { name: "Readiness Compass Trigger" },
    inputs: [],
    outputs: [NodeConnectionTypes.Main],
    webhooks: [
      {
        name: "default",
        httpMethod: "POST",
        responseMode: "onReceived",
        path: "readiness-compass",
      },
    ],
    properties: [
      {
        displayName: "Event Filter",
        name: "eventFilter",
        type: "options",
        required: true,
        default: "all",
        options: [
          { name: "All Events", value: "all" },
          { name: "Red-Flagged Change Impact (impact.red_flagged)", value: "impact.red_flagged" },
          { name: "Critical RAID Created (raid.critical_created)", value: "raid.critical_created" },
          { name: "AI Analysis Completed (ai.analysis_completed)", value: "ai.analysis_completed" },
        ],
      },
      {
        displayName: "Additional Options",
        name: "options",
        type: "collection",
        placeholder: "Add Option",
        default: {},
        options: [
          {
            displayName: "Webhook Signing Secret (Recommended)",
            name: "webhookSecret",
            type: "string",
            typeOptions: { password: true },
            default: "",
            placeholder: "whsec_...",
            description:
              "Copy the signing secret shown when creating the webhook in Readiness Compass → Workspace → MCP and API to verify X-RCS-Signature.",
          },
        ],
      },
    ],
  };

  webhookMethods = {
    default: {
      async checkExists(this: IHookFunctions): Promise<boolean> {
        const data = this.getWorkflowStaticData("node");
        return Boolean(data.webhookUrl);
      },
      async create(this: IHookFunctions): Promise<boolean> {
        const data = this.getWorkflowStaticData("node");
        data.webhookUrl = this.getNodeWebhookUrl("default");
        return true;
      },
      async delete(this: IHookFunctions): Promise<boolean> {
        const data = this.getWorkflowStaticData("node");
        delete data.webhookUrl;
        return true;
      },
    },
  };

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const req = this.getRequestObject();
    const body = this.getBodyData() as IDataObject;
    const eventFilter = this.getNodeParameter("eventFilter") as string;
    const options = this.getNodeParameter("options", {}) as IDataObject;
    const secret = String(options.webhookSecret ?? "").trim();

    if (secret) {
      const timestamp = String(req.headers["x-rcs-timestamp"] ?? "");
      const sigHeader = String(req.headers["x-rcs-signature"] ?? "");
      const providedHex = sigHeader.startsWith("sha256=") ? sigHeader.slice(7).trim().toLowerCase() : "";
      const rawBodyObj = (req as unknown as { rawBody?: Uint8Array | string }).rawBody;
      const rawBody =
        typeof rawBodyObj === "string"
          ? rawBodyObj
          : rawBodyObj instanceof Uint8Array
            ? new TextDecoder().decode(rawBodyObj)
            : JSON.stringify(body);
      const expectedHex = await hmacSha256Hex(secret, `${timestamp}.${rawBody}`);

      if (!/^[0-9a-f]{64}$/.test(providedHex) || !constantTimeEqualHex(providedHex, expectedHex)) {
        return {
          webhookResponse: { status: 401, body: { error: "Invalid X-RCS-Signature." } },
        };
      }
    }

    const incomingEvent = String(body.event ?? req.headers["x-rcs-event"] ?? "");
    if (eventFilter !== "all" && incomingEvent !== eventFilter) {
      return { webhookResponse: { status: 200, body: { ignored: true } } };
    }

    return {
      workflowData: [this.helpers.returnJsonArray(body)],
    };
  }
}
