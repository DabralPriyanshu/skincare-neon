"use client";

import { useAddresses } from "@payloadcms/plugin-ecommerce/client/react";
import { useState } from "react";

import { AddressFields, AddressText, readAddress } from "@/components/checkout/AddressFields";
import { useI18n } from "@/i18n/client";
import { useAuth } from "@/providers/Auth";
import { useBagUI } from "@/providers/BagUI";

import { PasswordField, TextField } from "./Fields";
import { useAuthForm } from "./useAuthForm";

export function AccountDetailsForm() {
  const { t } = useI18n();
  const { user, updateAccount } = useAuth();
  const { notify } = useBagUI();
  const { form, fields, error, busy } = useAuthForm(
    async ({ name, email, password }) => {
      await updateAccount({ name: name.trim(), email, ...(password ? { password } : {}) });
      notify(t.account.detailsSaved);
    },
    ["email", "optionalPassword"],
  );

  if (!user) return null;

  return (
    <form key={user.updatedAt} className="auth-form" {...form}>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <TextField name="name" label={t.auth.name} autoComplete="name" defaultValue={user.name ?? ""} error={fields.name} />
      <TextField name="email" label={t.auth.email} type="email" autoComplete="email" required defaultValue={user.email} error={fields.email} />
      <details className="pw">
        <summary>{t.account.changePassword}</summary>
        <PasswordField name="password" label={t.auth.newPassword} autoComplete="new-password" help={t.auth.passwordHelp} error={fields.password} />
        <PasswordField name="passwordConfirm" label={t.auth.confirmNewPassword} autoComplete="new-password" error={fields.passwordConfirm} />
      </details>
      <button className="btn btn--primary" type="submit" disabled={busy}>
        {busy ? t.common.saving : t.account.saveChanges}
      </button>
    </form>
  );
}

export function AddressBook() {
  const { t } = useI18n();
  const { addresses, createAddress, updateAddress } = useAddresses();
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent<HTMLFormElement>, id?: number) => {
    e.preventDefault();
    setBusy(true);
    const data = readAddress(e.currentTarget);
    try {
      if (id) await updateAddress(id, data);
      else await createAddress(data);
      setEditing(null);
      setError(null);
    } catch {
      setError(t.account.addressFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="address-book">
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {(addresses ?? []).length === 0 && editing !== "new" && <p className="muted">{t.account.noAddresses}</p>}
      <ul className="address-book__list" role="list">
        {(addresses ?? []).map((a) => (
          <li key={a.id} className="panel">
            {editing === String(a.id) ? (
              <form onSubmit={(e) => save(e, a.id)}>
                <AddressFields initial={a} />
                <div className="notice__actions">
                  <button className="btn btn--primary" disabled={busy}>
                    {t.common.save}
                  </button>
                  <button className="btn btn--ghost" type="button" onClick={() => setEditing(null)}>
                    {t.common.cancel}
                  </button>
                </div>
              </form>
            ) : (
              <div className="address-row">
                <AddressText address={a} />
                <button className="btn btn--ghost" type="button" onClick={() => setEditing(String(a.id))}>
                  {t.common.edit}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {editing === "new" ? (
        <form className="panel" onSubmit={(e) => save(e)}>
          <h2 className="panel__title">{t.account.newAddress}</h2>
          <AddressFields />
          <div className="notice__actions">
            <button className="btn btn--primary" disabled={busy}>
              {t.account.saveAddress}
            </button>
            <button className="btn btn--ghost" type="button" onClick={() => setEditing(null)}>
              {t.common.cancel}
            </button>
          </div>
        </form>
      ) : (
        <button className="btn btn--ghost" type="button" onClick={() => setEditing("new")}>
          {t.account.addAddress}
        </button>
      )}
    </div>
  );
}
