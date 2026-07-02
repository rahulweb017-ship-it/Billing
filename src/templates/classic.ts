type TemplateInput = {
  business: {
    name: string;
    gstin: string;
    address: string;
    mobile: string;
    tagline: string;
    bankName: string;
    bankAccount: string;
    ifsc: string;
    terms: string;
    jurisdiction: string;
  };
  customer: {
    name: string;
    address: string;
    gstin: string;
    state: string;
    stateCode: string;
  };
  invoice: {
    invoiceNo: string;
    invoiceDate: string;
    gstEnabled: boolean;
    transport: string;
    fromLocation: string;
    toLocation: string;
    subTotal: number;
    cgst: number;
    sgst: number;
    igst: number;
    grandTotal: number;
    amountInWords: string;
  };
  items: { sNo: number; particulars: string; hsnCode: string; qty: number; unit: string; rate: number; amount: number }[];
};

export const buildClassicInvoiceHtml = (data: TemplateInput) => {
  const gst = data.invoice.gstEnabled;
  const interState = data.invoice.igst > 0;
  const docTitle = gst ? 'Tax Invoice' : 'Invoice';

  const taxRows = gst
    ? interState
      ? `<tr><td>IGST</td><td>${data.invoice.igst.toFixed(2)}</td></tr>`
      : `<tr><td>CGST</td><td>${data.invoice.cgst.toFixed(2)}</td></tr>
         <tr><td>SGST</td><td>${data.invoice.sgst.toFixed(2)}</td></tr>`
    : '';

  return `
<html><head><meta charset="utf-8" />
<style>
body { font-family: "Times New Roman", serif; font-size: 11px; color: #111; padding: 16px; }
.box { border: 1px solid #202020; }
.center { text-align: center; }
table { width: 100%; border-collapse: collapse; }
th, td { border: 1px solid #202020; padding: 4px; }
.no-border td { border: 0; }
.title { font-size: 22px; font-weight: bold; letter-spacing: 1px; }
.subtitle { font-size: 12px; font-weight: bold; letter-spacing: 1px; }
.small { font-size: 10px; }
</style></head><body>
<div class="box">
<div class="center" style="padding:6px;">
  <div class="title">${data.business.name}</div>
  <div>${data.business.address}</div>
  <div>${gst ? `GSTIN: ${data.business.gstin} | ` : ''}Mobile: ${data.business.mobile}</div>
  <div class="small">${data.business.tagline}</div>
</div>
<div class="center subtitle" style="border-top:1px solid #202020; border-bottom:1px solid #202020; padding:3px;">${docTitle}</div>
<table class="no-border"><tr><td><b>${docTitle} No:</b> ${data.invoice.invoiceNo}</td><td><b>Date:</b> ${data.invoice.invoiceDate}</td></tr></table>
<table><tr><td><b>M/S:</b> ${data.customer.name}<br/>${data.customer.address}<br/>${gst ? `GSTIN: ${data.customer.gstin}<br/>` : ''}State: ${data.customer.state} (${data.customer.stateCode})</td><td><b>Transport:</b> ${data.invoice.transport}<br/><b>From:</b> ${data.invoice.fromLocation}<br/><b>To:</b> ${data.invoice.toLocation}</td></tr></table>
<table>
<tr><th>S.No</th><th>Particulars</th>${gst ? '<th>HSN</th>' : ''}<th>Qty</th><th>Unit</th><th>Rate</th><th>Amount</th></tr>
${data.items
    .map(
      (item) =>
        `<tr><td>${item.sNo}</td><td>${item.particulars}</td>${gst ? `<td>${item.hsnCode}</td>` : ''}<td>${item.qty}</td><td>${item.unit}</td><td>${item.rate.toFixed(2)}</td><td>${item.amount.toFixed(2)}</td></tr>`
    )
    .join('')}
</table>
<table><tr><td style="width:65%"><b>Amount in words:</b> Rs. ${data.invoice.amountInWords} Only<br/><br/><b>Bank:</b> ${data.business.bankName}<br/><b>A/C:</b> ${data.business.bankAccount}<br/><b>IFSC:</b> ${data.business.ifsc}</td><td style="width:35%">
<table>
<tr><td>Total</td><td>${data.invoice.subTotal.toFixed(2)}</td></tr>
${taxRows}
<tr><td><b>Grand Total</b></td><td><b>${data.invoice.grandTotal.toFixed(2)}</b></td></tr>
</table></td></tr></table>
<table><tr><td>${data.business.terms.replace(/\n/g, '<br/>')}<br/>${data.business.jurisdiction}</td><td class="center">For ${data.business.name}<br/><br/><br/>Authorized Signatory</td></tr></table>
</div>
</body></html>
`;
};
