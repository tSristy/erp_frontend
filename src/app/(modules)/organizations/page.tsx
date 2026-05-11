import { Building2, Plus, Search } from "lucide-react";

const starterOrganizations = [
  {
    name: "Head Office",
    code: "ORG-001",
    status: "Active",
    description: "Primary organization profile for shared administration.",
  },
  {
    name: "Distribution Unit",
    code: "ORG-002",
    status: "Draft",
    description: "Starter entry for branch-level inventory and operations.",
  },
];

export default function OrganizationsPage() {
  return (
    <div className="p-8">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Organizations</h1>
          <p className="text-sm text-text-secondary">
            Starter workspace for managing company profiles, branches, and organizational metadata.
          </p>
        </div>

        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent-blue px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-accent-blue/20 transition-all hover:bg-blue-700">
          <Plus size={18} />
          Add Organization
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border-dim bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-border-dim bg-bg-surface/30 p-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full max-w-sm">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              size={16}
            />
            <input
              type="text"
              placeholder="Search organizations..."
              className="w-full rounded-lg border border-border-dim bg-white py-2 pl-10 pr-4 text-sm outline-none transition-all focus:border-accent-blue"
            />
          </div>

          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Starter Page
          </span>
        </div>

        <div className="grid gap-4 p-6 md:grid-cols-2">
          {starterOrganizations.map((organization) => (
            <div
              key={organization.code}
              className="rounded-2xl border border-border-dim bg-bg-card p-5"
            >
              <div className="mb-4 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-blue/10 text-accent-blue">
                    <Building2 size={20} />
                  </div>
                  <div>
                    <h2 className="font-semibold text-text-primary">{organization.name}</h2>
                    <p className="text-xs text-text-secondary">{organization.code}</p>
                  </div>
                </div>

                <span className="rounded-md border border-border-dim bg-bg-surface px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  {organization.status}
                </span>
              </div>

              <p className="text-sm text-text-secondary">{organization.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
