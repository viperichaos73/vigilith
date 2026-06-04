export interface DesktopSecurityNote {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
}

export const desktopSecurityNotes: readonly DesktopSecurityNote[] = [
  {
    id: "placeholder-only",
    title: "Placeholder runtime",
    detail:
      "No Electron, Tauri, operating-system, sensor, or action runtime is connected.",
  },
  {
    id: "synthetic-state",
    title: "Synthetic state only",
    detail:
      "Development views must use explicit mock data and must not imply real observation.",
  },
  {
    id: "policy-before-action",
    title: "Policy remains mandatory",
    detail:
      "Future UI intents are proposals only and must pass policy evaluation before execution.",
  },
  {
    id: "no-external-data",
    title: "No external data flow",
    detail:
      "The placeholder does not persist sensitive context or transmit data.",
  },
];
