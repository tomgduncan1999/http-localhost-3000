export type OutlookEmailForImport = {
  id: string;
  subject: string;
  bodyText: string;
  attachmentNames: string[];
};

type GraphFolder = { id: string; displayName: string };
type GraphMessage = {
  id: string;
  subject?: string;
  body?: { content?: string };
  attachments?: Array<{ name?: string }>;
};

export function getOutlookConnectionStatus() {
  const requiredVariables = [
    "MICROSOFT_CLIENT_ID",
    "MICROSOFT_CLIENT_SECRET",
    "MICROSOFT_TENANT_ID",
    "MICROSOFT_MAILBOX",
  ];
  const missingVariables = requiredVariables.filter((name) => !process.env[name]);
  return {
    connected: missingVariables.length === 0,
    missingVariables,
    readyFolder: process.env.MICROSOFT_READY_FOLDER || "Ready for BigChange",
    importedFolder: process.env.MICROSOFT_IMPORTED_FOLDER || "Imported to BigChange",
    reviewFolder: process.env.MICROSOFT_REVIEW_FOLDER || "Needs Manual Review",
  };
}

function assertOutlookConfigured() {
  const status = getOutlookConnectionStatus();
  if (!status.connected) {
    throw new Error(`Outlook Microsoft Graph is missing: ${status.missingVariables.join(", ")}`);
  }
  return status;
}

async function getGraphAccessToken() {
  assertOutlookConfigured();
  const response = await fetch(
    `https://login.microsoftonline.com/${process.env.MICROSOFT_TENANT_ID}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.MICROSOFT_CLIENT_ID || "",
        client_secret: process.env.MICROSOFT_CLIENT_SECRET || "",
        scope: "https://graph.microsoft.com/.default",
        grant_type: "client_credentials",
      }),
    },
  );
  if (!response.ok) throw new Error("Microsoft Graph token request failed.");
  return ((await response.json()) as { access_token: string }).access_token;
}

async function graphFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getGraphAccessToken();
  const response = await fetch(`https://graph.microsoft.com/v1.0${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  if (!response.ok) throw new Error(`Microsoft Graph request failed: ${response.status}`);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function findMailFolderId(folderName: string) {
  const mailbox = encodeURIComponent(process.env.MICROSOFT_MAILBOX || "");
  const folders = await graphFetch<{ value: GraphFolder[] }>(`/users/${mailbox}/mailFolders?$top=100`);
  const folder = folders.value.find((item) => item.displayName.toLowerCase() === folderName.toLowerCase());
  if (!folder) throw new Error(`Outlook folder not found: ${folderName}`);
  return folder.id;
}

export async function getReadyOutlookEmails(): Promise<OutlookEmailForImport[]> {
  const status = assertOutlookConfigured();
  const mailbox = encodeURIComponent(process.env.MICROSOFT_MAILBOX || "");
  const folderId = await findMailFolderId(status.readyFolder);
  const messages = await graphFetch<{ value: GraphMessage[] }>(
    `/users/${mailbox}/mailFolders/${folderId}/messages?$top=10&$expand=attachments&$orderby=receivedDateTime desc`,
  );
  return messages.value.map((message) => ({
    id: message.id,
    subject: message.subject || "",
    bodyText: (message.body?.content || "").replace(/<[^>]+>/g, " "),
    attachmentNames: message.attachments?.map((item) => item.name || "").filter(Boolean) || [],
  }));
}

export async function moveOutlookEmail(emailId: string, folderName: string) {
  assertOutlookConfigured();
  const mailbox = encodeURIComponent(process.env.MICROSOFT_MAILBOX || "");
  const destinationId = await findMailFolderId(folderName);
  await graphFetch(`/users/${mailbox}/messages/${emailId}/move`, {
    method: "POST",
    body: JSON.stringify({ destinationId }),
  });
}
