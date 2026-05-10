export const roadmapPhases = [
  ["Parser", "Prepared", "Improve using anonymised insurer emails."],
  ["Outlook", "Prepared", "Read Ready for BigChange emails through Microsoft Graph after admin approval."],
  ["BigChange", "Prepared", "Send reviewed jobs after API settings are supplied and safe mode is off."],
  ["Attachments", "Prepared", "Save files locally now and upload to BigChange when the endpoint is confirmed."],
  ["Audit", "Built locally", "Record review activity in a server-side file store."],
  ["Login", "Built locally", "Local accounts use salted password hashes."],
] as const;
