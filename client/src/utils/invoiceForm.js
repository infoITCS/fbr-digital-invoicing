import { createEmptyItem } from '../constants';

/**
 * Map a saved invoice into the invoice form.
 * Uses stored values only — does not invent FBR fields or recalculate tax.
 */
export function invoiceToForm(invoice) {
  if (!invoice) return null;

  const items = Array.isArray(invoice.items) ? invoice.items : [];

  return {
    invoiceType: invoice.invoiceType || 'Sale Invoice',
    invoiceDate: invoice.invoiceDate || '',
    scenarioId: invoice.scenarioId || '',
    invoiceRefNo: invoice.invoiceRefNo || '',
    sellerNTNCNIC: invoice.sellerNTNCNIC || '',
    sellerBusinessName: invoice.sellerBusinessName || '',
    sellerProvince: invoice.sellerProvince || '',
    sellerAddress: invoice.sellerAddress || '',
    buyerNTNCNIC: invoice.buyerNTNCNIC || '',
    buyerBusinessName: invoice.buyerBusinessName || '',
    buyerProvince: invoice.buyerProvince || '',
    buyerAddress: invoice.buyerAddress || '',
    buyerRegistrationType: invoice.buyerRegistrationType || 'Registered',
    items:
      items.length > 0
        ? items.map((item) => ({
            hsCode: item.hsCode ?? '',
            productDescription: item.productDescription ?? '',
            rate: item.rate ?? '',
            uoM: item.uoM ?? '',
            quantity: item.quantity ?? 0,
            unitPrice: item.unitPrice ?? 0,
            totalValues: item.totalValues ?? 0,
            valueSalesExcludingST: item.valueSalesExcludingST ?? 0,
            fixedNotifiedValueOrRetailPrice:
              item.fixedNotifiedValueOrRetailPrice ?? 0,
            salesTaxApplicable: item.salesTaxApplicable ?? 0,
            salesTaxWithheldAtSource: item.salesTaxWithheldAtSource ?? 0,
            extraTax: item.extraTax === undefined || item.extraTax === null ? '' : item.extraTax,
            furtherTax: item.furtherTax ?? 0,
            sroScheduleNo: item.sroScheduleNo ?? '',
            fedPayable: item.fedPayable ?? 0,
            discount: item.discount ?? 0,
            saleType: item.saleType ?? '',
            sroItemSerialNo: item.sroItemSerialNo ?? '',
          }))
        : [createEmptyItem()],
  };
}

/** Statuses that may still be opened in the edit form */
export function isInvoiceEditable(status) {
  return (
    status === 'draft' ||
    status === 'validated' ||
    status === 'validation_failed'
  );
}
