"use client";

import { useEffect, useMemo, useState } from "react";
import { buildReferenceKey, type AuditLogEntry } from "@/lib/jobSafety";
import { createLocalQueueItem, moveQueueItem, type ImportQueueItem, type ImportQueueStatus } from "@/lib/importQueue";
import { emptyParsedJobEmail, parseJobEmail, type ParsedJobEmail } from "@/lib/parseJobEmail";
import { roadmapPhases } from "@/lib/roadmap";

type AttachmentUpload = { originalName: string; savedName: string; size: number; type: string };
type IntegrationStatus = { connected: boolean; missingVariables: string[] };

const sampleEmail = `Subject: New Manual Claim - Ref ABC12345

Insurer: Example Insurance
Customer Name: John Smith
Mobile: 07123 456789
Email: john.smith@example.com
Address: 10 Example Road, Liverpool
Postcode: L1 1AA
Vehicle Registration: AB12 CDE
Vehicle: Ford Focus
Colour: Blue
Claim Number: CLM-123456
Job Reference: JOB-78910
Policy Number: POL-55555
Damage: NSF bumper scuff and OSR alloy damage
Repair Type: Mobile cosmetic repair
Excess: £150
Labour: £120
Parts: £0
VAT: £24
Total: £144
Preferred Date: 22/05/2026
Preferred Time: AM`;

const requiredFields: Array<keyof ParsedJobEmail> = ["customerName", "phoneNumber", "address", "postcode", "registration", "damageDescription"];

const sections: Array<{ title: string; fields: Array<{ key: keyof ParsedJobEmail; label: string }> }> = [
  { title: "Customer Details", fields: [
    { key: "customerName", label: "Customer name" },
    { key: "phoneNumber", label: "Phone number" },
    { key: "email", label: "Email" },
    { key: "address", label: "Address" },
    { key: "postcode", label: "Postcode" },
  ] },
  { title: "Vehicle Details", fields: [
    { key: "registration", label: "Registration" },
    { key: "vehicleMake", label: "Vehicle make" },
    { key: "vehicleModel", label: "Vehicle model" },
    { key: "vehicleColour", label: "Vehicle colour" },
  ] },
  { title: "Claim / Job Details", fields: [
    { key: "insurer", label: "Insurer" },
    { key: "claimNumber", label: "Claim number" },
    { key: "jobReference", label: "Job reference" },
    { key: "policyNumber", label: "Policy number" },
    { key: "damageDescription", label: "Damage description" },
    { key: "repairType", label: "Repair type" },
    { key: "preferredDate", label: "Preferred date" },
    { key: "preferredTime", label: "Preferred time" },
    { key: "apiJobNumber", label: "API job number" },
    { key: "existingBigChangeReference", label: "Existing BigChange reference" },
  ] },
  { title: "Financials", fields: [
    { key: "excess", label: "Excess" },
    { key: "labourAmount", label: "Labour amount" },
    { key: "partsAmount", label: "Parts amount" },
    { key: "vatAmount", label: "VAT amount" },
    { key: "totalAmount", label: "Total amount" },
  ] },
  { title: "Attachments", fields: [
    { key: "attachmentsDetected", label: "Attachments detected" },
    { key: "attachmentFilenames", label: "Attachment filenames" },
  ] },
];

function buildNotes(data: ParsedJobEmail) {
  return `Manual claim received from ${data.insurer || "[insurer]"}.

Customer:
${data.customerName || "[name]"}
${data.phoneNumber || "[phone]"}
${data.email || "[email]"}

Vehicle:
${data.registration || "[registration]"}
${[data.vehicleMake, data.vehicleModel].filter(Boolean).join(" ") || "[make] [model]"}
${data.vehicleColour || "[colour]"}

Address:
${data.address || "[address]"}
${data.postcode || "[postcode]"}

Claim Details:
Claim Number: ${data.claimNumber || "[claimNumber]"}
Job Reference: ${data.jobReference || "[jobReference]"}
Policy Number: ${data.policyNumber || "[policyNumber]"}
API Job Number: ${data.apiJobNumber || "[apiJobNumber]"}
Existing BigChange Reference: ${data.existingBigChangeReference || "[existingBigChangeReference]"}

Damage / Repair:
${data.damageDescription || "[damageDescription]"}
Repair Type: ${data.repairType || "[repairType]"}

Financials:
Excess: ${data.excess || "[excess]"}
Labour: ${data.labourAmount || "[labourAmount]"}
Parts: ${data.partsAmount || "[partsAmount]"}
VAT: ${data.vatAmount || "[vatAmount]"}
Total: ${data.totalAmount || "[totalAmount]"}

Booking Preference:
${[data.preferredDate, data.preferredTime].filter(Boolean).join(" ") || "[preferredDate] [preferredTime]"}

Images / Attachments:
${data.attachmentsDetected || "[attachmentsDetected]"}
${data.attachmentFilenames || "[attachmentFilenames]"}

Imported using Go Smart Job Importer.
Please review all details before booking.`;
}

export default function Home() {
  const [emailText, setEmailText] = useState("");
  const [jobDetails, setJobDetails] = useState<ParsedJobEmail>(emptyParsedJobEmail);
  const [message, setMessage] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [humanReviewed, setHumanReviewed] = useState(false);
  const [safeTestMode, setSafeTestMode] = useState(true);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [queueItems, setQueueItems] = useState<ImportQueueItem[]>([]);
  const [accountName, setAccountName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signedInStaff, setSignedInStaff] = useState("");
  const [loginMessage, setLoginMessage] = useState("");
  const [serverDuplicateMessage, setServerDuplicateMessage] = useState("");
  const [uploadedAttachments, setUploadedAttachments] = useState<AttachmentUpload[]>([]);
  const [outlookStatus, setOutlookStatus] = useState<IntegrationStatus | null>(null);
  const [bigChangeStatus, setBigChangeStatus] = useState<IntegrationStatus | null>(null);

  const foundRequiredCount = requiredFields.filter((field) => jobDetails[field].trim()).length;
  const confidenceScore = Math.round((foundRequiredCount / requiredFields.length) * 100);
  const notes = useMemo(() => buildNotes(jobDetails), [jobDetails]);
  const hasExtractedData = Object.values(jobDetails).some(Boolean);
  const referenceKey = buildReferenceKey(jobDetails);

  useEffect(() => {
    const savedStaff = window.localStorage.getItem("goSmartSignedInStaff");
    if (savedStaff) setSignedInStaff(savedStaff);
    const savedQueue = window.localStorage.getItem("goSmartImportQueue");
    if (savedQueue) setQueueItems(JSON.parse(savedQueue));
    refreshServerAuditLog();
    refreshIntegrationStatuses();
  }, []);

  function updateField(field: keyof ParsedJobEmail, value: string) {
    setJobDetails((current) => ({ ...current, [field]: value }));
    setHumanReviewed(false);
    setServerDuplicateMessage("");
  }

  async function refreshServerAuditLog() {
    const response = await fetch("/api/audit-log");
    const data = (await response.json()) as { auditLog: AuditLogEntry[] };
    setAuditLog(data.auditLog);
  }

  async function refreshIntegrationStatuses() {
    const [outlookResponse, bigChangeResponse] = await Promise.all([fetch("/api/outlook/status"), fetch("/api/bigchange/status")]);
    setOutlookStatus((await outlookResponse.json()) as IntegrationStatus);
    setBigChangeStatus((await bigChangeResponse.json()) as IntegrationStatus);
  }

  async function checkServerDuplicate(parsedDetails: ParsedJobEmail) {
    const response = await fetch("/api/duplicate-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobDetails: parsedDetails }),
    });
    const data = (await response.json()) as { duplicateFound: boolean; matches: AuditLogEntry[] };
    setServerDuplicateMessage(data.duplicateFound ? `Server duplicate warning: ${data.matches.length} matching audit item found.` : "Server duplicate check passed.");
  }

  function handleExtract() {
    if (!emailText.trim()) {
      setMessage("Paste an email first, or use Load Sample Email.");
      return;
    }
    const parsed = parseJobEmail(emailText);
    setJobDetails(parsed);
    setHumanReviewed(false);
    checkServerDuplicate(parsed);
    setMessage(Object.values(parsed).some(Boolean) ? "Job details extracted. Please review and edit anything that needs fixing." : "No details found. Please add the details manually.");
  }

  function handleFileUpload(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setEmailText(String(reader.result ?? ""));
      setMessage("Email file loaded. Click Extract Job Details.");
    };
    reader.onerror = () => setMessage("The file could not be read. Please paste the email text instead.");
    reader.readAsText(file);
  }

  function handleClear() {
    setEmailText("");
    setJobDetails(emptyParsedJobEmail);
    setMessage("");
    setCopyMessage("");
    setHumanReviewed(false);
  }

  async function handleCopyNotes() {
    await navigator.clipboard.writeText(notes);
    setCopyMessage("Notes copied.");
  }

  async function handleCreateAccount() {
    const response = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: accountName, email, password }),
    });
    const data = (await response.json()) as { user?: { name: string }; message: string };
    setLoginMessage(data.message);
    if (response.ok && data.user) {
      setSignedInStaff(data.user.name);
      window.localStorage.setItem("goSmartSignedInStaff", data.user.name);
      setPassword("");
    }
  }

  async function handleLogin() {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = (await response.json()) as { user?: { name: string }; message: string };
    setLoginMessage(data.message);
    if (response.ok && data.user) {
      setSignedInStaff(data.user.name);
      window.localStorage.setItem("goSmartSignedInStaff", data.user.name);
      setPassword("");
    }
  }

  async function handleAttachmentUpload(files: FileList | null) {
    if (!files?.length) return;
    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append("files", file));
    const response = await fetch("/api/attachments", { method: "POST", body: formData });
    const data = (await response.json()) as { savedFiles?: AttachmentUpload[]; message?: string };
    if (!response.ok || !data.savedFiles) {
      setMessage(data.message || "Attachment upload failed.");
      return;
    }
    const nextAttachments = [...uploadedAttachments, ...data.savedFiles];
    setUploadedAttachments(nextAttachments);
    updateField("attachmentsDetected", "Yes");
    updateField("attachmentFilenames", nextAttachments.map((file) => file.originalName).join(", "));
    setMessage("Attachment saved locally. It has not been sent to BigChange.");
  }

  async function handleSaveAuditLog() {
    if (!hasExtractedData) return setMessage("Extract or enter job details before saving an audit log.");
    if (!signedInStaff) return setMessage("Sign in before saving the audit log.");
    if (!humanReviewed) return setMessage("Tick Human reviewed before saving the audit log.");
    const response = await fetch("/api/audit-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobDetails, safeTestMode, reviewedBy: signedInStaff }),
    });
    const data = (await response.json()) as { auditLog?: AuditLogEntry[]; message?: string };
    if (!response.ok || !data.auditLog) return setMessage(data.message || "Could not save audit log.");
    setAuditLog(data.auditLog);
    await checkServerDuplicate(jobDetails);
    setMessage("Audit log saved.");
  }

  function saveQueue(nextQueue: ImportQueueItem[]) {
    setQueueItems(nextQueue);
    window.localStorage.setItem("goSmartImportQueue", JSON.stringify(nextQueue));
  }

  function handleAddToQueue() {
    if (!hasExtractedData) return setMessage("Extract job details before adding this to the queue.");
    const subject = emailText.match(/Subject:\s*(.+)/i)?.[1]?.trim() || "";
    saveQueue([createLocalQueueItem(subject, jobDetails), ...queueItems].slice(0, 20));
    setMessage("Added to the local test queue.");
  }

  async function handleFetchOutlookEmails() {
    const response = await fetch("/api/outlook/ready");
    const data = (await response.json()) as { emails?: Array<{ subject: string; bodyText: string }>; message?: string };
    if (!response.ok || !data.emails) return setMessage(data.message || "Could not read Outlook emails.");
    saveQueue([...data.emails.map((item) => createLocalQueueItem(item.subject, parseJobEmail(`Subject: ${item.subject}\n\n${item.bodyText}`))), ...queueItems].slice(0, 20));
    setMessage(`Loaded ${data.emails.length} Outlook email(s).`);
  }

  async function handleBigChangeImport() {
    if (!signedInStaff) return setMessage("Sign in before sending to BigChange.");
    if (!humanReviewed) return setMessage("Tick Human reviewed before sending to BigChange.");
    const response = await fetch("/api/bigchange/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobDetails,
        notes,
        attachmentNames: uploadedAttachments.map((file) => file.originalName),
        attachmentFileIds: uploadedAttachments.map((file) => file.savedName),
        humanApproved: humanReviewed,
        reviewedBy: signedInStaff,
        safeTestMode,
      }),
    });
    const data = (await response.json()) as { message?: string };
    setMessage(response.ok ? "BigChange import request completed." : data.message || "BigChange import failed.");
  }

  return (
    <main className="min-h-screen bg-[#f6f7f9] px-6 py-8 text-[#18212f]">
      <div className="mx-auto flex max-w-7xl flex-col gap-8">
        <header className="border-b border-[#d9dee7] pb-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#27745f]">Go Smart Repair</p>
          <h1 className="mt-2 text-4xl font-bold">Go Smart Job Importer</h1>
          <p className="mt-3 max-w-3xl text-lg text-[#556070]">Paste or upload an insurance job email to extract job details.</p>
        </header>

        <section className="grid gap-4 rounded-lg border border-[#d9dee7] bg-white p-5 shadow-sm lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-semibold">Staff Sign-in</h2>
            {signedInStaff ? (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <p className="rounded-md bg-[#e5f5ed] px-3 py-2 text-sm font-semibold text-[#176044]">Signed in as {signedInStaff}</p>
                <button className="rounded-md border border-[#b9c2cf] px-3 py-2 text-sm font-semibold" onClick={() => { setSignedInStaff(""); window.localStorage.removeItem("goSmartSignedInStaff"); }}>Sign out</button>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_0.8fr_auto_auto]">
                <input className="rounded-md border border-[#b9c2cf] px-3 py-2" placeholder="Full name" value={accountName} onChange={(event) => setAccountName(event.target.value)} />
                <input className="rounded-md border border-[#b9c2cf] px-3 py-2" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
                <input className="rounded-md border border-[#b9c2cf] px-3 py-2" placeholder="Password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
                <button className="rounded-md bg-[#27745f] px-4 py-2 text-sm font-semibold text-white" onClick={handleLogin}>Sign in</button>
                <button className="rounded-md border border-[#b9c2cf] px-4 py-2 text-sm font-semibold" onClick={handleCreateAccount}>Create Account</button>
              </div>
            )}
            {loginMessage ? <p className="mt-2 text-sm font-semibold">{loginMessage}</p> : null}
          </div>
          <div>
            <h2 className="text-xl font-semibold">Connection Status</h2>
            <div className="mt-3 grid gap-2 text-sm">
              <p className="rounded-md bg-[#fff4d6] px-3 py-2 font-semibold text-[#76510a]">Outlook: {outlookStatus?.connected ? "Configured" : `Not configured (${outlookStatus?.missingVariables.length ?? 0} setting(s) missing)`}</p>
              <p className="rounded-md bg-[#fff4d6] px-3 py-2 font-semibold text-[#76510a]">BigChange: {bigChangeStatus?.connected ? "Configured" : `Not configured (${bigChangeStatus?.missingVariables.length ?? 0} setting(s) missing)`}</p>
            </div>
            <button className="mt-3 rounded-md border border-[#b9c2cf] px-3 py-2 text-sm font-semibold" onClick={refreshIntegrationStatuses}>Refresh Status</button>
            <button className="ml-0 mt-3 rounded-md border border-[#b9c2cf] px-3 py-2 text-sm font-semibold md:ml-3" onClick={handleFetchOutlookEmails}>Read Ready Outlook Emails</button>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="rounded-lg border border-[#d9dee7] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold">Email Input</h2>
              <div className="flex flex-wrap gap-2">
                <button className="rounded-md border border-[#b9c2cf] px-3 py-2 text-sm font-semibold" onClick={() => { setEmailText(sampleEmail); setMessage("Sample email loaded. Click Extract Job Details."); }}>Load Sample Email</button>
                <button className="rounded-md bg-[#27745f] px-3 py-2 text-sm font-semibold text-white" onClick={handleExtract}>Extract Job Details</button>
                <button className="rounded-md border border-[#b9c2cf] px-3 py-2 text-sm font-semibold" onClick={handleClear}>Clear</button>
              </div>
            </div>
            <textarea className="mt-4 min-h-[520px] w-full resize-y rounded-md border border-[#b9c2cf] bg-white p-4 leading-6" onChange={(event) => setEmailText(event.target.value)} placeholder="Paste the insurance job email here." value={emailText} />
            <label className="mt-3 block rounded-md border border-dashed border-[#b9c2cf] bg-[#fbfcfd] p-3 text-sm font-semibold">Upload email text file<input accept=".txt,.eml" className="mt-2 block w-full text-sm font-normal" onChange={(event) => handleFileUpload(event.target.files?.[0])} type="file" /></label>
            <label className="mt-3 block rounded-md border border-dashed border-[#b9c2cf] bg-[#fbfcfd] p-3 text-sm font-semibold">Upload job images or attachments locally<input accept=".jpg,.jpeg,.png,.heic,.pdf,.doc,.docx" className="mt-2 block w-full text-sm font-normal" multiple onChange={(event) => handleAttachmentUpload(event.target.files)} type="file" /></label>
            {uploadedAttachments.length ? <p className="mt-3 rounded-md bg-[#eef2f6] px-3 py-2 text-sm">Saved attachments: {uploadedAttachments.map((file) => file.originalName).join(", ")}</p> : null}
            {message ? <p className="mt-3 rounded-md bg-[#eef2f6] px-3 py-2 text-sm">{message}</p> : null}
          </div>

          <div className="flex flex-col gap-6">
            <section className="rounded-lg border border-[#d9dee7] bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Review Form</h2>
                <div className={`rounded-md px-3 py-2 text-sm font-semibold ${confidenceScore === 100 ? "bg-[#e5f5ed] text-[#176044]" : "bg-[#fff4d6] text-[#76510a]"}`}>{confidenceScore === 100 ? "Ready to review" : "Needs review"} - {confidenceScore}% confidence</div>
              </div>
              <div className="mt-5 flex flex-col gap-6">
                {sections.map((section) => (
                  <fieldset key={section.title} className="border-t border-[#e5e9ef] pt-4">
                    <legend className="pr-3 text-base font-semibold">{section.title}</legend>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      {section.fields.map((field) => {
                        const isRequired = requiredFields.includes(field.key);
                        const isMissing = isRequired && !jobDetails[field.key].trim();
                        return (
                          <label className="flex flex-col gap-1" key={field.key}>
                            <span className="text-sm font-semibold">{field.label}{isRequired ? " *" : ""}</span>
                            <input className={`rounded-md border px-3 py-2 ${isMissing ? "border-[#d97706] bg-[#fff8e8]" : "border-[#b9c2cf]"}`} onChange={(event) => updateField(field.key, event.target.value)} value={jobDetails[field.key]} />
                            {isMissing ? <span className="text-xs font-semibold text-[#a15c05]">Important field missing</span> : null}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
            </section>

            <section className="rounded-lg border border-[#d9dee7] bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Generated Notes</h2>
                <button className="rounded-md bg-[#27745f] px-3 py-2 text-sm font-semibold text-white" onClick={handleCopyNotes}>Copy Notes</button>
              </div>
              <textarea className="mt-4 min-h-[300px] w-full resize-y rounded-md border border-[#b9c2cf] bg-[#fbfcfd] p-4 font-mono text-sm leading-6" readOnly value={notes} />
              {copyMessage ? <p className="mt-2 text-sm font-semibold text-[#176044]">{copyMessage}</p> : null}
            </section>

            <details className="rounded-lg border border-[#d9dee7] bg-white p-5 shadow-sm">
              <summary className="cursor-pointer text-xl font-semibold">JSON Preview</summary>
              <pre className="mt-4 overflow-auto rounded-md bg-[#18212f] p-4 text-sm leading-6 text-white">{JSON.stringify(jobDetails, null, 2)}</pre>
            </details>

            <section className="rounded-lg border border-[#d9dee7] bg-white p-5 shadow-sm">
              <h2 className="text-xl font-semibold">BigChange Safety Step</h2>
              <p className="mt-2 text-sm text-[#556070]">The app will not create or update a job without sign-in, human review, and configured API settings.</p>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <label className="flex items-start gap-3 rounded-md border border-[#d9dee7] bg-[#fbfcfd] p-3 text-sm"><input checked={humanReviewed} className="mt-1 h-4 w-4" onChange={(event) => setHumanReviewed(event.target.checked)} type="checkbox" /><span><strong className="block">Human reviewed</strong>I have checked the form before any future import.</span></label>
                <label className="flex items-start gap-3 rounded-md border border-[#d9dee7] bg-[#fbfcfd] p-3 text-sm"><input checked={safeTestMode} className="mt-1 h-4 w-4" onChange={(event) => setSafeTestMode(event.target.checked)} type="checkbox" /><span><strong className="block">Safe test mode</strong>Live BigChange sending is blocked while this is on.</span></label>
              </div>
              <div className="mt-4 rounded-md border border-[#d9dee7] bg-[#fbfcfd] p-3 text-sm">
                <p className="font-semibold">Duplicate check preview</p>
                <p className="mt-1 text-[#556070]">{referenceKey ? `Reference checked: ${referenceKey}` : "No reference available yet."}</p>
                {serverDuplicateMessage ? <p className="mt-2 font-semibold">{serverDuplicateMessage}</p> : null}
              </div>
              <button className={`mt-4 rounded-md px-4 py-3 font-semibold text-white ${signedInStaff && humanReviewed && hasExtractedData ? "bg-[#27745f]" : "bg-[#9aa4b2]"}`} disabled={!signedInStaff || !humanReviewed || !hasExtractedData} onClick={handleBigChangeImport}>Create / Update Job in BigChange</button>
              <p className="mt-2 text-sm font-semibold text-[#76510a]">{safeTestMode ? "Safe test mode is on, so live BigChange sending is blocked." : "BigChange sending requires configured API settings."}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button className="rounded-md border border-[#b9c2cf] px-4 py-3 text-sm font-semibold" onClick={handleSaveAuditLog}>Save Audit Log</button>
                <button className="rounded-md border border-[#b9c2cf] px-4 py-3 text-sm font-semibold" onClick={handleAddToQueue}>Add to Local Test Queue</button>
              </div>
            </section>

            <details className="rounded-lg border border-[#d9dee7] bg-white p-5 shadow-sm">
              <summary className="cursor-pointer text-xl font-semibold">Audit Log</summary>
              {auditLog.length ? <div className="mt-4 overflow-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead><tr><th>Date</th><th>Reviewed By</th><th>Customer</th><th>Registration</th><th>Reference</th></tr></thead><tbody>{auditLog.map((entry) => <tr className="border-t" key={entry.id}><td>{new Date(entry.createdAt).toLocaleString()}</td><td>{entry.reviewedBy}</td><td>{entry.customerName || "-"}</td><td>{entry.registration || "-"}</td><td>{entry.referenceKey || "-"}</td></tr>)}</tbody></table></div> : <p className="mt-4 text-sm text-[#556070]">No audit entries yet.</p>}
            </details>

            <details className="rounded-lg border border-[#d9dee7] bg-white p-5 shadow-sm">
              <summary className="cursor-pointer text-xl font-semibold">Local Test Queue</summary>
              {queueItems.length ? <div className="mt-4 flex flex-col gap-3">{queueItems.map((item) => <div className="rounded-md border border-[#d9dee7] bg-[#fbfcfd] p-3 text-sm" key={item.id}><p className="font-semibold">{item.subject}</p><p className="mt-1 text-[#556070]">{item.extractedJob.customerName || "No customer"} - {item.extractedJob.registration || "No registration"} - {item.status}</p><div className="mt-2 flex gap-2"><button className="rounded-md border border-[#b9c2cf] px-3 py-2 font-semibold" onClick={() => saveQueue(queueItems.map((row) => row.id === item.id ? moveQueueItem(row, "Imported to BigChange") : row))}>Mark Imported</button><button className="rounded-md border border-[#b9c2cf] px-3 py-2 font-semibold" onClick={() => saveQueue(queueItems.map((row) => row.id === item.id ? moveQueueItem(row, "Needs Manual Review") : row))}>Mark Needs Review</button></div></div>)}</div> : <p className="mt-4 text-sm text-[#556070]">No queue items yet.</p>}
            </details>

            <section className="rounded-lg border border-[#d9dee7] bg-white p-5 shadow-sm">
              <h2 className="text-xl font-semibold">Next Phases</h2>
              <div className="mt-3 grid gap-3">{roadmapPhases.map(([title, status, detail]) => <div className="rounded-md border border-[#d9dee7] bg-[#fbfcfd] p-3 text-sm" key={title}><div className="flex items-center justify-between gap-3"><p className="font-semibold">{title}</p><span className="rounded-md bg-[#eef2f6] px-2 py-1 text-xs font-semibold">{status}</span></div><p className="mt-2 text-[#556070]">{detail}</p></div>)}</div>
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}
