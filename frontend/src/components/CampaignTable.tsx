import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, type Status } from "../api";

const PAGE_SIZE = 10;

export function CampaignTable() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("");
  const [brand, setBrand] = useState("");
  const [page, setPage] = useState(0);

  const params = { status: status || undefined, brand: brand || undefined, offset: page * PAGE_SIZE, limit: PAGE_SIZE };
  const campaigns = useQuery({
    queryKey: ["campaigns", params],
    queryFn: () => api.campaigns(params),
    placeholderData: (prev) => prev,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["campaigns"] });
  const setCampaignStatus = useMutation({
    mutationFn: ({ id, next }: { id: number; next: Status }) => api.setStatus(id, next),
    onSuccess: invalidate,
  });
  const remove = useMutation({ mutationFn: api.deleteCampaign, onSuccess: invalidate });

  if (campaigns.isPending) return <p>Loading campaigns…</p>;
  if (campaigns.isError) return <p role="alert">Could not load campaigns: {campaigns.error.message}</p>;

  const { items, total } = campaigns.data;
  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1);
  return (
    <div>
      <div className="filters">
        <label>
          Status
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}>
            <option value="">All</option>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
          </select>
        </label>
        <label>
          Brand
          <input value={brand} onChange={(e) => { setBrand(e.target.value); setPage(0); }} placeholder="Search brand" />
        </label>
      </div>
      <table>
        <thead>
          <tr><th>Name</th><th>Brand</th><th>Placement</th><th>Daily budget</th><th>Status</th><th /></tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td>
              <td>{c.brand}</td>
              <td>{c.placement}</td>
              <td>{c.daily_budget.toFixed(2)}</td>
              <td>
                <select
                  aria-label={`Status for ${c.name}`}
                  value={c.status}
                  onChange={(e) => setCampaignStatus.mutate({ id: c.id, next: e.target.value as Status })}
                >
                  <option value="draft">draft</option>
                  <option value="active">active</option>
                  <option value="paused">paused</option>
                </select>
              </td>
              <td><button type="button" onClick={() => remove.mutate(c.id)}>Delete</button></td>
            </tr>
          ))}
          {items.length === 0 && <tr><td colSpan={6}>No campaigns match.</td></tr>}
        </tbody>
      </table>
      <div className="pager">
        <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page + 1} of {pages} ({total} campaigns)</span>
        <button type="button" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}
