import { Asterisk, Eye, Files } from 'lucide-react'
import { calculateTotals, formatDate, formatMoney, parseUnitPrice, type Invoice, type Party } from '../invoice'

function BillingParty({ label, party }: { label: string; party: Party }) {
  return (
    <div>
      <h4 className="paper-label">{label}</h4>
      <p className="party-name">{party.name.trim() || '—'}</p>
      {party.address.trim() && <p className="party-address">{party.address.trim()}</p>}
      {party.email.trim() && <p>{party.email.trim()}</p>}
    </div>
  )
}

export function InvoicePreview({ invoice }: { invoice: Invoice }) {
  const totals = calculateTotals(invoice)
  const money = (cents: number) => formatMoney(cents, invoice.currency)

  return (
    <section className="preview panel" aria-labelledby="preview-title">
      <div className="preview-header">
        <div className="preview-heading">
          <Eye aria-hidden="true" />
          <h2 id="preview-title" tabIndex={-1}>Live preview</h2>
        </div>
        <span className="paper-size"><Files aria-hidden="true" /> A4</span>
      </div>
      <div className="preview-canvas">
        <article className="invoice-paper" aria-labelledby="paper-title">
          <div className="paper-heading">
            <div className="paper-brand">
              <span className="paper-mark"><Asterisk aria-hidden="true" /></span>
              <span>{invoice.from.name.trim() || 'Your business'}</span>
            </div>
            <div className="paper-title-wrap">
              <h3 id="paper-title">Invoice</h3>
              <p>{invoice.number.trim() || '—'}</p>
            </div>
          </div>

          <div className="billing">
            <BillingParty label="Bill from" party={invoice.from} />
            <BillingParty label="Bill to" party={invoice.to} />
            <dl className="invoice-dates">
              <div>
                <dt className="paper-label">Issue date</dt>
                <dd>{formatDate(invoice.issuedOn)}</dd>
              </div>
              <div>
                <dt className="paper-label">Due date</dt>
                <dd>{formatDate(invoice.dueOn)}</dd>
              </div>
            </dl>
          </div>

          <table className="invoice-table">
            <caption className="sr-only">Invoice line items in {invoice.currency}</caption>
            <thead>
              <tr>
                <th scope="col">Description</th>
                <th scope="col">Qty</th>
                <th scope="col">Unit price</th>
                <th scope="col">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, index) => {
                const price = parseUnitPrice(item.price)
                return (
                  <tr key={item.id}>
                    <td>{item.description.trim() || 'Untitled item'}</td>
                    <td>{item.quantity || '—'}</td>
                    <td>{price === null ? '—' : money(price)}</td>
                    <td>{money(totals.lineAmounts[index])}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          <dl className="invoice-totals">
            <div>
              <dt>Subtotal</dt>
              <dd>{money(totals.subtotal)}</dd>
            </div>
            <div>
              <dt>Tax ({totals.taxRate}%)</dt>
              <dd>{money(totals.tax)}</dd>
            </div>
            <div className="total-due">
              <dt>Total due</dt>
              <dd>{money(totals.total)}</dd>
            </div>
          </dl>

          {invoice.notes.trim() && (
            <section className="paper-notes">
              <h4 className="paper-label">Notes</h4>
              <p>{invoice.notes.trim()}</p>
            </section>
          )}
        </article>
      </div>
    </section>
  )
}
