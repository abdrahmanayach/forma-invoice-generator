import { useId, useRef, type KeyboardEvent } from 'react'
import {
  Building2, ChevronDown, ClipboardList, FileText, List, Plus, Trash2, UserRound,
} from 'lucide-react'
import {
  currencies, currencyNames, maxItems, type EditorTab, type Invoice, type InvoiceItem, type Party,
} from '../invoice'

interface InvoiceEditorProps {
  invoice: Invoice
  onChange: (update: (invoice: Invoice) => Invoice) => void
  tab: EditorTab
  onTabChange: (tab: EditorTab) => void
}

const tabs = [
  { id: 'details', label: 'Details', icon: FileText },
  { id: 'items', label: 'Items & tax', icon: List },
] as const

interface PartyFieldsProps {
  side: 'from' | 'to'
  party: Party
  onChange: (part: Partial<Party>) => void
}

function PartyFields({ side, party, onChange }: PartyFieldsProps) {
  const addressId = useId()
  const Icon = side === 'from' ? Building2 : UserRound
  const heading = side === 'from' ? 'Bill from' : 'Bill to'

  return (
    <section className="editor-section party-fields" aria-label={heading}>
      <h3 className="section-title"><Icon aria-hidden="true" /> {heading}</h3>
      <div className="field-grid">
        <label className="field">
          Company or name
          <input
            value={party.name} maxLength={100} autoComplete="off"
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </label>
        <label className="field">
          Email
          <input
            type="email" value={party.email} maxLength={120} autoComplete="off"
            onChange={(event) => onChange({ email: event.target.value })}
          />
        </label>
      </div>
      <div className="field">
        <label htmlFor={addressId}>Address</label>
        <textarea
          id={addressId} value={party.address} rows={2} maxLength={300} autoComplete="off"
          onChange={(event) => onChange({ address: event.target.value })}
        />
      </div>
    </section>
  )
}

function LineItemFields({
  item, index, removable, onChange, onRemove,
}: {
  item: InvoiceItem
  index: number
  removable: boolean
  onChange: (part: Partial<Omit<InvoiceItem, 'id'>>) => void
  onRemove: () => void
}) {
  return (
    <fieldset className="item-fields">
      <legend className="sr-only">Item {index + 1}</legend>
      <div className="item-heading">
        <span>Item {index + 1}</span>
        <button
          className="icon-button" type="button" aria-label={`Remove item ${index + 1}`}
          disabled={!removable} onClick={onRemove}
        >
          <Trash2 aria-hidden="true" />
        </button>
      </div>
      <label className="field">
        Description
        <input
          value={item.description} placeholder="Service or product" maxLength={160}
          onChange={(event) => onChange({ description: event.target.value })}
        />
      </label>
      <div className="field-grid">
        <label className="field">
          Quantity
          <input
            value={item.quantity} inputMode="decimal" maxLength={7}
            onChange={(event) => onChange({ quantity: event.target.value })}
          />
        </label>
        <label className="field">
          Unit price
          <input
            value={item.price} inputMode="decimal" maxLength={9}
            onChange={(event) => onChange({ price: event.target.value })}
          />
        </label>
      </div>
    </fieldset>
  )
}

export function InvoiceEditor({ invoice, onChange, tab, onTabChange }: InvoiceEditorProps) {
  const groupId = useId()
  const tabList = useRef<HTMLDivElement>(null)

  function selectTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = tabs.length - 1
    const nextIndex = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + last) % tabs.length,
      Home: 0,
      End: last,
    }[event.key]
    if (nextIndex === undefined) return

    event.preventDefault()
    onTabChange(tabs[nextIndex].id)
    tabList.current?.querySelectorAll('button')[nextIndex]?.focus()
  }

  function updateFields(part: Partial<Invoice>) {
    onChange((current) => ({ ...current, ...part }))
  }

  function updateParty(side: 'from' | 'to', part: Partial<Party>) {
    onChange((current) => ({ ...current, [side]: { ...current[side], ...part } }))
  }

  function addItem() {
    const item = { id: crypto.randomUUID(), description: '', quantity: '1', price: '' }
    onChange((current) => current.items.length < maxItems
      ? { ...current, items: [...current.items, item] }
      : current)
  }

  function updateItem(id: string, part: Partial<Omit<InvoiceItem, 'id'>>) {
    onChange((current) => ({
      ...current,
      items: current.items.map((item) => item.id === id ? { ...item, ...part } : item),
    }))
  }

  function removeItem(id: string) {
    onChange((current) => current.items.length > 1
      ? { ...current, items: current.items.filter((item) => item.id !== id) }
      : current)
  }

  return (
    <section className="editor panel" aria-labelledby="editor-title">
      <div className="editor-header">
        <h2 id="editor-title">Edit invoice</h2>
        <div className="tabs" role="tablist" aria-label="Invoice editor" ref={tabList}>
          {tabs.map(({ id, label, icon: Icon }, index) => (
            <button
              key={id} id={`${groupId}-tab-${id}`} type="button" role="tab"
              tabIndex={tab === id ? 0 : -1} aria-selected={tab === id}
              aria-controls={`${groupId}-panel-${id}`}
              onClick={() => onTabChange(id)} onKeyDown={(event) => selectTab(event, index)}
            >
              <Icon aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </div>
      <div id={`${groupId}-panel-details`} role="tabpanel" aria-labelledby={`${groupId}-tab-details`} hidden={tab !== 'details'}>
        <section className="editor-section" aria-labelledby="invoice-details">
          <h3 className="section-title" id="invoice-details"><ClipboardList aria-hidden="true" /> Invoice details</h3>
          <div className="field-grid">
            <label className="field">
              Invoice number
              <input
                value={invoice.number} maxLength={40}
                onChange={(event) => updateFields({ number: event.target.value })}
              />
            </label>
            <label className="field">
              Currency
              <span className="select-field">
                <select
                  value={invoice.currency}
                  onChange={(event) => updateFields({ currency: event.target.value as Invoice['currency'] })}
                >
                  {currencies.map((code) => <option key={code} value={code}>{code} — {currencyNames[code]}</option>)}
                </select>
                <ChevronDown aria-hidden="true" />
              </span>
            </label>
            <label className="field">
              Issue date
              <input
                type="date" value={invoice.issuedOn} min="1900-01-01" max="9999-12-31"
                onChange={(event) => updateFields({ issuedOn: event.target.value })}
              />
            </label>
            <label className="field">
              Due date
              <input
                type="date" value={invoice.dueOn} min={invoice.issuedOn || '1900-01-01'} max="9999-12-31"
                onChange={(event) => updateFields({ dueOn: event.target.value })}
              />
            </label>
          </div>
        </section>
        <PartyFields side="from" party={invoice.from} onChange={(part) => updateParty('from', part)} />
        <PartyFields side="to" party={invoice.to} onChange={(part) => updateParty('to', part)} />
      </div>
      <div id={`${groupId}-panel-items`} role="tabpanel" aria-labelledby={`${groupId}-tab-items`} hidden={tab !== 'items'}>
        <section className="editor-section" aria-labelledby="line-items">
          <h3 className="section-title" id="line-items"><List aria-hidden="true" /> Line items</h3>
          <div className="item-list">
            {invoice.items.map((item, index) => (
              <LineItemFields
                key={item.id} item={item} index={index} removable={invoice.items.length > 1}
                onChange={(part) => updateItem(item.id, part)} onRemove={() => removeItem(item.id)}
              />
            ))}
          </div>
          <button type="button" className="button add-item" onClick={addItem} disabled={invoice.items.length >= maxItems}>
            <Plus aria-hidden="true" /> Add item
          </button>
          {invoice.items.length >= maxItems && <p className="field-help">An invoice can contain up to {maxItems} items.</p>}
        </section>
        <section className="editor-section" aria-labelledby="tax-notes">
          <h3 className="section-title" id="tax-notes"><ClipboardList aria-hidden="true" /> Tax & notes</h3>
          <label className="field">
            Tax rate (%)
            <input value={invoice.tax} inputMode="decimal" maxLength={6} onChange={(event) => updateFields({ tax: event.target.value })} />
          </label>
          <div className="field">
            <label htmlFor={`${groupId}-notes`}>Notes</label>
            <textarea
              id={`${groupId}-notes`} rows={3} value={invoice.notes} maxLength={600}
              onChange={(event) => updateFields({ notes: event.target.value })}
            />
          </div>
        </section>
      </div>
    </section>
  )
}
