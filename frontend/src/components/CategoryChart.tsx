import { useQuery } from "@tanstack/react-query";
import { api } from "../api";

interface Props {
  selected: string | null;
  onSelect: (category: string | null) => void;
}

export function CategoryChart({ selected, onSelect }: Props) {
  const categories = useQuery({ queryKey: ["categories"], queryFn: api.categories });

  if (categories.isPending) return <p>Loading analytics…</p>;
  if (categories.isError) return <p role="alert">Could not load analytics: {categories.error.message}</p>;

  const max = Math.max(...categories.data.map((c) => c.reviews));
  return (
    <div>
      <ul className="bars">
        {categories.data.map((c) => (
          <li key={c.category}>
            <button
              type="button"
              aria-pressed={selected === c.category}
              onClick={() => onSelect(selected === c.category ? null : c.category)}
            >
              <span className="label">{c.category.replace(/_/g, " ")}</span>
              <span className="bar" style={{ width: `${(c.reviews / max) * 100}%` }} />
              <span className="value">
                {c.reviews.toLocaleString()} reviews · {c.avg_rating.toFixed(2)}★ ·{" "}
                {(c.verified_share * 100).toFixed(0)}% verified
              </span>
            </button>
          </li>
        ))}
      </ul>
      {selected && <DailyTrend category={selected} />}
    </div>
  );
}

function DailyTrend({ category }: { category: string }) {
  const daily = useQuery({ queryKey: ["daily", category], queryFn: () => api.daily(category) });
  if (daily.isPending) return <p>Loading trend…</p>;
  if (daily.isError) return <p role="alert">Could not load trend: {daily.error.message}</p>;

  const w = 600;
  const h = 120;
  const max = Math.max(...daily.data.map((d) => d.reviews), 1);
  const step = w / Math.max(daily.data.length - 1, 1);
  const points = daily.data.map((d, i) => `${i * step},${h - (d.reviews / max) * h}`).join(" ");
  return (
    <figure>
      <figcaption>Daily reviews – {category.replace(/_/g, " ")}</figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Daily reviews for ${category}`}>
        <polyline points={points} fill="none" stroke="#0d5c63" strokeWidth="2" />
      </svg>
    </figure>
  );
}
