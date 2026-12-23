import { slots } from "./readings";
export function reportRows(report, type) {
  return [
    ["Sweety glucose report", type],
    ["From", report.from.slice(0, 10)],
    ["To (exclusive)", report.to.slice(0, 10)],
    ["Total readings", report.total],
    ["Highest (mg/dl)", report.highest],
    ["Lowest (mg/dl)", report.lowest],
    ["Average (mg/dl)", report.average],
    [],
    ["Date", "Time slot", "Glucose (mg/dl)"],
    ...report.readings.map((row) => [
      row.readingDate.slice(0, 10),
      slots.find((slot) => slot.value === row.slot)?.label || row.slot,
      row.value,
    ]),
  ];
}
export async function exportReport(report, type) {
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  await writeExcelFile(reportRows(report, type)).toFile(
    `sweety-${type}-${report.from.slice(0, 10)}.xlsx`,
  );
}
