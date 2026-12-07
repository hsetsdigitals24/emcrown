// Client island: switch between server-rendered account and team security panels.
"use client";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { HANDOVER_COPY as copy } from "@/config/handover";

type Tab = "account" | "team" | "permissions";

export default function SecurityTabs({ account, team, permissions }: {
  account: ReactNode; team: ReactNode; permissions?: ReactNode;
}) {
  const [selected, setSelected] = useState<Tab>("account");
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabList: Tab[] = permissions ? ["account", "team", "permissions"] : ["account", "team"];

  function moveTab(event: KeyboardEvent<HTMLDivElement>) {
    const current = tabList.indexOf(selected);
    const next = event.key === "ArrowRight" ? (current + 1) % tabList.length
      : event.key === "ArrowLeft" ? (current + tabList.length - 1) % tabList.length
      : event.key === "Home" ? 0
      : event.key === "End" ? tabList.length - 1
      : -1;
    if (next < 0) return;
    event.preventDefault();
    setSelected(tabList[next]);
    tabs.current[next]?.focus();
  }

  return (
    <div className="security-tabs">
      <div className="security-tab-list" role="tablist" aria-label={copy.tabs} onKeyDown={moveTab}>
        {tabList.map((tab, index) => {
          const active = selected === tab;
          return <button key={tab} ref={element => { tabs.current[index] = element; }} id={`security-tab-${tab}`}
            type="button" role="tab" aria-selected={active} aria-controls={`security-panel-${tab}`}
            tabIndex={active ? 0 : -1} onClick={() => setSelected(tab)}>
            {tab === "account" ? copy.personal : tab === "team" ? copy.team : copy.permissions}
          </button>;
        })}
      </div>
      <section id="security-panel-account" role="tabpanel" aria-labelledby="security-tab-account" tabIndex={0} hidden={selected !== "account"}>
        {account}
      </section>
      <section id="security-panel-team" role="tabpanel" aria-labelledby="security-tab-team" tabIndex={0} hidden={selected !== "team"}>
        {team}
      </section>
      {permissions && <section id="security-panel-permissions" role="tabpanel" aria-labelledby="security-tab-permissions"
        tabIndex={0} hidden={selected !== "permissions"}>{permissions}</section>}
    </div>
  );
}
