import type { PhotologExtras } from "@/lib/api/types";
import type { Dictionary, DictionaryKey } from "@/lib/i18n/types";

type Translate = (key: DictionaryKey<Dictionary>, params?: Record<string, string | number>) => string;

export function PhotologRetroExtras({
  extras,
  t,
}: {
  extras: PhotologExtras | null | undefined;
  t: Translate;
}) {
  if (!extras) {
    return null;
  }
  const rows: { k: DictionaryKey<Dictionary>; v: string }[] = [];
  if (extras.title?.trim()) {
    rows.push({ k: "postExtras.title", v: extras.title.trim() });
  }
  if (extras.listening_to?.trim()) {
    rows.push({ k: "postExtras.listening", v: extras.listening_to.trim() });
  }
  if (extras.camera?.trim()) {
    rows.push({ k: "postExtras.camera", v: extras.camera.trim() });
  }
  if (extras.mood?.trim()) {
    rows.push({ k: "postExtras.mood", v: extras.mood.trim() });
  }
  if (extras.location?.trim()) {
    rows.push({ k: "postExtras.location", v: extras.location.trim() });
  }
  if (extras.dedicated_to?.trim()) {
    rows.push({ k: "postExtras.dedicated", v: extras.dedicated_to.trim() });
  }
  if (rows.length === 0) {
    return null;
  }
  return (
    <div className="mt-1.5 border border-[var(--retro-border)] bg-[#0a0a0a] px-2 py-1 text-[10px] text-[var(--retro-well-fg-muted)]">
      <table className="w-full border-collapse">
        <tbody>
          {rows.map((r) => (
            <tr key={r.k}>
              <th className="w-[7rem] py-0.5 pr-2 align-top text-left text-[9px] font-bold uppercase tracking-wide text-[var(--retro-well-fg)]">
                {t(r.k)}
              </th>
              <td className="py-0.5 align-top text-[var(--retro-well-fg-muted)]">{r.v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
