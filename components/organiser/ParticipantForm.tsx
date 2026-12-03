"use client";

import { updateParticipant } from "@/app/organiser/actions";
import { ActionForm, Submit } from "@/components/organiser/forms";
import type { ParticipantRow } from "@/lib/data";
import { ROLES, ROLE_LABELS } from "@/lib/types";

export function ParticipantForm({ p }: { p: ParticipantRow }) {
  return (
    <ActionForm action={updateParticipant.bind(null, p.id)} className="o-form">
      <div className="o-grid">
        <label className="o-field o-span-2">
          <span>Name as printed</span>
          <input className="o-input" name="name" defaultValue={p.name} required />
        </label>
        <label className="o-field o-span-2">
          <span>Email</span>
          <input className="o-input" name="email" type="email" defaultValue={p.email} required />
        </label>
        <label className="o-field">
          <span>Role</span>
          <select className="o-select" name="role" defaultValue={p.role}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        <label className="o-field">
          <span>Award</span>
          <input className="o-input" name="award" defaultValue={p.award ?? ""} placeholder="e.g. 1st Place" />
        </label>
        <label className="o-check o-span-2">
          <input type="checkbox" name="checked_in" defaultChecked={p.checkedIn} />
          <span>
            <strong>Checked in</strong>
            <small>Attended the event.</small>
          </span>
        </label>
      </div>
      <div className="o-form-foot">
        <Submit>Save changes</Submit>
      </div>
    </ActionForm>
  );
}
