export type ParsedJobEmail = {
  customerName: string;
  phoneNumber: string;
  email: string;
  address: string;
  postcode: string;
  registration: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleColour: string;
  insurer: string;
  claimNumber: string;
  jobReference: string;
  policyNumber: string;
  damageDescription: string;
  repairType: string;
  preferredDate: string;
  preferredTime: string;
  apiJobNumber: string;
  existingBigChangeReference: string;
  excess: string;
  labourAmount: string;
  partsAmount: string;
  vatAmount: string;
  totalAmount: string;
  attachmentsDetected: string;
  attachmentFilenames: string;
};

export const emptyParsedJobEmail: ParsedJobEmail = {
  customerName: "",
  phoneNumber: "",
  email: "",
  address: "",
  postcode: "",
  registration: "",
  vehicleMake: "",
  vehicleModel: "",
  vehicleColour: "",
  insurer: "",
  claimNumber: "",
  jobReference: "",
  policyNumber: "",
  damageDescription: "",
  repairType: "",
  preferredDate: "",
  preferredTime: "",
  apiJobNumber: "",
  existingBigChangeReference: "",
  excess: "",
  labourAmount: "",
  partsAmount: "",
  vatAmount: "",
  totalAmount: "",
  attachmentsDetected: "",
  attachmentFilenames: "",
};

const labels = {
  customerName: ["Customer Name", "Customer", "Policyholder", "Name", "Contact"],
  phoneNumber: ["Mobile", "Telephone", "Phone", "Contact Number", "Tel"],
  email: ["Email", "Email Address"],
  address: ["Customer Address", "Repair Address", "Address"],
  postcode: ["Postcode", "Post Code"],
  registration: ["Vehicle Registration", "Registration Number", "Registration", "Reg", "VRM"],
  vehicleColour: ["Vehicle Colour", "Colour", "Color"],
  insurer: ["Insurer", "Insurance Company"],
  claimNumber: ["Claim Number", "Claim Ref", "Claim Reference", "Claim"],
  jobReference: ["Job Reference", "Job Ref", "Instruction Ref", "Reference"],
  policyNumber: ["Policy Number", "Policy Ref", "Policy Reference", "Policy"],
  damageDescription: ["Damage Description", "Damage Details", "Damage"],
  repairType: ["Repair Type", "Repair Method", "Repair"],
  preferredDate: ["Preferred Date", "Booking Date", "Date"],
  preferredTime: ["Preferred Time", "Booking Time", "Time"],
  apiJobNumber: ["API Reference", "API Job Number", "API Job Ref", "API"],
  existingBigChangeReference: ["BigChange Reference", "Existing BigChange Reference", "BigChange Job"],
  excess: ["Policy Excess", "Customer Excess", "Excess"],
  labourAmount: ["Labour Amount", "Labour Cost", "Labour"],
  partsAmount: ["Parts Amount", "Parts Cost", "Parts"],
  vatAmount: ["VAT Amount", "VAT"],
  totalAmount: ["Total Amount", "Invoice Total", "Total"],
  attachmentFilenames: ["Attachment Filenames", "Attachment Names", "Attachments", "Images"],
};

function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function readLabelValue(emailText: string, labelList: string[]) {
  for (const label of labelList) {
    const match = emailText.match(
      new RegExp(`(?:^|\\n)\\s*${escapeRegex(label)}\\s*[:\\-]\\s*(.+)`, "i"),
    );
    if (match?.[1]) return match[1].trim();
  }
  return "";
}

function readEmail(emailText: string) {
  return (
    readLabelValue(emailText, labels.email) ||
    emailText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ||
    ""
  );
}

function readPostcode(emailText: string) {
  return (
    readLabelValue(emailText, labels.postcode) ||
    emailText.match(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i)?.[0] ||
    ""
  ).toUpperCase();
}

function readSubjectReference(emailText: string) {
  return emailText.match(/Subject:\s*.*?\b(?:Ref|Reference)\s+([A-Z0-9-]+)/i)?.[1] || "";
}

function splitVehicle(vehicleLine: string) {
  const parts = vehicleLine.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  return { make: parts[0] || "", model: parts.slice(1).join(" ") };
}

function readAttachments(emailText: string) {
  const attachmentLine = readLabelValue(emailText, labels.attachmentFilenames);
  const fileMatches = emailText.match(/\b[\w -]+\.(?:jpg|jpeg|png|heic|pdf|docx?)\b/gi) ?? [];
  const filenames = attachmentLine || fileMatches.join(", ");
  return {
    attachmentsDetected: filenames ? "Yes" : "No",
    attachmentFilenames: filenames,
  };
}

export function parseJobEmail(emailText: string): ParsedJobEmail {
  const vehicle = splitVehicle(
    readLabelValue(emailText, ["Vehicle"]) ||
      [readLabelValue(emailText, ["Make"]), readLabelValue(emailText, ["Model"])]
        .filter(Boolean)
        .join(" "),
  );
  const attachments = readAttachments(emailText);

  // Add future insurer-specific patterns by extending the labels above first.
  // If an insurer uses unusual wording, add a small helper here and keep blanks
  // as "" when the parser is not sure.
  return {
    customerName: readLabelValue(emailText, labels.customerName),
    phoneNumber: readLabelValue(emailText, labels.phoneNumber),
    email: readEmail(emailText),
    address: readLabelValue(emailText, labels.address),
    postcode: readPostcode(emailText),
    registration: readLabelValue(emailText, labels.registration),
    vehicleMake: readLabelValue(emailText, ["Make"]) || vehicle.make,
    vehicleModel: readLabelValue(emailText, ["Model"]) || vehicle.model,
    vehicleColour: readLabelValue(emailText, labels.vehicleColour),
    insurer: readLabelValue(emailText, labels.insurer),
    claimNumber: readLabelValue(emailText, labels.claimNumber),
    jobReference: readLabelValue(emailText, labels.jobReference) || readSubjectReference(emailText),
    policyNumber: readLabelValue(emailText, labels.policyNumber),
    damageDescription: readLabelValue(emailText, labels.damageDescription),
    repairType: readLabelValue(emailText, labels.repairType),
    preferredDate: readLabelValue(emailText, labels.preferredDate),
    preferredTime: readLabelValue(emailText, labels.preferredTime),
    apiJobNumber: readLabelValue(emailText, labels.apiJobNumber),
    existingBigChangeReference: readLabelValue(emailText, labels.existingBigChangeReference),
    excess: readLabelValue(emailText, labels.excess),
    labourAmount: readLabelValue(emailText, labels.labourAmount),
    partsAmount: readLabelValue(emailText, labels.partsAmount),
    vatAmount: readLabelValue(emailText, labels.vatAmount),
    totalAmount: readLabelValue(emailText, labels.totalAmount),
    attachmentsDetected: attachments.attachmentsDetected,
    attachmentFilenames: attachments.attachmentFilenames,
  };
}
