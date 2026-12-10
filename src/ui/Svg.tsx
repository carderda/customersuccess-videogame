/** Renders SVG markup made by art.ts (our own data only, text escaped there). */
export function Svg({ html, className, inline }: { html: string; className?: string; inline?: boolean }) {
  return inline ? <span className={className} dangerouslySetInnerHTML={{ __html: html }} /> : <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
