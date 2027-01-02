const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    let detail = "The request could not be completed.";
    try {
      const body = (await response.json()) as { detail?: string };
      if (body.detail) detail = body.detail;
    } catch {
      // Keep the safe fallback message for non-JSON responses.
    }
    throw new Error(detail);
  }

  return response.json() as Promise<T>;
}

export async function listApiVenues(params: URLSearchParams) {
  return request(`/api/v1/marketplace/venues${params.size ? `?${params}` : ""}`);
}

export async function getApiVenue(slug: string) {
  return request(`/api/v1/marketplace/venues/${encodeURIComponent(slug)}`);
}

export async function getApiCatalog() {
  return request("/api/v1/marketplace/catalog");
}
