/* eslint-disable @next/next/no-img-element */

// Muted, Christmas-leaning tones (cream text >= 4.5:1 on each) instead of one loud orange for everyone.
const TONES = ["#8f2f35", "#2f6b4f", "#7a5c20", "#3f4a78", "#6b3f5a", "#2f6a73"];

function toneFor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return TONES[h % TONES.length];
}

export function Avatar({
  name,
  url,
  size = 64,
}: {
  name: string;
  url: string | null;
  size?: number;
}) {
  const box = { width: size, height: size };
  if (url) {
    return (
      <img
        src={url}
        alt={name}
        loading="lazy"
        decoding="async"
        style={box}
        className="shrink-0 rounded-full border-2 border-white/25 object-cover"
      />
    );
  }
  return (
    <div
      style={{ ...box, fontSize: size * 0.42, background: toneFor(name) }}
      className="flex shrink-0 items-center justify-center rounded-full border-2 border-white/25 font-bold text-[#f4ece6]"
    >
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}
