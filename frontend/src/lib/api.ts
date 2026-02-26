const API_BASE =
  (typeof import.meta.env !== "undefined"
    ? import.meta.env.PUBLIC_API_URL
    : "") || "http://localhost:8000";

export interface Edge {
  id: number;
  ens_name_1: string;
  ens_name_2: string;
  created_at: string;
}

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export async function fetchEdges(): Promise<Edge[]> {
  try {
    const res = await fetch(`${API_BASE}/api/edges/?limit=500`);
    if (!res.ok) return [];
    const data: PaginatedResponse<Edge> = await res.json();
    return data.results;
  } catch {
    return [];
  }
}

export async function createEdge(
  ensName1: string,
  ensName2: string,
): Promise<Edge | null> {
  try {
    const res = await fetch(`${API_BASE}/api/edges/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ens_name_1: ensName1, ens_name_2: ensName2 }),
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function deleteEdge(id: number): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/edges/${id}/`, {
      method: "DELETE",
    });
    return res.ok || res.status === 204;
  } catch {
    return false;
  }
}
