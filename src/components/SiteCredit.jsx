/**
 * The credit line at the foot of every layout. Layouts wrap it in their
 * own <footer>, so it stays one element and never nests a footer inside
 * another. `tone="dark"` is for teal or photo backgrounds.
 */
// The "© <year> Ministry of Finance" claim is left out until the
// Ministry formally owns the application; add it back here when it does.
export default function SiteCredit({ className = "", tone = "light" }) {
  const muted = tone === "dark" ? "text-white/80" : "text-slate-600";
  const strong = tone === "dark" ? "text-white" : "text-slate-800";

  return (
    <p className={`text-center text-xs leading-5 ${muted} ${className}`}>
      Developed and managed by <span className={`font-semibold ${strong}`}>PFMSD – SSU</span>
    </p>
  );
}
