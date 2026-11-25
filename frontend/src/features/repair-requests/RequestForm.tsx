import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, Eye, FilePenLine, GitPullRequest, X } from 'lucide-react'
import { roads } from '../road-health/sampleRoads'
import { displayWindow, getSegment } from './fixtures'

interface Draft {
  road: string
  description: string
  agency: string
  start: string
  end: string
}

export function RequestForm({ onDismiss }: { onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const roadField = useRef<HTMLSelectElement>(null)
  const [preview, setPreview] = useState<Draft | null>(null)
  const [start, setStart] = useState('')

  useEffect(() => { dialog.current?.showModal() }, [])
  useEffect(() => {
    if (preview) heading.current?.focus()
    else roadField.current?.focus()
  }, [preview])

  function previewDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const value = (name: keyof Draft) => String(values.get(name) ?? '').trim()
    for (const name of ['description', 'agency'] as const) {
      if (!value(name)) {
        const field = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement
        field.setCustomValidity('Enter ' + (name === 'agency' ? 'an agency name.' : 'a work description.'))
        field.reportValidity()
        return
      }
    }
    setPreview({ road: value('road'), description: value('description'), agency: value('agency'), start, end: value('end') })
  }

  function close() { dialog.current?.close() }

  return <dialog ref={dialog} onClose={onDismiss} className="pr-dialog" aria-labelledby="pr-dialog-title" aria-describedby="pr-dialog-hint">
    <header className="pr-dialog-head">
      <span className="pr-dialog-icon">{preview ? <Eye size={20}/> : <FilePenLine size={20}/>}</span>
      <div><h2 id="pr-dialog-title" tabIndex={-1} ref={heading}>{preview ? 'Repair PR preview' : 'Create Repair PR'}</h2>
        <p id="pr-dialog-hint">Local draft · Static UI preview</p></div>
      <button type="button" onClick={close} className="pr-close" aria-label="Close dialog"><X size={18}/></button>
    </header>
    <form hidden={!!preview} onSubmit={previewDraft}>
      <div className="pr-form-fields">
        <label>Road segment<select ref={roadField} name="road" defaultValue="" required>
          <option value="" disabled>Choose a road segment</option>
          {roads.map(road => <option value={road.id} key={road.id}>{road.name} · {road.id}</option>)}
        </select></label>
        <label>Work description<textarea name="description" rows={3} required placeholder="Describe the repair and its location"
          onInput={e => e.currentTarget.setCustomValidity('')}/></label>
        <label>Agency<input name="agency" required placeholder="Enter the responsible agency"
          onInput={e => e.currentTarget.setCustomValidity('')}/></label>
        <div className="pr-date-fields">
          <label>Proposed start<input type="date" name="start" required value={start} onChange={e => setStart(e.target.value)}/></label>
          <label>Proposed end<input type="date" name="end" required min={start || undefined}/></label>
        </div>
      </div>
      <footer className="pr-dialog-footer"><button type="button" onClick={close} className="pr-secondary">Cancel</button>
        <button className="pr-primary" type="submit"><Eye size={15}/>Preview PR</button></footer>
    </form>
    {preview && <>
      <div className="pr-draft">
        <div className="pr-draft-segment"><GitPullRequest size={16}/>{getSegment(preview.road).name}<span>{preview.road}</span></div>
        <p>{preview.description}</p>
        <dl className="pr-properties">
          <div><dt>Agency</dt><dd>{preview.agency}</dd></div>
          <div><dt>Proposed window</dt><dd>{displayWindow(preview.start, preview.end)}</dd></div>
        </dl>
        <small>This draft is discarded when you close the preview.</small>
      </div>
      <footer className="pr-dialog-footer"><button className="pr-secondary" onClick={() => setPreview(null)}><ArrowLeft size={14}/>Edit draft</button>
        <button className="pr-primary" onClick={close}>Done</button></footer>
    </>}
  </dialog>
}
