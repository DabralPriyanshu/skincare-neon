/**
 * Product descriptions are often pasted as one block: "Intro text. Benefits • Soothes … • Hydrates …".
 * Shows the intro as paragraphs and anything written with "•" as a real list, with the short phrase just
 * before the first bullet (e.g. "Benefits") as its heading. Text without bullets shows as written.
 */
export function ProductDescription({ text }: { text: string }) {
  const [before, ...rest] = text.split("•");
  const bullets = rest.map((b) => b.trim()).filter(Boolean);

  let intro = before.trim();
  let heading = "";
  if (bullets.length) {
    // "… excess sebum. Benefits" → intro "… excess sebum.", heading "Benefits"
    const match = intro.match(/^([\s\S]*[.!?:])\s+([^.!?:\n]{2,40})$/);
    if (match) {
      intro = match[1].trim();
      heading = match[2].trim();
    } else if (intro.length <= 40 && !/[.!?]$/.test(intro)) {
      heading = intro;
      intro = "";
    }
  }
  const paragraphs = intro.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <div className="pdp__desc">
      {paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      {bullets.length > 0 && (
        <>
          {heading && <h2 className="pdp__desc-head">{heading.replace(/:$/, "")}</h2>}
          <ul className="pdp__benefits">
            {bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
