import { apiUrl } from "./client";
import type { ExportFormat, ExportScope } from "./types";

/**
 * Address of the export file (RF10). The browser downloads it directly through a link, so
 * the file never has to pass through JavaScript memory.
 */
export function exportUrl(scaleId: number, format: ExportFormat, scope: ExportScope): string {
  return apiUrl(`/scales/${scaleId}/export`, { format, scope });
}
