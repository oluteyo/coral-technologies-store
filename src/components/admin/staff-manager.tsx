"use client";

import { useState } from "react";
import { Copy } from "lucide-react";
import { createStaff, newPasswordLink, setStaffActive, setStaffRole } from "@/app/admin/actions/staff";
import { buttonClasses } from "@/components/ui/button";
import { isRole, ROLES, roleLabels, type Role } from "@/lib/auth/permissions";
import { Notice } from "./notice";
import { Badge, formatDate, inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";

type Member = { id: string; name: string; email: string; role: string; banned: boolean; createdAt: Date | string; hasPassword: boolean };

/** Shows a one-time link with copy and WhatsApp buttons. */
function LinkBox({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-lg border border-brand-blue/30 bg-brand-blue-soft p-3">
      <p className="break-all font-mono text-xs text-brand-navy">{link}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(link).catch(() => null);
            setCopied(true);
          }}
          className={buttonClasses("secondary", "md")}
        >
          <Copy className="size-4" aria-hidden="true" /> {copied ? "Copied" : "Copy link"}
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(`Your Coral Technologies admin account is ready. Set your password here (works once, for 48 hours): ${link}`)}`} target="_blank" rel="noopener noreferrer" className={buttonClasses("whatsapp", "md")}>
          Send on WhatsApp
        </a>
      </div>
      <p className="mt-2 text-xs text-ink-muted">Send it only to the person it&apos;s for. Anyone with this link can set the password.</p>
    </div>
  );
}

export function StaffManager({ members, meId }: { members: Member[]; meId: string }) {
  const create = useAction(createStaff);
  const errors = create.result && !create.result.ok ? create.result.fieldErrors ?? {} : {};
  const createdLink = create.result?.ok ? (create.result.data as { link?: string } | undefined)?.link : undefined;

  return (
    <div className="space-y-6">
      <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
        {members.map((m) => <MemberRow key={m.id} m={m} isMe={m.id === meId} />)}
      </ul>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-semibold text-brand-navy">Add a staff member</h2>
        <p className="text-sm text-ink-muted">They get a one-time link to choose their own password. You never see it.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            create.run(Object.fromEntries(new FormData(form)), (r) => r.ok && form.reset());
          }}
          className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto_auto]"
        >
          <div>
            <label htmlFor="staff-name" className={labelClass}>Name</label>
            <input id="staff-name" name="name" required className={`${inputClass} mt-1`} />
            {errors.name ? <p className="mt-1 text-xs text-brand-red">{errors.name}</p> : null}
          </div>
          <div>
            <label htmlFor="staff-email" className={labelClass}>Email (used to sign in)</label>
            <input id="staff-email" name="email" type="email" required className={`${inputClass} mt-1`} />
            {errors.email ? <p className="mt-1 text-xs text-brand-red">{errors.email}</p> : null}
          </div>
          <div>
            <label htmlFor="staff-role" className={labelClass}>Role</label>
            <select id="staff-role" name="role" defaultValue="staff" className={`${inputClass} mt-1`}>
              {[...ROLES].reverse().map((value) => (
                <option key={value} value={value}>{roleLabels[value].label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={create.pending} className={buttonClasses("primary", "md", "w-full")}>{create.pending ? "Creating…" : "Create account"}</button>
          </div>
        </form>
        <ul className="mt-3 space-y-0.5 text-xs text-ink-muted">
          {[...ROLES].reverse().map((value) => (
            <li key={value}><span className="font-semibold text-brand-navy">{roleLabels[value].label}:</span> {roleLabels[value].help}</li>
          ))}
        </ul>
        <div className="mt-3 space-y-3">
          <Notice result={create.result} />
          {createdLink ? <LinkBox link={createdLink} /> : null}
        </div>
      </section>
    </div>
  );
}

function MemberRow({ m, isMe }: { m: Member; isMe: boolean }) {
  const role = useAction(setStaffRole);
  const active = useAction(setStaffActive);
  const link = useAction(newPasswordLink);
  const newLink = link.result?.ok ? (link.result.data as { link?: string } | undefined)?.link : undefined;
  const r: Role = isRole(m.role) ? m.role : "staff";

  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-brand-navy">
            {m.name} {isMe ? <span className="text-sm font-normal text-ink-subtle">(you)</span> : null}
          </p>
          <p className="text-sm text-ink-muted">{m.email}</p>
          <p className="mt-1 flex flex-wrap gap-1">
            <Badge tone={r === "owner" ? "blue" : r === "product_manager" ? "amber" : "neutral"}>{roleLabels[r].label}</Badge>
            {m.banned ? <Badge tone="red">Turned off</Badge> : null}
            {!m.hasPassword && !m.banned ? <Badge tone="amber">Hasn&apos;t set a password</Badge> : null}
            <span className="text-xs text-ink-subtle">Added {formatDate(m.createdAt)}</span>
          </p>
        </div>
        {!isMe ? (
          <div className="flex flex-wrap gap-2">
            <label htmlFor={`role-${m.id}`} className="sr-only">Role for {m.name}</label>
            <select id={`role-${m.id}`} value={r} disabled={role.pending} onChange={(e) => role.run({ userId: m.id, role: e.target.value })} className={`${inputClass} w-auto`}>
              {[...ROLES].reverse().map((value) => (
                <option key={value} value={value}>{roleLabels[value].label}</option>
              ))}
            </select>
            {!m.banned ? (
              <button type="button" disabled={link.pending} onClick={() => link.run({ userId: m.id })} className={buttonClasses("secondary", "md")}>New password link</button>
            ) : null}
            <button
              type="button"
              disabled={active.pending}
              onClick={() => active.run({ userId: m.id, active: m.banned })}
              className={buttonClasses("secondary", "md", m.banned ? "" : "!text-brand-red")}
            >
              {m.banned ? "Turn on" : "Turn off"}
            </button>
          </div>
        ) : null}
      </div>
      <Notice result={role.result} />
      <Notice result={active.result} />
      <Notice result={link.result} />
      {newLink ? <LinkBox link={newLink} /> : null}
    </li>
  );
}
