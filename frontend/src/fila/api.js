const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, options);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    if (Array.isArray(errorData.detail)) {
      throw new Error(
        errorData.detail.map((e) => e.msg.replace(/^Value error, /, "")).join(" | ") ||
          `Error HTTP ${response.status}`
      );
    }
    const error = new Error(errorData.detail || `Error HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

const authHeaders = (token) => ({ Authorization: `Bearer ${token}` });

export const fetchQueueServices = () => requestJson("/api/v1/queue/services");

export const createTicket = (payload) =>
  requestJson("/api/v1/queue/tickets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const fetchTicket = (code) =>
  requestJson(`/api/v1/queue/tickets/${encodeURIComponent(code)}`);

export const recoverTickets = (cedula) =>
  requestJson(
    `/api/v1/queue/tickets?cedula=${encodeURIComponent(cedula.trim())}&include_closed=true`
  );

export const cancelTicket = (code) =>
  requestJson(`/api/v1/queue/tickets/${encodeURIComponent(code)}/cancel`, {
    method: "POST",
  });

export const ticketStreamUrl = (code) =>
  `${API_URL}/api/v1/queue/tickets/${encodeURIComponent(code)}/stream`;

export const fetchBoard = () => requestJson("/api/v1/queue/board");

export const fetchOperatorDesks = (token) =>
  requestJson("/api/v1/queue/desks", { headers: authHeaders(token) });

export const deskAction = (token, deskId, action, body) =>
  requestJson(`/api/v1/queue/desks/${deskId}/${action}`, {
    method: "POST",
    headers: { ...authHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
