const escapeCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
const escapeCell = (value) => String(value ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");

export function toCsv(rows) {
  const head = ["Prompt", "Result", "Seconds", "Quality", "Notes", "Error", "Job ID"];
  const body = rows.map((r) => [r.prompt, r.status, r.seconds, r.quality, r.note, r.error, r.jobId]);
  return [head, ...body].map((line) => line.map(escapeCsv).join(",")).join("\n");
}

// A Markdown table you can paste straight into the report.
export function toMarkdown(rows) {
  const lines = ["| # | Prompt | Result | Time (s) | Quality | Notes |", "|---|---|---|---|---|---|"];
  rows.forEach((r, i) => {
    const result = r.error ? `${r.status} (${escapeCell(r.error)})` : r.status;
    lines.push(
      `| ${i + 1} | ${escapeCell(r.prompt)} | ${result} | ${r.seconds ?? ""} | ${escapeCell(r.quality)} | ${escapeCell(r.note)} |`
    );
  });
  return lines.join("\n");
}

export function download(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
