export const PRIVACY_NOTICE_VERSION = "2026-12-11";

export function getPrivacyNoticeConfig() {
  const controllerName = process.env.NEXT_PUBLIC_PRIVACY_CONTROLLER_NAME?.trim() ?? "";
  const contactEmail = process.env.NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL?.trim() ?? "";
  const dpoContact = process.env.NEXT_PUBLIC_PRIVACY_DPO_CONTACT?.trim() ?? "";
  const dataLocation = process.env.NEXT_PUBLIC_PRIVACY_DATA_LOCATION?.trim() ?? "";
  const legalBases = process.env.NEXT_PUBLIC_PRIVACY_LEGAL_BASES?.trim() ?? "";
  const retention = process.env.NEXT_PUBLIC_PRIVACY_RETENTION?.trim() ?? "";
  const recipients = process.env.NEXT_PUBLIC_PRIVACY_RECIPIENTS?.trim() ?? "";
  return {
    controllerName,
    contactEmail,
    dpoContact,
    dataLocation,
    legalBases,
    retention,
    recipients,
    ready: controllerName.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)
      && dataLocation.length > 0 && legalBases.length > 0 && retention.length > 0 && recipients.length > 0,
  };
}
