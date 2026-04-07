const API_BASE = "http://127.0.0.1:8000";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.detail) {
        message = data.detail;
      } else if (data?.message) {
        message = data.message;
      }
    } catch {
      // Keep generic fallback message.
    }
    throw new Error(message);
  }

  return response.json();
}

export function getNotes() {
  return request("/");
}

export function createNote(payload) {
  return request("/notes/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateNote(id, payload) {
  return request(`/notes/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteNote(id) {
  return request(`/notes/${id}`, {
    method: "DELETE",
  });
}

export function summarizeNote(id) {
  return request(`/notes/summary/${id}`);
}
