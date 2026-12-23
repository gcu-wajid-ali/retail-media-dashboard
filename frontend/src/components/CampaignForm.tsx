import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api, type Placement } from "../api";

export function CampaignForm() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [placement, setPlacement] = useState<Placement>("search");
  const [budget, setBudget] = useState("100");

  const create = useMutation({
    mutationFn: api.createCampaign,
    onSuccess: () => {
      setName("");
      setBrand("");
      qc.invalidateQueries({ queryKey: ["campaigns"] });
    },
  });

  const valid = name.trim() !== "" && brand.trim() !== "" && Number(budget) >= 0 && budget !== "";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    create.mutate({ name: name.trim(), brand: brand.trim(), placement, daily_budget: Number(budget), status: "draft" });
  };

  return (
    <form onSubmit={submit} className="form">
      <input aria-label="Campaign name" placeholder="Campaign name" value={name} onChange={(e) => setName(e.target.value)} />
      <input aria-label="Campaign brand" placeholder="Brand" value={brand} onChange={(e) => setBrand(e.target.value)} />
      <select aria-label="Placement" value={placement} onChange={(e) => setPlacement(e.target.value as Placement)}>
        <option value="search">Search</option>
        <option value="browse">Browse</option>
        <option value="recommendations">Recommendations</option>
      </select>
      <input aria-label="Daily budget" type="number" min="0" step="0.01" value={budget} onChange={(e) => setBudget(e.target.value)} />
      <button type="submit" disabled={!valid || create.isPending}>Add campaign</button>
      {create.isError && <span role="alert">Failed: {create.error.message}</span>}
    </form>
  );
}
