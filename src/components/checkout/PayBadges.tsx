/** Names of the accepted payment methods (brand names, so never translated). */
const METHODS = ["TWINT", "Visa", "Mastercard", "Apple Pay", "Google Pay"];

export function PayBadges({ label }: { label: string }) {
  return (
    <ul className="paybadges" role="list" aria-label={label}>
      {METHODS.map((m) => (
        <li key={m}>{m}</li>
      ))}
    </ul>
  );
}
