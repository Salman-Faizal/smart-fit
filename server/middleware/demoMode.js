const READ_ONLY_METHODS = ["GET", "HEAD", "OPTIONS"];

const HIDDEN_KEYS = new Set([
  // personal details
  "phone",
  "fullName",
  "line1",
  "line2",
  "postalCode",
  "addresses",
  "avatar",
  "dateOfBirth",
  // payment slips and gateway data (Order model)
  "paymentSlipUrl",
  "paymentSlipPublicId",
  "paymentSlipResourceType",
  "paymentSlipFormat",
  "paymentCallbackRaw",
  "paymentTransactionId",
  "paymentReference",
  // secrets, in case a controller ever returns them
  "password",
  "hashedPassword",
  "otpCode",
]);

const PERSON_PARENT = /user|customer/i;

const maskEmail = (v) =>
  typeof v === "string" ? v.replace(/^(.).*(@.*)$/, "$1***$2") : v;

const hiddenValue = (v) =>
  Array.isArray(v) ? [] : v && typeof v === "object" ? null : "[hidden]";

const sanitize = (value, selfId, parentKey = "") => {
  if (value && typeof value.toJSON === "function") value = value.toJSON();
  if (Array.isArray(value))
    return value.map((v) => sanitize(v, selfId, parentKey));
  if (value && typeof value === "object") {
    if (selfId && String(value._id) === selfId) return value; // the demo admin's own record
    const isPerson = "email" in value || PERSON_PARENT.test(parentKey);
    const out = {};
    for (const [key, v] of Object.entries(value)) {
      if (key === "email") out[key] = maskEmail(v);
      else if (HIDDEN_KEYS.has(key)) out[key] = hiddenValue(v);
      else if (key === "name" && isPerson) out[key] = "[hidden]";
      else out[key] = sanitize(v, selfId, key);
    }
    return out;
  }
  return value;
};

const sanitizeForDemo = (body, selfId) => sanitize(body, selfId);

module.exports = { READ_ONLY_METHODS, sanitizeForDemo };
