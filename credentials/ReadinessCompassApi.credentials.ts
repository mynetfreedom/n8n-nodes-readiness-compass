import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
  Icon,
} from "n8n-workflow";

export class ReadinessCompassApi implements ICredentialType {
  name = "readinessCompassApi";
  displayName = "Readiness Compass API";
  icon: Icon = {
    light: "file:readiness-compass.svg",
    dark: "file:readiness-compass.svg",
  };
  documentationUrl = "https://readinesscompass.com/mcp-connector/";

  properties: INodeProperties[] = [
    {
      displayName: "Base URL",
      name: "baseUrl",
      type: "string",
      default: "https://app.readinesscompass.com",
      required: true,
      description: "Readiness Compass application origin (default: https://app.readinesscompass.com)",
    },
    {
      displayName: "API Key",
      name: "apiKey",
      type: "string",
      typeOptions: { password: true },
      default: "",
      required: true,
      placeholder: "rcs_live_...",
      description:
        "Generate a scoped API key in Readiness Compass → Workspace → MCP and API (requires Business or Enterprise plan).",
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: "generic",
    properties: {
      headers: {
        Authorization: "=Bearer {{$credentials.apiKey}}",
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: "={{$credentials.baseUrl}}",
      url: "/api/v1/projects",
      method: "GET",
    },
  };
}
