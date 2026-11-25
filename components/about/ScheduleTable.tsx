import type { Dictionary } from "@/lib/i18n";

type Schedule = Dictionary["about"]["schedule"];

const stickyDay = "max-md:sticky max-md:left-0 max-md:z-10 w-[7.5rem] min-w-[7.5rem]";
const stickyTime = "max-md:sticky max-md:left-[7.5rem] max-md:z-10 w-[8.5rem] min-w-[8.5rem]";
const cell = "px-4 py-4 align-top";

/**
 * Haftalık ders programı: gerçek <table>, gün başına bir <tbody> (th scope="rowgroup").
 * Mobilde yatay kaydırma, gün + saat sütunları yapışkan. Bu sitenin dersi bordo kenarlı.
 */
export function ScheduleTable({ schedule }: { schedule: Schedule }) {
  const { headers, rows, caption, highlightCode } = schedule;
  const days = rows.reduce<{ day: string; rows: typeof rows }[]>((groups, row) => {
    const last = groups.at(-1);
    if (last && last.day === row.day) last.rows.push(row);
    else groups.push({ day: row.day, rows: [row] });
    return groups;
  }, []);

  return (
    <div
      role="region"
      aria-labelledby="ders-programi-tablo"
      tabIndex={0}
      className="overflow-x-auto border border-seam -outline-offset-2"
    >
      <table className="w-full min-w-[60rem] border-collapse text-left">
        <caption id="ders-programi-tablo" className="type-timecode border-b border-seam px-4 py-4 text-left text-cream-muted">
          {caption}
        </caption>
        <thead>
          <tr className="border-b border-seam">
            {[headers.day, headers.time, headers.code, headers.course, headers.room, headers.instructor].map((label, i) => (
              <th
                key={label}
                scope="col"
                className={`type-timecode bg-velvet px-4 py-4 font-medium text-cream-muted ${i === 0 ? stickyDay : i === 1 ? stickyTime : ""}`}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        {days.map((group, g) => {
          const bg = g % 2 === 0 ? "bg-velvet" : "bg-wine";
          return (
            <tbody key={group.day} className={`border-b border-seam last:border-b-0 ${bg}`}>
              {group.rows.map((row, r) => {
                const highlight = row.code === highlightCode;
                const [start, end] = row.time.split("–");
                return (
                  <tr key={`${row.code}-${row.time}`} className={r > 0 ? "border-t border-seam/60" : ""}>
                    {r === 0 && (
                      <th
                        scope="rowgroup"
                        rowSpan={group.rows.length}
                        className={`${cell} ${stickyDay} ${bg} font-display text-lg font-semibold [font-stretch:87.5%]`}
                      >
                        {group.day}
                      </th>
                    )}
                    <td
                      className={`${cell} ${stickyTime} ${bg} type-timecode pt-5 whitespace-nowrap text-cream ${
                        highlight ? "shadow-[inset_3px_0_0_var(--color-bordo)]" : ""
                      }`}
                    >
                        <time dateTime={start}>{start}</time>–<time dateTime={end}>{end}</time>
                    </td>
                    <td className={`${cell} type-timecode pt-5 whitespace-nowrap ${highlight ? "text-cream" : "text-cream-muted"}`}>
                      {row.code}
                    </td>
                    <td className={`${cell} ${highlight ? "font-semibold text-cream" : "text-cream"}`}>{row.course}</td>
                    <td className={`${cell} text-cream-muted`}>{row.room}</td>
                    <td className={`${cell} text-cream-muted`}>{row.instructor}</td>
                  </tr>
                );
              })}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}
