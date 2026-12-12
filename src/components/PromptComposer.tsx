import { ArrowUp, Paperclip, Square, X } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import css from './PromptComposer.module.css'

const PLACEHOLDER =
  'Describe your software idea... e.g., Build ClinicSync, an offline-first patient queue app for rural clinics with SQLite sync.'

interface Props {
  onSubmit: (text: string) => void
  busy?: boolean
  onStop?: () => void
  autoFocus?: boolean
  size?: 'lg' | 'md'
  initial?: string
  inputRef?: React.RefObject<HTMLTextAreaElement | null>
  /** Puts text in the box from outside, e.g. "Request UI Revision". Change n to apply it again. */
  seed?: { text: string; n: number }
}

/** Figma: "Elevated Interactive Prompt Composer". Enter sends, Shift+Enter adds a line. */
export default function PromptComposer({ onSubmit, busy, onStop, autoFocus, size = 'lg', initial = '', inputRef, seed }: Props) {
  const [text, setText] = useState(initial)
  useEffect(() => {
    if (seed) setText(seed.text)
  }, [seed])
  const [files, setFiles] = useState<{ name: string; content: string }[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const ready = text.trim().length > 0 && !busy

  function submit() {
    if (!ready) return
    const attached = files.map((f) => `\n\n--- ${f.name} ---\n${f.content}`).join('')
    onSubmit(text.trim() + attached)
    setText('')
    setFiles([])
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  async function attach(list: FileList | null) {
    if (!list) return
    const read = await Promise.all(
      [...list].slice(0, 5).map(async (f) => ({ name: f.name, content: (await f.text()).slice(0, 20_000) })),
    )
    setFiles((prev) => [...prev, ...read])
  }

  return (
    <form
      className={`${css.box} ${size === 'md' ? css.md : ''}`}
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <textarea
        ref={inputRef}
        className={css.input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKey}
        placeholder={PLACEHOLDER}
        aria-label="Describe what to build"
        autoFocus={autoFocus}
        rows={3}
      />
      {files.length > 0 && (
        <div className={css.files}>
          {files.map((f, i) => (
            <span key={i} className={css.file}>
              {f.name}
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}>
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className={css.bar}>
        <button type="button" className={css.clip} aria-label="Attach a file" onClick={() => fileRef.current?.click()}>
          <Paperclip size={size === 'md' ? 22 : 20} strokeWidth={1.6} />
        </button>
        <input
          ref={fileRef}
          type="file"
          multiple
          hidden
          accept=".txt,.md,.json,.ts,.tsx,.js,.jsx,.py,.sql,.csv,.html,.css,.yml,.yaml"
          onChange={(e) => {
            attach(e.target.files)
            e.target.value = ''
          }}
        />
        {busy && onStop ? (
          <button type="button" className={`${css.send} ${css.on}`} aria-label="Stop" onClick={onStop}>
            <Square size={12} fill="currentColor" />
          </button>
        ) : (
          <button type="submit" className={`${css.send} ${ready ? css.on : ''}`} aria-label="Send" disabled={!ready}>
            <ArrowUp size={18} strokeWidth={1.6} />
          </button>
        )}
      </div>
    </form>
  )
}
