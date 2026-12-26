// Words the site's own code writes for a visitor, by key: tool labels, states,
// errors, aria-labels and the chrome's words. Pages and tools never inline
// these strings — they call uiStringsFor(language) (pages) or receive the
// result as props (client tools), so a new language is data, not a rewrite.
// Approved copy in content/*.json renders as written; these keys only cover
// the words the site's own components add around it.

export type UiStrings = {
  // chrome
  skipToContent: string;
  menuLabel: string;
  navAria: string;
  // clean tool
  cleanToolLabel: string;
  dropTitle: string;
  dropHint: string;
  chooseImage: string;
  replaceImage: string;
  primaryReady: string;
  primarySample: string;
  primaryNotReady: string;
  retry: string;
  moreOptions: string;
  markStrengthLabel: string;
  markStrengthHint: string;
  signalStrengthLabel: string;
  signalStrengthHint: string;
  workingLabel: string;
  progressAria: string;
  stageRead: string;
  stageMark: string;
  stageSignal: string;
  stageEncode: string;
  stageDone: string;
  stageWaiting: string;
  stageWorking: string;
  resultTitle: string;
  auditTitle: string;
  originalLabel: string;
  cleanedLabel: string;
  downloadLabel: string;
  anotherLabel: string;
  errorTitle: string;
  sampleTag: string;
  trySample: string;
  sampleCaption: string;
  sampleLoadFailed: string;
  // inspect tool
  inspectToolLabel: string;
  inspectDropTitle: string;
  inspectDropHint: string;
  inspectChoose: string;
  inspectReplace: string;
  inspectPrimaryReady: string;
  inspectPrimaryNotReady: string;
  inspectWorking: string;
  reportTitle: string;
  detectorLead: string;
  detectorLink: string;
  inspectAnother: string;
  inspectErrorTitle: string;
  // contact form
  formAria: string;
  nameLabel: string;
  emailLabel: string;
  messageLabel: string;
  sendLabel: string;
  sendingLabel: string;
  storedLabel: string;
  sendFailedLabel: string;
  invalidLabel: string;
  unavailableLabel: string;
  messageRequired: string;
  emailShape: string;
  contactFormTitle: string;
  // pricing
  comingSoon: string;
  comingSoonTerms: string;
  freeCta: string;
  perMonth: string;
  perYear: string;
  faqTitle: string;
};

const en: UiStrings = {
  skipToContent: "Skip to content",
  menuLabel: "Menu",
  navAria: "Site",

  cleanToolLabel: "Clean an AI image",
  dropTitle: "Drop an AI-generated image here",
  dropHint: "PNG, JPEG, WebP or GIF — the file never leaves your device.",
  chooseImage: "Choose image",
  replaceImage: "Replace image",
  primaryReady: "Clean this file",
  primarySample: "Clean the sample",
  primaryNotReady: "Choose a file first",
  sampleLoadFailed: "The sample image could not be loaded. Choose a file instead.",
  retry: "Try again",
  moreOptions: "More options",
  markStrengthLabel: "Mark repair strength",
  markStrengthHint: "How hard the pass paints over the corner mark.",
  signalStrengthLabel: "Signal weakening strength",
  signalStrengthHint: "How strongly the watermark signal pass reworks pixels.",
  workingLabel: "Cleaning…",
  progressAria: "Cleanup progress",
  stageRead: "Reading the file",
  stageMark: "Painting out the corner mark",
  stageSignal: "Weakening the watermark signal",
  stageEncode: "Writing the cleaned copy",
  stageDone: "Done",
  stageWaiting: "Waiting",
  stageWorking: "Working",
  resultTitle: "Cleaned copy",
  auditTitle: "Audit list",
  originalLabel: "Original",
  cleanedLabel: "Cleaned",
  downloadLabel: "Download cleaned copy",
  anotherLabel: "Clean another file",
  errorTitle: "That file could not be cleaned",
  sampleTag: "Sample",
  trySample: "Try the sample",
  sampleCaption: "A generated image with a corner mark and C2PA metadata, shipped with this site.",

  inspectToolLabel: "Check an image for SynthID",
  inspectDropTitle: "Drop an image here",
  inspectDropHint: "PNG, JPEG, WebP or GIF — read locally, never uploaded.",
  inspectChoose: "Choose image",
  inspectReplace: "Replace image",
  inspectPrimaryReady: "Check this image",
  inspectPrimaryNotReady: "Choose an image first",
  inspectWorking: "Reading the file…",
  reportTitle: "Trace report",
  detectorLead: "The SynthID pixel layer cannot be verified in a browser. Google's own detector reads it:",
  detectorLink: "Open the SynthID Detector",
  inspectAnother: "Check another image",
  inspectErrorTitle: "That file could not be read",

  formAria: "Contact form",
  nameLabel: "Name (optional)",
  emailLabel: "Your email",
  messageLabel: "Message",
  sendLabel: "Send message",
  sendingLabel: "Sending…",
  storedLabel: "Message sent, we reply within 2 business days.",
  sendFailedLabel: "This message did not send. Try again, or email us directly.",
  invalidLabel: "Add your email and a short message first.",
  unavailableLabel: "Message storage is not connected yet, so nothing was stored. Please try again later.",
  messageRequired: "Write a message so we can reply.",
  emailShape: "That email address does not look complete.",
  contactFormTitle: "Send a message to the site owner",

  comingSoon: "Coming soon",
  comingSoonTerms: "Checkout opens when payments are connected. Nothing is charged today.",
  freeCta: "Clean an image free",
  perMonth: "month",
  perYear: "year",
  faqTitle: "Questions about SynthID removal",
};

const strings: Record<string, UiStrings> = { en };

export function uiStringsFor(language: string | undefined): UiStrings {
  return (language && strings[language]) || en;
}
