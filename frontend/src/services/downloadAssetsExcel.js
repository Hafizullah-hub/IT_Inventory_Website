import ExcelJS from 'exceljs';
import { AssetService } from './api';
import { ASSET_EXPORT_HEADERS, getAssetExportValues } from './assetExportFields';

const THUMBNAIL_WIDTH = 120;
const THUMBNAIL_HEIGHT = 90;

function getAssetThumbnailUrl(asset) {
  const primaryPhoto = asset.photos?.find((photo) => photo.isPrimary) || asset.photos?.[0];
  if (primaryPhoto?.thumbFileId) {
    return AssetService.getPhotoUrl(primaryPhoto.thumbFileId);
  }
  if (asset.imageId && asset.documentId) {
    return AssetService.getAssetImageUrl(asset.documentId, asset.imageId, 'thumbnail');
  }
  return null;
}

async function getJpegThumbnail(url, assetLabel) {
  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    throw new Error(`Could not download the photo for ${assetLabel}: ${error.message}`);
  }
  if (!response.ok) {
    throw new Error(`Could not download the photo for ${assetLabel} (HTTP ${response.status}).`);
  }

  const imageUrl = URL.createObjectURL(await response.blob());
  const image = new Image();
  image.src = imageUrl;
  const canvas = document.createElement('canvas');
  canvas.width = THUMBNAIL_WIDTH;
  canvas.height = THUMBNAIL_HEIGHT;

  try {
    await image.decode();
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not prepare an image for the Excel workbook.');

    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } catch (error) {
    throw new Error(`Could not prepare the photo for ${assetLabel}: ${error.message}`);
  } finally {
    URL.revokeObjectURL(imageUrl);
    canvas.width = 0;
    canvas.height = 0;
  }
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadAssetsExcel(rows, filenamePrefix) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'IT Inventory';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Assets');
  worksheet.columns = [
    { header: 'Photo', key: 'photo', width: 16 },
    ...ASSET_EXPORT_HEADERS.map((header, index) => ({
      header,
      key: `field${index}`,
      width: Math.min(30, Math.max(14, header.length + 2)),
    })),
  ];
  worksheet.views = [{ state: 'frozen', ySplit: 1 }];
  const headerRow = worksheet.getRow(1);
  headerRow.height = 24;
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1F4E78' },
  };
  headerRow.alignment = { vertical: 'middle' };

  const photoRows = rows.map((asset, index) => {
    const row = worksheet.addRow(['', ...getAssetExportValues(asset)]);
    const photoUrl = getAssetThumbnailUrl(asset);
    const assetLabel = asset.core_details?.asset_no || asset.documentId || `row ${index + 1}`;
    if (photoUrl) row.height = 64;
    else row.getCell(1).value = 'No photo';
    return { assetLabel, photoUrl, rowNumber: row.number };
  });

  for (let offset = 0; offset < photoRows.length; offset += 4) {
    const batch = photoRows.slice(offset, offset + 4);
    await Promise.all(batch.map(async ({ assetLabel, photoUrl, rowNumber }) => {
      if (!photoUrl) return;
      const base64 = await getJpegThumbnail(photoUrl, assetLabel);
      const imageId = workbook.addImage({ base64, extension: 'jpeg' });
      worksheet.addImage(imageId, {
        tl: { col: 0, row: rowNumber - 1 },
        ext: { width: 96, height: 72 },
      });
    }));
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const date = new Date().toISOString().slice(0, 10);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, `${filenamePrefix}_${rows.length}_Assets_${date}.xlsx`);
}
