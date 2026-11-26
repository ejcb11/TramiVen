export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, options);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    if (Array.isArray(errorData.detail)) {
      const msg = errorData.detail.map((e) => e.msg).join(" | ");
      throw new Error(msg || `Error HTTP ${response.status}`);
    }
    throw new Error(errorData.detail || `Error HTTP ${response.status}`);
  }
  return response.json();
}

function authHeaders(token, json = false) {
  const headers = { Authorization: `Bearer ${token}` };
  if (json) headers["Content-Type"] = "application/json";
  return headers;
}

export function fetchCatalogMeta() {
  return requestJson("/api/v1/catalog/meta");
}

export function fetchProcedures({ q = "", institution = "", category = "" } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  if (institution) params.set("institution", institution);
  if (category) params.set("category", category);
  const qs = params.toString();
  return requestJson(`/api/v1/procedures${qs ? `?${qs}` : ""}`);
}

export function fetchProcedureDetail(slug) {
  return requestJson(`/api/v1/procedures/${encodeURIComponent(slug)}`);
}

export function evaluateProcedureCase(slug, answers, citizenId = null) {
  return requestJson(`/api/v1/procedures/${encodeURIComponent(slug)}/evaluate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      answers,
      citizen_id: citizenId && citizenId.trim() ? citizenId.trim() : null,
    }),
  });
}

export function fetchCitizenInterop(citizenId) {
  return requestJson(
    `/api/v1/interop/citizens/${encodeURIComponent(citizenId.trim())}`
  );
}

export function uploadRequirementFile(slug, requirementId, file) {
  const formData = new FormData();
  formData.append("file", file);
  return requestJson(
    `/api/v1/procedures/${encodeURIComponent(slug)}/requirements/${requirementId}/upload`,
    {
      method: "POST",
      body: formData,
    }
  );
}

export function createPrevalidationReceipt(slug, payload) {
  return requestJson(
    `/api/v1/procedures/${encodeURIComponent(slug)}/prevalidate`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
}

export function verifyReceiptCode(receiptCode) {
  return requestJson(
    `/api/v1/receipts/${encodeURIComponent(receiptCode.trim())}`
  );
}

export function getReceiptPdfUrl(receiptCode) {
  return `${API_URL}/api/v1/receipts/${encodeURIComponent(
    receiptCode.trim()
  )}/pdf`;
}

/* --- Backoffice Institucional (JWT) --- */

export function loginBackoffice(username, password) {
  return requestJson("/api/v1/backoffice/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
}

export function fetchBackofficeInteropCodes(token) {
  return requestJson("/api/v1/backoffice/interop-codes", {
    headers: authHeaders(token),
  });
}

export function fetchBackofficeProcedures(token) {
  return requestJson("/api/v1/backoffice/procedures", {
    headers: authHeaders(token),
  });
}

export function fetchBackofficeProcedureDetail(token, slug) {
  return requestJson(
    `/api/v1/backoffice/procedures/${encodeURIComponent(slug)}`,
    {
      headers: authHeaders(token),
    }
  );
}

export function createBackofficeProcedure(token, payload) {
  return requestJson("/api/v1/backoffice/procedures", {
    method: "POST",
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  });
}

export function publishProcedureVersion(token, slug, payload) {
  return requestJson(
    `/api/v1/backoffice/procedures/${encodeURIComponent(slug)}/versions`,
    {
      method: "PUT",
      headers: authHeaders(token, true),
      body: JSON.stringify(payload),
    }
  );
}
