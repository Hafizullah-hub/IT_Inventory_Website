export const ASSET_EXPORT_HEADERS = [
  'Document ID', 'Asset No', 'Serial Number', 'Asset Type', 'Manufacturer', 'Model',
  'Computer Name', 'Active Directory Status', 'Storage Box Location', 'Assigned User',
  'Department', 'Company', 'Physical Location', 'Last Used Date', 'Processor', 'RAM',
  'Storage Drive', 'Additional Hardware', 'OS Name', 'OS Architecture', 'OS Product Key',
  'Microsoft Office Version', 'Office License Key', 'Antivirus Name', 'Antivirus Product Key',
  'Antivirus Start Date', 'Antivirus Expiry Date', 'Antivirus Last Update',
  'Other Installed Software', 'Supplier / Vendor', 'CAPEX Number', 'Purchase Order No',
  'Purchase Order Date', 'Invoice Number', 'Purchase Amount (RM)', 'Warranty Status',
  'Primary Remark', 'Secondary Remark', 'Physical File Sequence',
];

export function getAssetExportValues(asset) {
  return [
    asset.documentId, asset.core_details?.asset_no, asset.core_details?.serial,
    asset.core_details?.type, asset.core_details?.manufacturer, asset.core_details?.model,
    asset.core_details?.comp_name, asset.core_details?.ad, asset.core_details?.box_locate,
    asset.assignment?.user, asset.assignment?.dept, asset.assignment?.company,
    asset.assignment?.location, asset.assignment?.last_use, asset.hardware?.processor,
    asset.hardware?.ram, asset.hardware?.hardisk, asset.hardware?.additional_hardware,
    asset.software?.os?.name, asset.software?.os?.bit, asset.software?.os?.product_key,
    asset.software?.office?.version, asset.software?.office?.licence_key,
    asset.software?.antivirus?.name, asset.software?.antivirus?.product_key,
    asset.software?.antivirus?.start_date, asset.software?.antivirus?.expiry_date,
    asset.software?.antivirus?.last_update, asset.software?.other_app,
    asset.procurement?.supplier, asset.procurement?.capex_no, asset.procurement?.po_no,
    asset.procurement?.po_date, asset.procurement?.invoice_no,
    asset.procurement?.amount ?? 0, asset.procurement?.warranty,
    asset.metadata?.remark1, asset.metadata?.remark2, asset.metadata?.file_seq,
  ];
}
