export interface PrintableLineItem {
  label: string;
  detail?: string;
  value: string;
}

export interface BrandedPdfOptions {
  documentType: 'PROPOSAL' | 'CLIENT INVOICE' | 'EVENT P&L REPORT';
  title: string;
  subtitle?: string;
  agencyName?: string;
  logoUrl?: string | null;
  referenceNo?: string;
  status?: string;
  issuedTo?: string;
  summaryText?: string;
  rows: PrintableLineItem[];
  totalLabel?: string;
  totalValue?: string;
}

function escapeHtml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function openBrandedPdfPrint(opts: BrandedPdfOptions): void {
  const rowsHtml = opts.rows
    .map(
      (r) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;">
          <div style="font-weight:600;color:#0f172a;">${escapeHtml(r.label)}</div>
          ${r.detail ? `<div style="font-size:12px;color:#475569;margin-top:2px;">${escapeHtml(r.detail)}</div>` : ''}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:ui-monospace,monospace;font-weight:600;color:#0f172a;">
          ${escapeHtml(r.value)}
        </td>
      </tr>`,
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(opts.documentType)} — ${escapeHtml(opts.title)}</title>
  <style>
    @page { margin: 18mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #050D16; padding-bottom: 18px; margin-bottom: 24px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .badge { display: inline-block; background: #050D16; color: #CFAA7C; font-size: 11px; font-weight: 700; letter-spacing: 0.14em; padding: 5px 10px; border-radius: 6px; }
    .meta { text-align: right; font-size: 12px; color: #475569; line-height: 1.5; }
    .title { font-size: 24px; font-weight: 800; margin: 0 0 6px; color: #050D16; }
    .sub { font-size: 13px; color: #475569; margin: 0 0 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #475569; padding: 10px 12px; background: #f8fafc; border-bottom: 2px solid #cbd5e1; }
    .total-box { margin-top: 20px; display: flex; justify-content: flex-end; }
    .total-card { background: #050D16; color: #fff; padding: 14px 22px; border-radius: 10px; min-width: 240px; display: flex; justify-content: space-between; gap: 24px; align-items: center; }
    .footer { margin-top: 40px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      ${opts.logoUrl ? `<img src="${escapeHtml(opts.logoUrl)}" alt="Logo" style="width:44px;height:44px;border-radius:10px;object-fit:cover;border:1px solid #cbd5e1;" />` : ''}
      <div>
        <div style="font-weight:800;letter-spacing:0.16em;font-size:15px;color:#050D16;">${escapeHtml(opts.agencyName || 'EVNZARA')}</div>
        <div style="font-size:11px;color:#64748b;">Powered by EVNZARA EventOS</div>
      </div>
    </div>
    <div class="meta">
      <div class="badge">${escapeHtml(opts.documentType)}</div>
      ${opts.referenceNo ? `<div style="margin-top:6px;">Ref: <strong>${escapeHtml(opts.referenceNo)}</strong></div>` : ''}
      <div>Date: ${new Date().toLocaleDateString()}</div>
      ${opts.status ? `<div>Status: <strong>${escapeHtml(opts.status)}</strong></div>` : ''}
    </div>
  </div>

  <h1 class="title">${escapeHtml(opts.title)}</h1>
  ${opts.subtitle ? `<p class="sub">${escapeHtml(opts.subtitle)}</p>` : ''}
  ${opts.issuedTo ? `<p style="font-size:13px;margin:0 0 12px;"><strong>Prepared for:</strong> ${escapeHtml(opts.issuedTo)}</p>` : ''}
  ${opts.summaryText ? `<p style="font-size:13px;color:#334155;background:#f8fafc;padding:12px;border-radius:8px;border-left:3px solid #CFAA7C;">${escapeHtml(opts.summaryText)}</p>` : ''}

  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th style="text-align:right;">Amount / Value</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  ${
    opts.totalValue
      ? `<div class="total-box"><div class="total-card"><span style="font-size:12px;color:#CFAA7C;font-weight:700;">${escapeHtml(opts.totalLabel || 'TOTAL')}</span><span style="font-size:20px;font-weight:800;">${escapeHtml(opts.totalValue)}</span></div></div>`
      : ''
  }

  <div class="footer">
    <span>${escapeHtml(opts.agencyName || 'EVNZARA')} • Confidential Document</span>
    <span>Save as PDF via browser Print dialog</span>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=920,height=720');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  } else {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => iframe.remove(), 2000);
      }, 300);
    }
  }
}
