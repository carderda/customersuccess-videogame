/** Place a hover/focus tooltip (.ev child) against the viewport, so a scrolling box (the ledger on a phone) never clips it. */
export function placeTip(e: { currentTarget: HTMLElement }) {
  const host = e.currentTarget;
  requestAnimationFrame(() => {
    const ev = host.querySelector<HTMLElement>(".ev");
    if (!ev) return;
    const r = host.getBoundingClientRect();
    ev.style.position = "fixed";
    ev.style.transform = "none";
    ev.style.right = "auto";
    const w = ev.offsetWidth, h = ev.offsetHeight;
    const left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8));
    const below = r.bottom + 6;
    ev.style.left = `${left}px`;
    ev.style.top = `${below + h > innerHeight - 8 ? Math.max(8, r.top - h - 6) : below}px`;
  });
}
