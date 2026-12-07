// Server component: practical visit facts; hours always come from the practice record.
import FeatureIcon from "@/components/home/FeatureIcon";
import type { HeroContent } from "@/types/home";

function hoursFact(label: string, hours: string) {
  // "Monday–Friday · 9:00 AM–5:00 PM" reads as a large time with the days beneath it.
  const [days, time] = hours.split(" · ");
  return { id: "fact-hours", icon: "clock" as const, label, value: (time ?? days).replaceAll(":00", ""), note: time ? days : "" };
}

export default function HeroFacts({ content, hours }: { content: HeroContent; hours?: string }) {
  const facts = content.facts.map((fact, index) => ({ ...fact, field: `hero.facts.${index}` }));
  const items = hours ? [...facts, { ...hoursFact(content.hoursLabel, hours), field: undefined }] : facts;
  return <dl className="home-hero-facts">{items.map(({ id, icon, label, value, note, field }) => <div key={id}>
    <FeatureIcon kind={icon} />
    <dt data-cms-field={field ? `${field}.label` : "hero.hoursLabel"}>{label}</dt>
    <dd><strong data-cms-field={field && `${field}.value`}>{value}</strong>{note && <span data-cms-field={field && `${field}.note`}>{note}</span>}</dd>
  </div>)}</dl>;
}
