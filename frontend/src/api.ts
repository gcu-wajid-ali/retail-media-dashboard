export type Placement = "search" | "browse" | "recommendations";
export type Status = "draft" | "active" | "paused";

export interface Campaign {
  id: number;
  name: string;
  brand: string;
  placement: Placement;
  status: Status;
  daily_budget: number;
  created_at: string;
}

export interface CampaignPage {
  items: Campaign[];
  total: number;
}

export type NewCampaign = Pick<Campaign, "name" | "brand" | "placement" | "daily_budget" | "status">;

export interface CategoryStat {
  category: string;
  reviews: number;
  avg_rating: number;
  verified_share: number;
}

export interface DailyStat {
  day: string;
  reviews: number;
  avg_rating: number;
}

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export const api = {
  campaigns: (params: { status?: string; brand?: string; offset: number; limit: number }) => {
    const q = new URLSearchParams({ offset: String(params.offset), limit: String(params.limit) });
    if (params.status) q.set("status", params.status);
    if (params.brand) q.set("brand", params.brand);
    return request<CampaignPage>(`/campaigns?${q}`);
  },
  createCampaign: (body: NewCampaign) =>
    request<Campaign>("/campaigns", { method: "POST", body: JSON.stringify(body) }),
  setStatus: (id: number, status: Status) =>
    request<Campaign>(`/campaigns/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  deleteCampaign: (id: number) => request<void>(`/campaigns/${id}`, { method: "DELETE" }),
  categories: () => request<CategoryStat[]>("/analytics/categories?limit=10"),
  daily: (category: string) =>
    request<DailyStat[]>(`/analytics/categories/${encodeURIComponent(category)}/daily`),
};
