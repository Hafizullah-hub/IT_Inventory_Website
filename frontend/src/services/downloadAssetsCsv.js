import { ASSET_EXPORT_HEADERS, getAssetExportValues } from './assetExportFields';

export function downloadAssetsCsv(rows, hasActiveFilter) {
  const escapeCsv = (value) => {
    if (value === null || value === undefined) return '""';
    return `"${String(value).replace(/"/g, '""')}"`;
  };

  const csvLines = [
    ASSET_EXPORT_HEADERS.map(escapeCsv).join(','),
    ...rows.map((asset) => getAssetExportValues(asset).map(escapeCsv).join(',')),
  ];

  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute(
    'download',
    hasActiveFilter
      ? `IT_Inventory_Filtered_${rows.length}_Assets_${dateStr}.csv`
      : `IT_Inventory_Full_${rows.length}_Assets_${dateStr}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
