"use client";

import { useState, type InputHTMLAttributes } from "react";

import { EyeIcon, EyeOffIcon } from "@/components/Icons";
import { useI18n } from "@/i18n/client";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id"> & {
  name: string;
  label: string;
  error?: string;
  help?: string;
};

function Messages({ name, error, help }: Pick<Props, "name" | "error" | "help">) {
  return (
    <>
      {help && !error && (
        <p id={`${name}-help`} className="field__help">
          {help}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="field__error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

const describe = ({ name, error, help }: Pick<Props, "name" | "error" | "help">) =>
  error ? `${name}-error` : help ? `${name}-help` : undefined;

export function TextField({ name, label, error, help, ...input }: Props) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        className="field__input"
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={describe({ name, error, help })}
        {...input}
      />
      <Messages name={name} error={error} help={help} />
    </div>
  );
}

/** Password input with an eye button that shows or hides what was typed. */
export function PasswordField({ name, label, error, help, ...input }: Props) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="field__password">
        <input
          className="field__input"
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={describe({ name, error, help })}
          {...input}
        />
        <button
          type="button"
          className="field__eye"
          aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
          aria-pressed={visible}
          aria-controls={name}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
      <Messages name={name} error={error} help={help} />
    </div>
  );
}
