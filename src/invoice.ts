import { z } from 'zod'

export const currencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'] as const
export const currencyNames: Record<Currency, string> = {
  USD: 'US Dollar',
  EUR: 'Euro',
  GBP: 'British Pound',
  CAD: 'Canadian Dollar',
  AUD: 'Australian Dollar',
}

const partySchema = z.object({
  name: z.string(),
  email: z.string(),
  address: z.string(),
})

const itemSchema = z.object({
  id: z.string(),
  description: z.string(),
  quantity: z.string(),
  price: z.string(),
})

export const maxItems = 100

const invoiceSchema = z.object({
  number: z.string(),
  issuedOn: z.string(),
  dueOn: z.string(),
  currency: z.enum(currencies),
  from: partySchema,
  to: partySchema,
  items: z.array(itemSchema).min(1).max(maxItems).refine(
    (items) => new Set(items.map((item) => item.id)).size === items.length,
  ),
  tax: z.string(),
  notes: z.string(),
})

export type Invoice = z.infer<typeof invoiceSchema>
export type Currency = Invoice['currency']
export type Party = Invoice['from']
export type InvoiceItem = Invoice['items'][number]
export type EditorTab = 'details' | 'items'

export const sampleInvoice: Invoice = {
  number: 'INV-2025-001',
  issuedOn: '2025-06-12',
  dueOn: '2025-06-26',
  currency: 'USD',
  from: {
    name: 'Northstar Studio',
    email: 'hello@northstar.studio',
    address: '123 Market Street\nSan Francisco, CA 94103',
  },
  to: {
    name: 'Cedar & Co.',
    email: 'billing@cedarco.com',
    address: '58 Hudson Avenue\nBrooklyn, NY 11201',
  },
  items: [
    { id: 'sample-1', description: 'Brand identity design', quantity: '1', price: '1200.00' },
    { id: 'sample-2', description: 'Social media templates', quantity: '3', price: '150.00' },
    { id: 'sample-3', description: 'Design consultation', quantity: '2', price: '125.00' },
  ],
  tax: '8.5',
  notes: 'Thank you for your business! Payment is due within 14 days.',
}

const storageKey = 'forma-invoice:draft:v1'

export function loadInvoice(): Invoice {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === null) return sampleInvoice
    const result = invoiceSchema.safeParse(JSON.parse(saved))
    if (result.success) return result.data
  } catch {
    // The editor still works if storage is unavailable.
  }
  return sampleInvoice
}

export function saveInvoice(invoice: Invoice): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(invoice))
    return true
  } catch {
    return false
  }
}

export const limits = { quantity: 9_999.99, price: 999_999.99, tax: 100 }

function decimalUnits(value: string, maximum: number): number | null {
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) return null

  const [whole, fraction = ''] = value.split('.')
  const units = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return units <= Math.round(maximum * 100) ? units : null
}

export function parseUnitPrice(value: string): number | null {
  return decimalUnits(value, limits.price)
}

function roundedProduct(left: number, right: number, divisor: bigint): number {
  const product = BigInt(left) * BigInt(right)
  return Number((product + divisor / 2n) / divisor)
}

export function calculateTotals(invoice: Invoice) {
  const lineAmounts = invoice.items.map((item) => roundedProduct(
    decimalUnits(item.quantity, limits.quantity) ?? 0,
    parseUnitPrice(item.price) ?? 0,
    100n,
  ))
  const subtotal = lineAmounts.reduce((sum, amount) => sum + amount, 0)
  const taxRate = decimalUnits(invoice.tax, limits.tax) ?? 0
  const tax = roundedProduct(subtotal, taxRate, 10_000n)

  return { lineAmounts, subtotal, tax, total: subtotal + tax, taxRate: taxRate / 100 }
}

const moneyFormatters = Object.fromEntries(currencies.map((currency) => [
  currency, new Intl.NumberFormat('en-US', { style: 'currency', currency }),
])) as Record<Currency, Intl.NumberFormat>

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
})

export function formatMoney(cents: number, currency: Currency): string {
  return moneyFormatters[currency].format(cents / 100)
}

function parseDate(date: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null

  const value = new Date(date + 'T00:00:00Z')
  return Number.isNaN(value.getTime()) || value.toISOString().slice(0, 10) !== date ? null : value
}

export function formatDate(date: string): string {
  const value = parseDate(date)
  return value ? dateFormatter.format(value) : '—'
}

export function getExportIssue(invoice: Invoice): { tab: EditorTab; message: string } | null {
  if (!invoice.number.trim() || !invoice.from.name.trim() || !invoice.to.name.trim()) {
    return { tab: 'details', message: 'Enter an invoice number and both billing names.' }
  }
  if (!parseDate(invoice.issuedOn) || (invoice.dueOn && !parseDate(invoice.dueOn))) {
    return { tab: 'details', message: 'Enter a valid issue date and due date.' }
  }
  if (invoice.dueOn && invoice.dueOn < invoice.issuedOn) {
    return { tab: 'details', message: 'The due date must be on or after the issue date.' }
  }
  const invalidItem = invoice.items.findIndex((item) => (
    !item.description.trim()
    || !decimalUnits(item.quantity, limits.quantity)
    || parseUnitPrice(item.price) === null
  ))
  if (invalidItem !== -1) {
    return { tab: 'items', message: `Check the description, quantity, and unit price for item ${invalidItem + 1}.` }
  }
  if (invoice.tax && decimalUnits(invoice.tax, limits.tax) === null) {
    return { tab: 'items', message: 'Enter a tax rate from 0 to 100 with up to two decimal places.' }
  }
  return null
}

export function invoiceFilename(invoice: Invoice): string {
  const slug = invoice.number.trim().replace(/[^\p{L}\p{N}-]+/gu, '-').replace(/^-+|-+$/g, '')
  if (slug.toLowerCase().startsWith('inv-')) return `${slug}.pdf`
  return slug ? `invoice-${slug}.pdf` : 'invoice.pdf'
}
