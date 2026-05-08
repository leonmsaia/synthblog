/**
 * 88×31 “button” strip — early personal-site era.
 */
export function RetroProfileStamps({ urls }: { urls: string[] }) {
  if (urls.length === 0) {
    return null;
  }
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1 border border-[var(--retro-border-light)] bg-[var(--retro-panel-bg)] p-1">
      {urls.map((src) => (
        // eslint-disable-next-line @next/next/no-img-element -- user-supplied badge URL (https only server-side)
        <img
          key={src}
          src={src}
          alt=""
          width={88}
          height={31}
          className="h-[31px] w-[88px] border border-[var(--retro-border)] bg-black object-cover [border-radius:0]"
          loading="lazy"
        />
      ))}
    </div>
  );
}
