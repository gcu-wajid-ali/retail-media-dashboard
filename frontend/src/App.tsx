import { useState } from "react";
import { CampaignForm } from "./components/CampaignForm";
import { CampaignTable } from "./components/CampaignTable";
import { CategoryChart } from "./components/CategoryChart";

export default function App() {
  const [category, setCategory] = useState<string | null>(null);
  return (
    <main>
      <h1>Retail Media Dashboard</h1>
      <p className="note">
        Campaigns are synthetic demo data (Postgres). Category analytics come from the public Amazon
        reviews dataset loaded into ClickHouse and cached in Redis.
      </p>
      <section>
        <h2>Category analytics</h2>
        <CategoryChart selected={category} onSelect={setCategory} />
      </section>
      <section>
        <h2>Campaigns</h2>
        <CampaignForm />
        <CampaignTable />
      </section>
    </main>
  );
}
