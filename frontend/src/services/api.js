import axios from 'axios';

// REACT_APP_API_URL must point to the FastAPI backend, e.g. http://localhost:8000/api
const BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: BASE,
  timeout: 30000,                                    // 30 s – AI calls can be slow
  headers: { 'Content-Type': 'application/json' },
});

// ── Interactions ─────────────────────────────────────────────────────────────

/** POST /api/log  – Parse a free-text chat via the AI agent and persist it. */
export async function logInteraction(chat, current_data = {}) {
  const res = await api.post('/log', { chat, current_data });
  return res.data;
}

/** POST /api/parse – Parse text with the AI agent and return structured fields without persisting. */
export async function parseInteraction(text, current_data = {}) {
  const res = await api.post('/parse', { text, current_data });
  return res.data;
}

/** GET /api/interactions  – Fetch all stored interactions. */
export async function fetchAllInteractions() {
  const res = await api.get('/interactions');
  return res.data;   // array of InteractionOut
}

/** GET /api/interactions/{id} */
export async function getInteraction(id) {
  const res = await api.get(`/interactions/${id}`);
  return res.data;
}

export default api;
