import {
  NodeConnectionTypes,
  type IExecuteFunctions,
  type INodeExecutionData,
  type INodeType,
  type INodeTypeDescription,
  type IHttpRequestMethods,
  type IDataObject,
} from "n8n-workflow";

export class ReadinessCompass implements INodeType {
  description: INodeTypeDescription = {
    displayName: "Readiness Compass",
    name: "readinessCompass",
    icon: {
      light: "file:readiness-compass.svg",
      dark: "file:readiness-compass.svg",
    },
    group: ["transform"],
    version: 1,
    usableAsTool: true,
    subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
    description:
      "Query three-wave RCS readiness scores, manage RAID/Impact/Stakeholder/5 Why registers, and run AI insights in Readiness Compass.",
    defaults: { name: "Readiness Compass" },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: "readinessCompassApi", required: true }],
    properties: [
      {
        displayName: "Resource",
        name: "resource",
        type: "options",
        noDataExpression: true,
        default: "project",
        options: [
          { name: "Project", value: "project" },
          { name: "Results (RCS Waves)", value: "results" },
          { name: "Toolkit", value: "toolkit" },
          { name: "AI Intelligence", value: "ai" },
        ],
      },
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        displayOptions: { show: { resource: ["project"] } },
        default: "list",
        options: [
          { name: "List", value: "list", action: "List workspace projects" },
          { name: "Get Command Center Overview", value: "overview", action: "Get project overview" },
        ],
      },
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        displayOptions: { show: { resource: ["results"] } },
        default: "getWaveResults",
        options: [
          { name: "Get Wave Results", value: "getWaveResults", action: "Get suppression-safe wave results" },
        ],
      },
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        displayOptions: { show: { resource: ["toolkit"] } },
        default: "getTool",
        options: [
          { name: "Get Toolkit Data", value: "getTool", action: "Get toolkit module entries" },
          { name: "Add RAID Item", value: "addRaid", action: "Add a RAID log item" },
          { name: "Add Change Impact", value: "addImpact", action: "Add a change impact entry" },
          { name: "Upsert Stakeholder Group", value: "upsertStakeholder", action: "Add or update a stakeholder group" },
          { name: "Add 5 Why Analysis", value: "addFiveWhy", action: "Log a 5 Why root cause analysis" },
        ],
      },
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        displayOptions: { show: { resource: ["ai"] } },
        default: "askRcs",
        options: [
          { name: "Ask RCS", value: "askRcs", action: "Ask a natural-language question about a wave" },
          { name: "Run Executive AI Insights", value: "runInsights", action: "Generate persisted Project AI Insights" },
        ],
      },
      {
        displayName: "Project ID",
        name: "projectId",
        type: "string",
        required: true,
        default: "",
        description: "Transformation project UUID (from List Projects)",
        displayOptions: {
          hide: { resource: ["project"], operation: ["list"] },
        },
      },
      {
        displayName: "Wave",
        name: "wave",
        type: "options",
        required: true,
        default: 0,
        displayOptions: { show: { resource: ["results"], operation: ["getWaveResults"] } },
        options: [
          { name: "All Waves", value: 0 },
          { name: "Wave 1 (Strategic Readiness)", value: 1 },
          { name: "Wave 2 (Functional Readiness)", value: 2 },
          { name: "Wave 3 (Operational Readiness)", value: 3 },
        ],
      },
      {
        displayName: "Toolkit Module",
        name: "tool",
        type: "options",
        required: true,
        default: "impacts",
        displayOptions: { show: { resource: ["toolkit"], operation: ["getTool"] } },
        options: [
          { name: "Complexity Assessment", value: "complexity" },
          { name: "Change Impact Register", value: "impacts" },
          { name: "Stakeholder Analysis", value: "stakeholders" },
          { name: "Transformation RAID Log", value: "raid" },
          { name: "5 Why Analysis", value: "5why" },
          { name: "Fishbone (Ishikawa)", value: "fishbone" },
        ],
      },
      {
        displayName: "Title",
        name: "raidTitle",
        type: "string",
        required: true,
        default: "",
        displayOptions: { show: { resource: ["toolkit"], operation: ["addRaid"] } },
      },
      {
        displayName: "Type",
        name: "raidType",
        type: "options",
        required: true,
        default: "Risk",
        displayOptions: { show: { resource: ["toolkit"], operation: ["addRaid"] } },
        options: [
          { name: "Risk", value: "Risk" },
          { name: "Assumption", value: "Assumption" },
          { name: "Issue", value: "Issue" },
          { name: "Dependency", value: "Dependency" },
        ],
      },
      {
        displayName: "Priority",
        name: "raidPriority",
        type: "options",
        required: true,
        default: "High",
        displayOptions: { show: { resource: ["toolkit"], operation: ["addRaid"] } },
        options: [
          { name: "Low", value: "Low" },
          { name: "Medium", value: "Medium" },
          { name: "High", value: "High" },
          { name: "Critical", value: "Critical" },
        ],
      },
      {
        displayName: "Additional Fields",
        name: "raidAdditional",
        type: "collection",
        placeholder: "Add Field",
        default: {},
        displayOptions: { show: { resource: ["toolkit"], operation: ["addRaid"] } },
        options: [
          { displayName: "Description", name: "description", type: "string", default: "" },
          { displayName: "Owner", name: "owner", type: "string", default: "" },
          { displayName: "Workstream", name: "workstream", type: "string", default: "" },
          { displayName: "Country", name: "country", type: "string", default: "" },
          { displayName: "Mitigation", name: "mitigation", type: "string", default: "" },
          { displayName: "Due Date (YYYY-MM-DD)", name: "dueDate", type: "string", default: "" },
          { displayName: "Likelihood (1-5)", name: "likelihood", type: "number", default: 3 },
          { displayName: "Impact (1-5)", name: "impact", type: "number", default: 4 },
        ],
      },
      {
        displayName: "Impact Description",
        name: "impactDescription",
        type: "string",
        required: true,
        default: "",
        displayOptions: { show: { resource: ["toolkit"], operation: ["addImpact"] } },
      },
      {
        displayName: "Severity",
        name: "impactSeverity",
        type: "options",
        required: true,
        default: "Major",
        displayOptions: { show: { resource: ["toolkit"], operation: ["addImpact"] } },
        options: [
          { name: "Minor", value: "Minor" },
          { name: "Medium", value: "Medium" },
          { name: "Major", value: "Major" },
          { name: "Critical", value: "Critical" },
        ],
      },
      {
        displayName: "Additional Fields",
        name: "impactAdditional",
        type: "collection",
        placeholder: "Add Field",
        default: {},
        displayOptions: { show: { resource: ["toolkit"], operation: ["addImpact"] } },
        options: [
          { displayName: "Mitigation Plan", name: "mitigation", type: "string", default: "" },
          { displayName: "Expected Outcome", name: "expectedOutcome", type: "string", default: "" },
          { displayName: "Owner", name: "owner", type: "string", default: "" },
          { displayName: "Workstream", name: "workstream", type: "string", default: "" },
          { displayName: "Org Unit", name: "orgUnit", type: "string", default: "" },
          { displayName: "Country", name: "country", type: "string", default: "" },
          { displayName: "Red Flag", name: "redFlag", type: "boolean", default: false },
        ],
      },
      {
        displayName: "Stakeholder Group Name",
        name: "stakeholderName",
        type: "string",
        required: true,
        default: "",
        displayOptions: { show: { resource: ["toolkit"], operation: ["upsertStakeholder"] } },
      },
      {
        displayName: "Additional Fields",
        name: "stakeholderAdditional",
        type: "collection",
        placeholder: "Add Field",
        default: {},
        displayOptions: { show: { resource: ["toolkit"], operation: ["upsertStakeholder"] } },
        options: [
          { displayName: "Role", name: "role", type: "string", default: "" },
          { displayName: "Function", name: "functionName", type: "string", default: "" },
          { displayName: "Country", name: "country", type: "string", default: "" },
          { displayName: "Impact (1-5)", name: "impact", type: "number", default: 3 },
          { displayName: "Influence (1-5)", name: "influence", type: "number", default: 3 },
          { displayName: "Group Size", name: "size", type: "number", default: 10 },
          {
            displayName: "Attitude",
            name: "attitude",
            type: "options",
            default: "undecided",
            options: [
              { name: "Supportive", value: "supportive" },
              { name: "Undecided", value: "undecided" },
              { name: "Opposed", value: "opposed" },
              { name: "Unaware", value: "unaware" },
            ],
          },
          { displayName: "Engagement Strategy", name: "engagementStrategy", type: "string", default: "" },
          { displayName: "Owner", name: "owner", type: "string", default: "" },
        ],
      },
      {
        displayName: "Problem Statement",
        name: "fiveWhyProblem",
        type: "string",
        required: true,
        default: "",
        displayOptions: { show: { resource: ["toolkit"], operation: ["addFiveWhy"] } },
      },
      {
        displayName: "Whys (one per line)",
        name: "fiveWhyLines",
        type: "string",
        typeOptions: { rows: 5 },
        required: true,
        default: "",
        displayOptions: { show: { resource: ["toolkit"], operation: ["addFiveWhy"] } },
      },
      {
        displayName: "Additional Fields",
        name: "fiveWhyAdditional",
        type: "collection",
        placeholder: "Add Field",
        default: {},
        displayOptions: { show: { resource: ["toolkit"], operation: ["addFiveWhy"] } },
        options: [
          { displayName: "Root Cause", name: "rootCause", type: "string", default: "" },
          { displayName: "Owner", name: "owner", type: "string", default: "" },
          { displayName: "Function", name: "functionName", type: "string", default: "" },
          { displayName: "Country", name: "country", type: "string", default: "" },
        ],
      },
      {
        displayName: "Wave",
        name: "askWave",
        type: "options",
        required: true,
        default: 1,
        displayOptions: { show: { resource: ["ai"], operation: ["askRcs"] } },
        options: [
          { name: "Wave 1", value: 1 },
          { name: "Wave 2", value: 2 },
          { name: "Wave 3", value: 3 },
        ],
      },
      {
        displayName: "Question",
        name: "askQuestion",
        type: "string",
        required: true,
        default: "",
        displayOptions: { show: { resource: ["ai"], operation: ["askRcs"] } },
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];
    const creds = await this.getCredentials("readinessCompassApi");
    const baseUrl = String(creds.baseUrl || "https://app.readinesscompass.com").replace(/\/+$/, "");

    for (let i = 0; i < items.length; i++) {
      const resource = this.getNodeParameter("resource", i) as string;
      const operation = this.getNodeParameter("operation", i) as string;

      let method: IHttpRequestMethods = "GET";
      let endpoint = "/api/v1/projects";
      let qs: IDataObject | undefined;
      let body: IDataObject | undefined;

      if (resource === "project") {
        if (operation === "list") {
          endpoint = "/api/v1/projects";
        } else {
          const projectId = this.getNodeParameter("projectId", i) as string;
          endpoint = `/api/v1/projects/${encodeURIComponent(projectId)}`;
        }
      } else if (resource === "results") {
        const projectId = this.getNodeParameter("projectId", i) as string;
        const wave = this.getNodeParameter("wave", i) as number;
        endpoint = `/api/v1/projects/${encodeURIComponent(projectId)}/results`;
        if (wave > 0) qs = { wave };
      } else if (resource === "toolkit") {
        const projectId = this.getNodeParameter("projectId", i) as string;
        if (operation === "getTool") {
          const tool = this.getNodeParameter("tool", i) as string;
          endpoint = `/api/v1/projects/${encodeURIComponent(projectId)}/toolkit/${encodeURIComponent(tool)}`;
        } else if (operation === "addRaid") {
          method = "POST";
          endpoint = `/api/v1/projects/${encodeURIComponent(projectId)}/toolkit/raid`;
          const extra = this.getNodeParameter("raidAdditional", i) as IDataObject;
          body = {
            title: this.getNodeParameter("raidTitle", i),
            type: this.getNodeParameter("raidType", i),
            priority: this.getNodeParameter("raidPriority", i),
            ...extra,
          };
        } else if (operation === "addImpact") {
          method = "POST";
          endpoint = `/api/v1/projects/${encodeURIComponent(projectId)}/toolkit/impacts`;
          const extra = this.getNodeParameter("impactAdditional", i) as IDataObject;
          body = {
            description: this.getNodeParameter("impactDescription", i),
            severity: this.getNodeParameter("impactSeverity", i),
            ...extra,
          };
        } else if (operation === "upsertStakeholder") {
          method = "POST";
          endpoint = `/api/v1/projects/${encodeURIComponent(projectId)}/toolkit/stakeholders`;
          const extra = this.getNodeParameter("stakeholderAdditional", i) as IDataObject;
          body = {
            name: this.getNodeParameter("stakeholderName", i),
            ...extra,
          };
        } else if (operation === "addFiveWhy") {
          method = "POST";
          endpoint = `/api/v1/projects/${encodeURIComponent(projectId)}/toolkit/5why`;
          const rawWhys = String(this.getNodeParameter("fiveWhyLines", i) || "");
          const whys = rawWhys
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean);
          const extra = this.getNodeParameter("fiveWhyAdditional", i) as IDataObject;
          body = {
            problemStatement: this.getNodeParameter("fiveWhyProblem", i),
            whys,
            ...extra,
          };
        }
      } else if (resource === "ai") {
        const projectId = this.getNodeParameter("projectId", i) as string;
        method = "POST";
        if (operation === "askRcs") {
          endpoint = `/api/v1/projects/${encodeURIComponent(projectId)}/ai/ask`;
          body = {
            wave: this.getNodeParameter("askWave", i),
            question: this.getNodeParameter("askQuestion", i),
          };
        } else {
          endpoint = `/api/v1/projects/${encodeURIComponent(projectId)}/ai/insights`;
          body = {};
        }
      }

      const response = await this.helpers.httpRequestWithAuthentication.call(
        this,
        "readinessCompassApi",
        {
          method,
          url: `${baseUrl}${endpoint}`,
          qs,
          body,
          json: true,
        },
      );

      returnData.push({ json: response as IDataObject, pairedItem: { item: i } });
    }

    return [returnData];
  }
}
