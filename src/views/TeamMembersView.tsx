import { useState } from "react";
import { UserPlus, ShieldAlert, FileText } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { TeamMember } from "../types/workspace";

export default function TeamMembersView() {
  const { activeWorkspace, members, inviteMember, revokeMember, auditLogs } = useWorkspace();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamMember["role"]>("Member");
  const [cap, setCap] = useState("2500");

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    inviteMember(name.trim(), email.trim(), role, Number(cap) || 2000);
    setName("");
    setEmail("");
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <p className="text-[12px] font-bold uppercase tracking-[1.6px] text-[#5c32a6]">
          08 / TEAM MEMBERS & AUDIT LOGS
        </p>
        <h1 className="mt-1 font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-1px] text-[#20182d]">
          Access Control in {activeWorkspace.name}
        </h1>
        <p className="mt-1 max-w-[700px] text-[14px] text-[#534b60]">
          Team-managed keys are owned by the organisation. Members see usage attribution only, never
          the secret. Removing a member revokes access immediately while keeping org keys intact.
        </p>

        {activeWorkspace.type !== "personal" && (
          <form
            onSubmit={handleInvite}
            className="mt-5 grid grid-cols-1 gap-2.5 rounded-[18px] border border-[#e2dbee] bg-[#f9f8fc] p-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="rounded-full border border-[#e2dbee] bg-white px-3.5 py-2 text-[13px]"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="work@company.in"
              className="rounded-full border border-[#e2dbee] bg-white px-3.5 py-2 text-[13px]"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as TeamMember["role"])}
              className="rounded-full border border-[#e2dbee] bg-white px-3.5 py-2 text-[13px] font-semibold"
            >
              <option value="Admin">Admin</option>
              <option value="Member">Member</option>
              <option value="Viewer">Viewer</option>
            </select>
            <input
              type="number"
              value={cap}
              onChange={(e) => setCap(e.target.value)}
              placeholder="Member cap (₹)"
              className="rounded-full border border-[#e2dbee] bg-white px-3.5 py-2 text-[13px]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#5c32a6] px-4 py-2 text-[13px] font-bold text-white"
            >
              <UserPlus className="size-4" />
              Invite
            </button>
          </form>
        )}
      </section>

      {/* Members Table */}
      <section className="rounded-[24px] border border-[#e2dbee] bg-white p-6">
        <h2 className="text-[18px] font-bold text-[#20182d]">Workspace Members</h2>
        {members.length === 0 ? (
          <p className="mt-3 text-[13.5px] text-[#534b60]">
            Personal workspace — private to owner (Indrajeet Kumar). Switch to{" "}
            <strong>Product Research</strong> to manage organisation members & roles.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e2dbee] text-[11px] font-bold uppercase tracking-[1.3px] text-[#5c32a6]">
                  <th className="py-2 pr-4">Member</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Spend / Cap</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2dbee]/60">
                {members.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 pr-4">
                      <p className="font-bold text-[#20182d]">{m.name}</p>
                      <p className="text-[12px] text-[#534b60]">{m.email}</p>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-[#5c32a6]">{m.role}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          m.status === "Active"
                            ? "bg-emerald-50 text-emerald-700"
                            : m.status === "Invited"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[12.5px]">
                      ₹{m.monthlySpendInr.toFixed(0)} / ₹{m.memberCapInr}
                    </td>
                    <td className="py-3">
                      {m.role !== "Owner" && m.status !== "Revoked" ? (
                        <button
                          type="button"
                          onClick={() => revokeMember(m.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11.5px] font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <ShieldAlert className="size-3" />
                          Revoke Access
                        </button>
                      ) : (
                        <span className="text-[12px] text-[#534b60]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Audit Logs */}
      <section className="rounded-[24px] border border-[#e2dbee] bg-[#f0ebf8]/80 p-6">
        <div className="flex items-center gap-2 text-[#5c32a6]">
          <FileText className="size-5" />
          <h2 className="text-[18px] font-bold text-[#20182d]">
            Workspace Audit Logs ({activeWorkspace.name})
          </h2>
        </div>
        <div className="mt-4 space-y-2">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#e2dbee] bg-white px-4 py-2.5 text-[12.5px]"
            >
              <div>
                <span className="font-mono font-bold text-[#5c32a6]">{log.action}</span> ·{" "}
                <span className="font-semibold text-[#20182d]">{log.target}</span>
                <p className="font-mono text-[11px] text-[#534b60]">{log.metadata}</p>
              </div>
              <span className="text-[11.5px] text-[#534b60]">
                {log.actor} · {log.timestamp}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
