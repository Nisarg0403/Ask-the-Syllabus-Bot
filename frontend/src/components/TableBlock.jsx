import React from "react";
import InlineRenderer from "./InlineRenderer";

export default function TableBlock({ headers, rows, onCitationClick }) {
  if (!headers || headers.length === 0) return null;

  return (
    <div className="my-5 w-full overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left border-collapse text-sm min-w-[500px]">
          
          {/* Table Header */}
          <thead>
            <tr className="bg-surface-container text-on-surface border-b border-border">
              {headers.map((header, idx) => (
                <th
                  key={idx}
                  className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-on-surface border-r last:border-r-0 border-border/60"
                >
                  <InlineRenderer text={header} onCitationClick={onCitationClick} />
                </th>
              ))}
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-border/40">
            {rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className="even:bg-surface-container/30 hover:bg-surface-variant/40 transition-colors"
              >
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className="px-4 py-3 text-[14px] text-on-surface font-sans border-r last:border-r-0 border-border/40 leading-relaxed"
                  >
                    <InlineRenderer text={cell} onCitationClick={onCitationClick} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>

        </table>
      </div>
    </div>
  );
}
