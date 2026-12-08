import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  IDataObject,
  INodeType,
  INodeTypeDescription,
  IWebhookFunctions,
  IWebhookResponseData,
} from "n8n-workflow";

export class ReadinessCompassTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: "Readiness Compass Trigger",
    name: "readinessCompassTrigger",
    icon: "file:readiness-compass.svg",
    group: ["trigger"],
    version: 1,
    description:
      "Trigger workflows when Readiness Compass fires signed events (impact.red_flagged, raid.critical_created, ai.analysis_completed).",
    defaults: { name: "Readiness Compass Trigger" },
    inputs: [],
    outputs: ["main"],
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
        default: "all",
        options: [
          { name: "All Events", value: "all" },
          { name: "Red-Flagged Change Impact (impact.red_flagged)", value: "impact.red_flagged" },
          { name: "Critical RAID Created (raid.critical_created)", value: "raid.critical_created" },
          { name: "AI Analysis Completed (ai.analysis_completed)", value: "ai.analysis_completed" },
        ],
      },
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
  };

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const req = this.getRequestObject();
    const body = this.getBodyData() as IDataObject;
    const eventFilter = this.getNodeParameter("eventFilter") as string;
    const secret = (this.getNodeParameter("webhookSecret") as string).trim();

    if (secret) {
      const timestamp = String(req.headers["x-rcs-timestamp"] ?? "");
      const sigHeader = String(req.headers["x-rcs-signature"] ?? "");
      const providedHex = sigHeader.startsWith("sha256=") ? sigHeader.slice(7).trim().toLowerCase() : "";
      const rawBody =
        typeof (req as unknown as { rawBody?: Buffer | string }).rawBody === "string"
          ? ((req as unknown as { rawBody: string }).rawBody)
          : Buffer.isBuffer((req as unknown as { rawBody?: Buffer }).rawBody)
            ? (req as unknown as { rawBody: Buffer }).rawBody.toString("utf8")
            : JSON.stringify(body);
      const expectedHex = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");

      if (
        !/^[0-9a-f]{64}$/.test(providedHex) ||
        !timingSafeEqual(Buffer.from(providedHex, "hex"), Buffer.from(expectedHex, "hex"))
      ) {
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
