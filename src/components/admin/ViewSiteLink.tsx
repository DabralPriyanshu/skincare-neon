import Link from "next/link";

/** Top of the admin's left menu: back to the shop. Opens in the same tab, like any other menu link. */
export function ViewSiteLink() {
  return (
    <Link
      href="/"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        marginBottom: 16,
        padding: "8px 12px",
        border: "1px solid var(--theme-elevation-150)",
        borderRadius: 6,
        color: "var(--theme-text)",
        textDecoration: "none",
        fontSize: 13,
        fontWeight: 500,
      }}
    >
      <span aria-hidden="true">←</span> View website
    </Link>
  );
}
