export type OutputFormat = "table" | "json";

type Row = Record<string, unknown>;

function asRow(value: unknown): Row {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { value };
  }
  return value as Row;
}

function display(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function renderTable(rows: Row[], columns: string[]): string {
  if (rows.length === 0) return "No results.";
  const widths = columns.map((column) =>
    Math.max(column.length, ...rows.map((row) => display(row[column]).length)),
  );
  const line = (values: string[]) =>
    values.map((value, index) => value.padEnd(widths[index] ?? value.length)).join("  ").trimEnd();
  const header = line(columns.map((column) => column.toUpperCase()));
  const separator = line(widths.map((width) => "-".repeat(width)));
  return [header, separator, ...rows.map((row) => line(columns.map((column) => display(row[column]))))].join(
    "\n",
  );
}

function renderSummary(row: Row, columns: string[]): string {
  const width = Math.max(...columns.map((column) => column.length));
  return columns.map((column) => `${column.padEnd(width)}: ${display(row[column])}`).join("\n");
}

export function render(data: unknown, format: OutputFormat, columns?: string[]): string {
  if (format === "json") return JSON.stringify(data, null, 2);

  if (Array.isArray(data)) {
    const rows = data.map(asRow);
    const selected = columns ?? Object.keys(rows[0] ?? {});
    return renderTable(rows, selected);
  }

  const row = asRow(data);
  return renderSummary(row, columns ?? Object.keys(row));
}
