/* eslint-disable @next/next/no-img-element */
export function Avatar({
  name,
  url,
  size = 64,
}: {
  name: string;
  url: string | null;
  size?: number;
}) {
  const style = { width: size, height: size, fontSize: size * 0.4 };
  if (url) {
    return <img src={url} alt={name} style={style} className="shrink-0 rounded-full border-[3px] border-white object-cover shadow-[0_3px_0_rgba(0,0,0,0.55)]" />;
  }
  return (
    <div
      style={style}
      className="flex shrink-0 items-center justify-center rounded-full border-[3px] border-white bg-sb-orange font-display font-black italic text-sb-black shadow-[0_3px_0_rgba(0,0,0,0.55)]"
    >
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}
