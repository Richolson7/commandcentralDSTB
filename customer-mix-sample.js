/* FICTIONAL names and figures for local verification only.
   These are not Driven customers. This file is loaded only on localhost
   when the page is opened with ?mix=sample. Do not put real customers here. */
(function (root, factory) {
  var rows = factory();
  if (typeof module === 'object' && module.exports) module.exports = rows;
  root.CUSTOMER_MIX_SAMPLE = rows;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function row(customer, ttm, last, ar, days, unassigned) {
    return {
      customer: customer,
      ttm_sales: ttm,
      last_order_date: last,
      open_ar: ar,
      days_past_due: days,
      unassigned: !!unassigned
    };
  }
  return [
    row('Red Cedar Mills', 280000, '2026-11-02', 42000, 46, false),
    row('Blue Heron Packaging', 120000, '2026-11-18', 0, 0, false),
    row('Copper Lantern Co.', 100000, '2026-10-30', 0, 0, false),
    row('Maple Street Supply', 80000, '2026-11-12', 0, 0, false),
    row('Pinecone Freight Lab', 70000, '2026-09-14', 8000, 0, false),
    row('Quartz Hollow Goods', 40000, '2026-08-02', 0, 0, false),
    row('Silver Birch Studio', 35000, '2026-11-20', 0, 0, false),
    row('Tin Whistle Crates', 18000, '2026-10-04', 0, 0, false),
    row('Velvet Acorn LLC', 18000, '2026-09-22', 0, 0, false),
    row('Westwind Sample Co.', 18000, '2026-07-16', 0, 0, false),
    row('Yellow Dock Cartons', 18000, '2026-11-01', 0, 0, false),
    row('Zephyr Sample Works', 18000, '2026-06-28', 0, 0, false),
    row('Applecore Boxes', 18000, '2026-08-19', 0, 0, false),
    row('Bramble Test Kitchen', 18000, '2026-05-30', 0, 0, false),
    row('Cinder Sample Plant', 18000, '2026-10-11', 0, 0, false),
    row('Driftwood Demo LLC', 18000, '2026-04-18', 0, 0, false),
    row('Elm Sample Partners', 18000, '2026-11-08', 0, 0, false),
    row('Gilded Sample Co.', 16000, '2026-07-01', 2100, 18, false),
    row('Fable Ridge Goods', 8000, '2026-03-12', 0, 0, false),
    row('Hearthstone Demo', 8000, '2026-09-02', 0, 0, false),
    row('Ivory Sample Depot', 8000, '2026-02-20', 0, 0, false),
    row('Juniper Test Works', 8000, '2026-08-08', 0, 0, false),
    row('Kite & Sample Co.', 8000, '2026-01-15', 0, 0, false),
    row('Lumen Demo Packaging', 8000, '2026-10-21', 0, 0, false),
    row('Moss & Sample LLC', 8000, '2026-06-06', 0, 0, false),
    row('Northstar Fictional Co.', 8000, '2026-11-25', 0, 0, false),
    row('Other / unassigned', 15000, '2026-06-15', 0, 0, true)
  ];
});
