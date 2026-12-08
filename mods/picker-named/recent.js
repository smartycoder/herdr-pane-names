// Recently active agents for Go To. Pure (no Herdr runtime), so recent.test.mjs runs it under node.
// Activity is the agent's `since` from agents(): when its reported state (working, blocked, done, idle)
// last changed, so an agent that started or finished work last comes first. Looking at a done agent
// does not move it, and neither does focusing an agent.

// The agents by latest activity, without the one you are on (current: its address) and without agents
// whose time is unknown (since null), at most n.
export function recentAgents(agents, current, n = 10) {
  if (!Array.isArray(agents)) return [];
  return agents
    .filter((a) => typeof a.since === "number" && a.address !== current)
    .sort((a, b) => b.since - a.since)
    .slice(0, n);
}

// How long ago since (epoch ms) was, short: "now", "4 min", "3 h", "2 d"; "" when unknown.
export function ago(since, now) {
  if (typeof since !== "number") return "";
  const min = Math.floor((now - since) / 60_000);
  if (min < 1) return "now";
  if (min < 60) return `${min} min`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} h`;
  return `${Math.floor(min / (24 * 60))} d`;
}

// A recent row's title: "space / tab / name", where name is the pane's name, else the terminal's title
// (for Claude Code, the session's name); with neither, just "space / tab".
export function recentTitle(agent, paneName) {
  const name = String(paneName ?? "").trim() || String(agent.title ?? "").trim();
  return [agent.space_name, agent.tab_name, name].filter(Boolean).join(" / ");
}
