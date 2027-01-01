/** Covers drawn in CSS, so they cost nothing to load. The names are saved with the note. */
export const patterns: Record<string, string> = {
  sun: "radial-gradient(circle at 78% 110%, #ffe24a 0 22%, #ffc53d 22.2% 34%, #ff9d5c 34.2% 47%, transparent 47.2%), #f9e9d2",
  dusk: "radial-gradient(circle at 24% 100%, #ffd76a 0 13%, transparent 13.2%), linear-gradient(#2f2a5e, #b5527a 62%, #f29667)",
  hills: "radial-gradient(ellipse 60% 90% at 18% 118%, #1f5a4b 0 99%, transparent), radial-gradient(ellipse 70% 100% at 76% 122%, #2f7d63 0 99%, transparent), radial-gradient(ellipse 80% 95% at 46% 112%, #6fb08c 0 99%, transparent), #dcefe2",
  tide: "repeating-radial-gradient(circle at 100% 130%, #2c63c9 0 26px, #3f7be0 26px 52px, #6ea0ee 52px 78px)",
  grid: "linear-gradient(#0000 31px, #17181a1f 31px) 0 0/32px 32px, linear-gradient(90deg, #0000 31px, #17181a1f 31px) 0 0/32px 32px, #ffe24a",
  ink: "repeating-linear-gradient(118deg, #17181a 0 18px, #26282c 18px 36px)",
};
export const coverStyle = (cover: string) => {
  const name = cover.startsWith("pattern:") ? cover.slice(8) : null;
  return name ? { background: patterns[name] ?? patterns.grid } : { backgroundImage: `url(${JSON.stringify(cover)})`, backgroundSize: "cover", backgroundPosition: "center" };
};
