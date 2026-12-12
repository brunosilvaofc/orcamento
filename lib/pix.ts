import type { PixPayment } from "@/lib/budget-types";

function tlv(id: string, value: string) {
  const length = new TextEncoder().encode(value).length.toString().padStart(2, "0");
  if (length.length > 2) throw new Error("Um dos dados do Pix excede o limite do QR Code.");
  return `${id}${length}${value}`;
}

function crc16Ccitt(value: string) {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(value)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function asciiName(value: string, maxLength: number) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 .,'&()\-/]/g, " ").replace(/\s+/g, " ").trim().toUpperCase().slice(0, maxLength);
}

function normalizePixKey(payment: PixPayment) {
  if (payment.keyType === "cpf" || payment.keyType === "cnpj") return payment.key.replace(/\D/g, "");
  if (payment.keyType === "email") return payment.key.trim().toLowerCase();
  if (payment.keyType === "phone") {
    const digits = payment.key.replace(/\D/g, "");
    return `+${digits.startsWith("55") ? digits : `55${digits}`}`;
  }
  return payment.key.trim().toLowerCase();
}

/** Builds an offline static Pix BR Code without amount, txid, or third-party API. */
export function buildPixPayload(payment: PixPayment) {
  const key = normalizePixKey(payment);
  const name = asciiName(payment.merchantName, 25);
  const city = asciiName(payment.merchantCity, 15);
  if (!key || !name || !city) throw new Error("Complete a chave, o nome do recebedor e a cidade para gerar o QR Code Pix.");
  const account = tlv("00", "br.gov.bcb.pix") + tlv("01", key);
  const additionalData = tlv("05", "***");
  const payload = [
    tlv("00", "01"),
    tlv("01", "11"),
    tlv("26", account),
    tlv("52", "0000"),
    tlv("53", "986"),
    tlv("58", "BR"),
    tlv("59", name),
    tlv("60", city),
    tlv("62", additionalData),
    "6304",
  ].join("");
  return `${payload}${crc16Ccitt(payload)}`;
}
