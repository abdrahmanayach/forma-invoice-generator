import { useEffect, useRef, useState } from 'react'
import { ArrowDown, Check, Download, HardDrive, RotateCcw, X } from 'lucide-react'
import { InvoiceEditor } from './components/InvoiceEditor'
import { InvoicePreview } from './components/InvoicePreview'
import { getExportIssue, loadInvoice, sampleInvoice, saveInvoice, type EditorTab } from './invoice'

type Notice = { message: string; kind: 'success' | 'error' }

export function App() {
  const [invoice, setInvoice] = useState(loadInvoice)
  const [tab, setTab] = useState<EditorTab>('details')
  const [saved, setSaved] = useState<boolean | null>(null)
  const [exporting, setExporting] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const resetDialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    setSaved(saveInvoice(invoice))
  }, [invoice])

  useEffect(() => {
    if (notice?.kind !== 'success') return
    const timer = window.setTimeout(() => setNotice(null), 4500)
    return () => window.clearTimeout(timer)
  }, [notice])

  function resetInvoice() {
    setInvoice(sampleInvoice)
    setTab('details')
    setNotice({ kind: 'success', message: 'Sample invoice restored.' })
    resetDialog.current?.close()
  }

  async function exportInvoice() {
    if (exporting) return

    const issue = getExportIssue(invoice)
    if (issue) {
      setTab(issue.tab)
      setNotice({ kind: 'error', message: issue.message })
      return
    }

    setExporting(true)
    setNotice(null)
    try {
      const { downloadInvoice } = await import('./invoicePdf')
      await downloadInvoice(invoice)
      setNotice({ kind: 'success', message: 'Your PDF is ready.' })
    } catch (error) {
      console.error('PDF export failed', error)
      setNotice({ kind: 'error', message: 'The PDF could not be generated. Please try again.' })
    } finally {
      setExporting(false)
    }
  }

  function jumpToPreview() {
    const heading = document.getElementById('preview-title')
    heading?.focus({ preventScroll: true })
    heading?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    })
  }

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner shell">
          <div className="brand">
            <img src={`${import.meta.env.BASE_URL}forma.svg`} width="36" height="36" alt="" />
            <span>Forma<span className="brand-dot">.</span></span>
          </div>
          <div className="save-status" role="status">
            <HardDrive aria-hidden="true" />
            {saved === null ? 'Saving draft…' : saved ? 'Draft saved locally' : 'Draft storage unavailable'}
          </div>
        </div>
      </header>

      <main className="shell">
        <div className="page-intro">
          <div>
            <h1>Invoice generator</h1>
            <p>Create a professional invoice and download it as a PDF.</p>
          </div>
          <div className="page-actions">
            <button type="button" className="button secondary" onClick={() => resetDialog.current?.showModal()}>
              <RotateCcw aria-hidden="true" /> Reset
            </button>
            <button
              type="button" className="button primary" aria-disabled={exporting}
              aria-busy={exporting} onClick={exportInvoice}
            >
              <Download aria-hidden="true" /> Download PDF
            </button>
            <span className="sr-only" role="status">{exporting ? 'Generating PDF…' : ''}</span>
          </div>
        </div>
        <button className="button jump-button" type="button" onClick={jumpToPreview}>
          View live preview <ArrowDown aria-hidden="true" />
        </button>

        <div className="workspace">
          <InvoiceEditor invoice={invoice} onChange={setInvoice} tab={tab} onTabChange={setTab} />
          <InvoicePreview invoice={invoice} />
        </div>
      </main>

      <dialog className="reset-dialog" ref={resetDialog} aria-labelledby="reset-title" aria-describedby="reset-description">
        <h2 id="reset-title">Restore the sample invoice?</h2>
        <p id="reset-description">This will replace your current draft with the original sample details.</p>
        <div className="dialog-actions">
          <button className="button secondary" type="button" autoFocus onClick={() => resetDialog.current?.close()}>Cancel</button>
          <button className="button primary" type="button" onClick={resetInvoice}>Restore sample</button>
        </div>
      </dialog>

      {notice && (
        <div className={`notice notice-${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>
          {notice.kind === 'success' && <Check aria-hidden="true" />}
          <span>{notice.message}</span>
          <button className="icon-button" aria-label="Dismiss message" type="button" onClick={() => setNotice(null)}>
            <X aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  )
}
