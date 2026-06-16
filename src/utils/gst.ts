export const computeGstTotals = (subTotal: number, taxPercent: number, sameState: boolean) => {
  const tax = +(subTotal * (taxPercent / 100)).toFixed(2);
  if (sameState) {
    const split = +(tax / 2).toFixed(2);
    return { cgst: split, sgst: split, igst: 0, tax };
  }
  return { cgst: 0, sgst: 0, igst: tax, tax };
};
