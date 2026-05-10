# Go Smart Job Importer

Go Smart Job Importer is a local-first internal web app for Go Smart Repair. It helps staff turn insurance repair emails into reviewed job details and BigChange-ready notes.

The app is built safely. It should never blindly create or update BigChange jobs without a human review step.

## What It Does

- Paste or upload an insurance job email.
- Load a fake sample email.
- Extract customer, vehicle, claim, job, financial, and attachment details.
- Show an editable review form.
- Highlight missing important fields.
- Show a confidence score.
- Generate BigChange-ready notes.
- Copy notes.
- Show JSON preview.
- Create local staff accounts with hashed passwords.
- Save uploaded attachments locally.
- Save server-side audit entries.
- Check duplicates using saved audit entries.
- Preview a Ready for BigChange queue.
- Prepare Microsoft Graph Outlook integration behind environment settings.
- Prepare BigChange job and attachment API calls behind environment settings.

## How To Run

```bash
npm install
npm run dev
```

Then open:

```text
http://localhost:3000
```

## First Test

1. Create an account with your name, email, and password.
2. Click **Load Sample Email**.
3. Click **Extract Job Details**.
4. Review the form.
5. Tick **Human reviewed**.
6. Click **Save Audit Log**.
7. Try extracting the same sample again to check the duplicate warning.
8. Try **Create / Update Job in BigChange** while safe test mode is on. It should refuse live sending.

## Important Files

- `src/app/page.tsx` - main screen.
- `src/lib/parseJobEmail.ts` - parser.
- `src/lib/outlookClient.ts` - Microsoft Graph Outlook client.
- `src/lib/bigchangeClient.ts` - BigChange client.
- `src/lib/userAccounts.ts` - local user accounts.
- `src/lib/auditDatabase.ts` - audit log storage.
- `src/app/api/*` - server endpoints.

## Environment Variables

Copy `.env.example` to `.env.local` later and fill in real values. Do not put secrets directly in code.

Microsoft Graph needs company/admin approval before live Outlook reading will work.

BigChange needs real API details before live job creation or attachment upload will work.

## Safety Notes

- Safe test mode blocks live BigChange sending.
- A signed-in user is required before audit save.
- Human review is required before BigChange sending.
- Missing API settings block live integrations.

## PDF Handover

A project handover PDF was created in this folder:

```text
Go Smart Job Importer - Project Handover.pdf
```
