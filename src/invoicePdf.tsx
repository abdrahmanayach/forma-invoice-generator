import { Document, Font, Page, Path, StyleSheet, Svg, Text, View, pdf } from '@react-pdf/renderer'
import regularFont from './assets/DejaVuSans.ttf?url'
import boldFont from './assets/DejaVuSans-Bold.ttf?url'
import { calculateTotals, formatDate, formatMoney, invoiceFilename, parseUnitPrice, type Invoice, type InvoiceItem, type Party } from './invoice'

Font.register({
  family: 'DejaVu Sans',
  fonts: [
    { src: regularFont },
    { src: boldFont, fontWeight: 700 },
  ],
})

const colors = {
  text: '#261a3a',
  muted: '#62566f',
  purple: '#6339cf',
  purpleDark: '#472395',
  tint: '#f0eafa',
  line: '#eae3f2',
}

const styles = StyleSheet.create({
  page: {
    fontFamily: 'DejaVu Sans', color: colors.text, fontSize: 9, lineHeight: 1.45,
    borderTop: `5pt solid ${colors.purple}`, padding: '36pt 38pt 50pt',
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingBottom: 21, borderBottom: `1pt solid ${colors.line}`, gap: 16,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  mark: { backgroundColor: colors.tint, borderRadius: 7, padding: 6 },
  brandName: { fontSize: 12, fontWeight: 700, flex: 1 },
  titleGroup: { textAlign: 'right', maxWidth: '50%' },
  title: { fontSize: 30, fontWeight: 700, lineHeight: 1.1, marginBottom: 5 },
  number: { color: colors.purpleDark, fontWeight: 700, textAlign: 'right' },
  billing: { flexDirection: 'row', gap: 16, marginTop: 20, marginBottom: 24 },
  party: { flex: 1, color: colors.muted },
  partyName: { color: colors.text, fontWeight: 700 },
  label: { fontSize: 8, fontWeight: 700, color: colors.muted, marginBottom: 4 },
  dates: { width: 90, textAlign: 'right', alignSelf: 'flex-start' },
  nextDate: { marginTop: 8 },
  tableHeader: {
    flexDirection: 'row', alignItems: 'center', minHeight: 27, borderRadius: 4,
    backgroundColor: colors.tint, color: colors.muted, fontWeight: 700, fontSize: 8, lineHeight: 1,
  },
  row: { flexDirection: 'row', borderBottom: `1pt solid ${colors.line}`, paddingVertical: 7 },
  description: { width: '44%', paddingLeft: 9, paddingRight: 5 },
  quantity: { width: '10%', textAlign: 'right', paddingHorizontal: 5 },
  moneyColumn: { width: '23%', textAlign: 'right', paddingRight: 9, paddingLeft: 3 },
  totals: { width: 201, alignSelf: 'flex-end', marginTop: 11 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', padding: '4pt 8pt', gap: 6 },
  totalDue: {
    marginTop: 4, paddingVertical: 9, borderRadius: 4, backgroundColor: colors.tint,
    color: colors.purpleDark, fontWeight: 700, alignItems: 'center',
  },
  totalText: { fontSize: 13 },
  notes: { marginTop: 20, paddingTop: 12, borderTop: `1pt solid ${colors.line}`, color: colors.muted },
  footer: { position: 'absolute', bottom: 22, right: 38, color: colors.muted, fontSize: 8 },
})

function PdfParty({ label, party }: { label: string; party: Party }) {
  return (
    <View style={styles.party}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.partyName}>{party.name.trim()}</Text>
      {party.address.trim() && <Text>{party.address.trim()}</Text>}
      {party.email.trim() && <Text>{party.email.trim()}</Text>}
    </View>
  )
}

function PdfTableHeader() {
  return (
    <View style={styles.tableHeader} minPresenceAhead={32} wrap={false}>
      <Text style={styles.description}>DESCRIPTION</Text>
      <Text style={styles.quantity}>QTY</Text>
      <Text style={styles.moneyColumn}>UNIT PRICE</Text>
      <Text style={styles.moneyColumn}>AMOUNT</Text>
    </View>
  )
}

function PdfLineItem({ item, amount, currency }: { item: InvoiceItem; amount: number; currency: Invoice['currency'] }) {
  return (
    <View style={styles.row} wrap={false}>
      <Text style={styles.description}>{item.description.trim()}</Text>
      <Text style={styles.quantity}>{item.quantity}</Text>
      <Text style={styles.moneyColumn}>{formatMoney(parseUnitPrice(item.price) ?? 0, currency)}</Text>
      <Text style={styles.moneyColumn}>{formatMoney(amount, currency)}</Text>
    </View>
  )
}

function InvoiceDocument({ invoice }: { invoice: Invoice }) {
  const totals = calculateTotals(invoice)
  const money = (amount: number) => formatMoney(amount, invoice.currency)
  const lastItemIndex = invoice.items.length - 1

  return (
    <Document title={`Invoice ${invoice.number.trim()}`} author={invoice.from.name.trim()} language="en">
      <Page size="A4" style={styles.page}>
        <View style={styles.header} wrap={false}>
          <View style={styles.brand}>
            <View style={styles.mark}>
              <Svg width={15} height={15} viewBox="0 0 24 24">
                <Path d="M12 6v12M7 9l10 6M7 15l10-6" stroke={colors.purple} strokeWidth={2.5} strokeLinecap="round" />
              </Svg>
            </View>
            <Text style={styles.brandName}>{invoice.from.name.trim()}</Text>
          </View>
          <View style={styles.titleGroup}>
            <Text style={styles.title}>Invoice</Text>
            <Text style={styles.number}>{invoice.number.trim()}</Text>
          </View>
        </View>

        <View style={styles.billing} wrap={false}>
          <PdfParty label="BILL FROM" party={invoice.from} />
          <PdfParty label="BILL TO" party={invoice.to} />
          <View style={styles.dates}>
            <Text style={styles.label}>ISSUE DATE</Text>
            <Text>{formatDate(invoice.issuedOn)}</Text>
            <Text style={[styles.label, styles.nextDate]}>DUE DATE</Text>
            <Text>{formatDate(invoice.dueOn)}</Text>
          </View>
        </View>

        <PdfTableHeader />
        {invoice.items.slice(0, lastItemIndex).map((item, index) => (
          <PdfLineItem key={item.id} item={item} amount={totals.lineAmounts[index]} currency={invoice.currency} />
        ))}

        <View wrap={false}>
          <PdfLineItem
            item={invoice.items[lastItemIndex]} amount={totals.lineAmounts[lastItemIndex]} currency={invoice.currency}
          />
          <View style={styles.totals}>
            <View style={styles.totalRow}>
              <Text>Subtotal</Text><Text>{money(totals.subtotal)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text>Tax ({totals.taxRate}%)</Text><Text>{money(totals.tax)}</Text>
            </View>
            <View style={[styles.totalRow, styles.totalDue]}>
              <Text style={styles.totalText}>Total due</Text>
              <Text style={styles.totalText}>{money(totals.total)}</Text>
            </View>
          </View>
          {invoice.notes.trim() && (
            <View style={styles.notes}>
              <Text style={styles.label}>NOTES</Text>
              <Text>{invoice.notes.trim()}</Text>
            </View>
          )}
        </View>

        <Text style={styles.footer} fixed>Invoice · {invoice.number.trim()}</Text>
      </Page>
    </Document>
  )
}

export async function downloadInvoice(invoice: Invoice): Promise<void> {
  const blob = await pdf(<InvoiceDocument invoice={invoice} />).toBlob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = invoiceFilename(invoice)
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
