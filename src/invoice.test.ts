import { describe, expect, it } from 'vitest'
import { calculateTotals, formatDate, getExportIssue, invoiceFilename, sampleInvoice } from './invoice'

describe('invoice totals', () => {
  it('calculates the sample and rounds tax to the nearest cent', () => {
    expect(calculateTotals(sampleInvoice)).toEqual({
      lineAmounts: [120_000, 45_000, 25_000],
      subtotal: 190_000,
      tax: 16_150,
      total: 206_150,
      taxRate: 8.5,
    })
  })

  it('rounds a fractional quantity before applying tax', () => {
    const invoice = {
      ...sampleInvoice,
      items: [{ id: 'partial', description: 'Time', quantity: '0.5', price: '0.05' }],
      tax: '50',
    }
    expect(calculateTotals(invoice)).toMatchObject({ subtotal: 3, tax: 2, total: 5 })
  })

  it('keeps incomplete inputs editable and catches invalid values before export', () => {
    const invoice = {
      ...sampleInvoice,
      items: [{ id: 'partial', description: 'Time', quantity: '-2', price: '3.50' }],
    }
    expect(calculateTotals(invoice).total).toBe(0)
    expect(getExportIssue(invoice)?.tab).toBe('items')
    expect(getExportIssue({ ...sampleInvoice, tax: '100.01' })?.tab).toBe('items')
    expect(getExportIssue({ ...sampleInvoice, tax: '', dueOn: '' })).toBeNull()
  })
})

describe('invoice details', () => {
  it('formats dates independently of the local time zone and rejects nonexistent dates', () => {
    expect(formatDate('2025-06-12')).toBe('Jun 12, 2025')
    expect(formatDate('2025-02-29')).toBe('—')
    expect(getExportIssue({ ...sampleInvoice, dueOn: '2025-06-11' })?.tab).toBe('details')
  })

  it('uses the invoice number to name the downloaded PDF', () => {
    expect(invoiceFilename(sampleInvoice)).toBe('INV-2025-001.pdf')
    expect(invoiceFilename({ ...sampleInvoice, number: ' 42 / 2025 ' })).toBe('invoice-42-2025.pdf')
  })
})
