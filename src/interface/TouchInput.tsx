import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Keyboard, KeyboardOff, ChevronLeft, ChevronRight, Delete } from 'lucide-react'
import { editInput, insertAt } from '../logic/formula'

const preference = 'provas.tecladoVirtual'
export function hasTouch() {
  return !!navigator.maxTouchPoints || matchMedia('(any-pointer: coarse)').matches
}
export function useTouchKeyboard() {
  const [enabled, setEnabled] = useState<boolean | null>(() => {
    if (!hasTouch()) return null
    try {
      return sessionStorage.getItem(preference) === 'on'
    } catch {
      return false
    }
  })
  function update(value: boolean) {
    setEnabled(value)
    try {
      sessionStorage.setItem(preference, value ? 'on' : 'off')
    } catch {
      // Leitores de HTML podem impedir o uso de sessionStorage. O editor conserva a escolha.
    }
  }
  return [enabled, update] as const
}
type Field = HTMLTextAreaElement
// Um pedido ao navegador é complementar. No iPad, o gesto e o foco nativo
// precisam acontecer juntos, inclusive depois de dispensar pelo próprio sistema.
export function requestKeyboard(action: 'show' | 'hide') {
  const keyboard = (
    navigator as Navigator & {
      virtualKeyboard?: { show(): void; hide(): void }
    }
  ).virtualKeyboard
  try {
    keyboard?.[action]()
  } catch {
    // O leitor pode recusar o pedido. Não interromper a mudança de foco.
  }
}
export function focusKeepingRange(t: Field, renew = false) {
  const { selectionStart, selectionEnd, selectionDirection } = t
  if (renew) t.blur()
  t.focus({ preventScroll: true })
  position(t, selectionStart, selectionEnd, selectionDirection === 'backward')
}
type Motion = 'left' | 'right' | 'back' | 'delete' | 'home' | 'end'
type Apply = (text: string, caret: number) => void
// O intervalo continua pertencendo à fórmula, mesmo com o foco em outro controle.
export function position(field: Field, start: number, end = start, backwards = false) {
  field.setSelectionRange(start, end, backwards ? 'backward' : 'forward')
  field.dispatchEvent(new Event('provas-cursor'))
}
function erase(t: Field, a: number, b: number, apply: Apply) {
  if (a === b) return
  const { text, caret } = editInput(t.value.slice(0, a) + t.value.slice(b), a, t.value)
  apply(text, caret)
}
export function move(t: Field, motion: Motion, apply: Apply, extend = false) {
  const a = t.selectionStart,
    b = t.selectionEnd,
    last = t.value.length
  if (motion === 'back' || motion === 'delete') {
    const back = motion === 'back'
    if (a !== b) return erase(t, a, b, apply)
    if (back) return erase(t, Math.max(0, a - 1), a, apply)
    // Saltar um espaço obrigatório à direita para Delete não ficar preso.
    let right = b
    if (t.value[right] === ' ' && /[∧∨→↔]/.test((t.value[right - 1] || '') + (t.value[right + 1] || '')))
      right++
    return erase(t, right, Math.min(last, right + 1), apply)
  }
  const reverse = t.selectionDirection === 'backward'
  const head = reverse ? a : b
  const anchor = reverse ? b : a
  let target = motion === 'home' ? 0 : motion === 'end' ? last : head + (motion === 'left' ? -1 : 1)
  if (a !== b && !extend && (motion === 'left' || motion === 'right')) target = motion === 'left' ? a : b
  target = Math.max(0, Math.min(last, target))
  if (!extend) position(t, target)
  else position(t, Math.min(anchor, target), Math.max(anchor, target), target < anchor)
}

// O caminho por toque nunca precisa tornar a fórmula editável para o sistema.
// A tecla física passa pelos mesmos conversores da paleta e da digitação nativa.
export function physicalKey(e: KeyboardEvent<HTMLElement>, t: Field, apply: Apply) {
  const k = e.key,
    mod = e.metaKey || e.ctrlKey
  if (e.altKey && e.shiftKey && k === 'Backspace') return // D57
  if (mod && k.toLowerCase() === 'a') {
    e.preventDefault()
    position(t, 0, t.value.length)
    return
  }
  if (
    (mod && ['v', 'x'].includes(k.toLowerCase())) ||
    ((mod || e.altKey) && ['Backspace', 'Delete', 'ArrowRight', 'ArrowLeft'].includes(k)) ||
    k === 'Dead' ||
    k === 'Process'
  ) {
    // Ação nativa da tecla física (área de transferência ou composição).
    // Não chamar focus em campo editável. Restaurar antes de outro toque.
    t.readOnly = false
    const restore = () => {
      if (t.inputMode === 'none') t.readOnly = true
      controller.abort()
    }
    const controller = new AbortController()
    for (const event of ['keyup', 'blur', 'compositionend', 'pointerdown'])
      window.addEventListener(event, restore, { capture: true, signal: controller.signal })
    return
  }
  const motions: Record<string, Motion> = {
    ArrowLeft: e.metaKey ? 'home' : 'left',
    ArrowRight: e.metaKey ? 'end' : 'right',
    Home: 'home',
    End: 'end',
    Backspace: 'back',
    Delete: 'delete',
  }
  if (motions[k]) {
    e.preventDefault()
    move(t, motions[k], apply, e.shiftKey)
  } else if (k.length === 1 && (!mod || e.getModifierState('AltGraph'))) {
    e.preventDefault()
    const { text, caret } = insertAt(t.value, t.selectionStart, t.selectionEnd, k)
    apply(text, caret)
  }
}

// Espelho só para medir. O texto continua em uma única textarea acessível.
// Range mede com as fontes e as quebras reais, também em fórmulas de várias linhas.
function withMirror<T>(field: Field, read: (node: Text, box: DOMRect) => T) {
  const mirror = document.createElement('div')
  const box = field.getBoundingClientRect()
  const css = getComputedStyle(field)
  Object.assign(mirror.style, {
    position: 'fixed',
    top: box.top + 'px',
    left: box.left + 'px',
    width: css.width,
    visibility: 'hidden',
    margin: '0',
    padding: '0',
    border: '0',
    pointerEvents: 'none',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    lineHeight: css.lineHeight,
    fontFamily: css.fontFamily,
    fontWeight: css.fontWeight,
    fontSize: css.fontSize,
    letterSpacing: css.letterSpacing,
    wordSpacing: css.wordSpacing,
  })
  const node = document.createTextNode(field.value || '\u200b')
  mirror.append(node)
  document.body.append(mirror)
  try {
    return read(node, box)
  } finally {
    mirror.remove()
  }
}
function bounds(node: Text, index: number) {
  const range = document.createRange()
  range.setStart(node, index)
  range.setEnd(node, index + 1)
  return range.getBoundingClientRect()
}
export function placeAt(t: Field, x: number, y: number) {
  if (!t.value) return position(t, 0)
  const caret = withMirror(t, (node, box) => {
    const h = parseFloat(getComputedStyle(t).lineHeight)
    const row = Math.max(0, Math.min(Math.round(box.height / h) - 1, Math.floor((y - box.top) / h)))
    const center = box.top + (row + 0.5) * h
    // As caixas do texto da linguagem proposicional seguem a ordem de leitura.
    let lo = 0,
      hi = t.value.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      const r = bounds(node, mid)
      if (
        center > r.top + r.height / 2 + h / 2 ||
        (center >= r.top + r.height / 2 - h / 2 && x > r.left + r.width / 2)
      )
        lo = mid + 1
      else hi = mid
    }
    return lo
  })
  position(t, caret)
}
export function TouchCaret({
  id,
  value,
  width,
  zoom,
}: {
  id: string
  value: string
  width: number
  zoom: number
}) {
  const marker = useRef<HTMLSpanElement>(null)
  const highlight = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = marker.current!
    const selection = highlight.current!
    const t = document.getElementById('formula-' + id) as Field
    function refresh() {
      const i = t.selectionStart
      selection.replaceChildren()
      el.hidden = i !== t.selectionEnd
      if (el.hidden) {
        // Ao bloquear, a seleção nativa deixa de ser desenhada. Mostrar
        // exatamente o intervalo que o próximo botão vai substituir.
        if (document.activeElement !== t)
          withMirror(t, (node, box) => {
            const range = document.createRange()
            range.setStart(node, i)
            range.setEnd(node, t.selectionEnd)
            for (const r of range.getClientRects()) {
              const part = document.createElement('span')
              Object.assign(part.style, {
                left: t.offsetLeft + r.left - box.left + 'px',
                top: t.offsetTop + r.top - box.top + 'px',
                width: r.width + 'px',
                height: r.height + 'px',
              })
              selection.append(part)
            }
          })
        return
      }
      const [dx, dy] = withMirror(t, (node, box) => {
        const atEnd = !!t.value && i === t.value.length
        const r = bounds(node, atEnd ? i - 1 : i)
        return [(atEnd ? r.right : r.left) - box.left, r.top + r.height / 2 - box.top]
      })
      el.style.left = t.offsetLeft + dx + 'px'
      el.style.top = t.offsetTop + dy + 'px'
    }
    refresh()
    const events = ['provas-cursor', 'select', 'selectionchange', 'focus', 'blur', 'keyup', 'pointerup']
    for (const event of events) t.addEventListener(event, refresh)
    return () => {
      for (const event of events) t.removeEventListener(event, refresh)
    }
  }, [id, value, width, zoom])
  return (
    <>
      <span className="touch-caret" ref={marker} aria-hidden="true" />
      <span className="touch-selection" ref={highlight} aria-hidden="true" />
    </>
  )
}
export function TouchControls({
  enabled,
  reading,
  locked,
  toggle,
  edit,
}: {
  enabled: boolean
  reading: boolean
  locked: boolean
  toggle: () => void
  edit: (op: Motion) => void
}) {
  return (
    <div
      className="touch-tools"
      role="group"
      aria-label="Edição pelo toque"
      onMouseDown={(e) => e.preventDefault()}
    >
      {!enabled && !reading && (
        <>
          <button disabled={locked} onClick={() => edit('left')} aria-label="Cursor à esquerda">
            <ChevronLeft />
          </button>
          <button disabled={locked} onClick={() => edit('right')} aria-label="Cursor à direita">
            <ChevronRight />
          </button>
          <button disabled={locked} onClick={() => edit('back')} aria-label="Apagar à esquerda">
            <Delete />
          </button>
        </>
      )}
      <button
        className="toggle-keyboard"
        aria-label="Teclado virtual"
        aria-pressed={enabled}
        aria-description={enabled ? 'Desativar teclado virtual' : 'Ativar teclado virtual'}
        onClick={toggle}
        disabled={reading}
      >
        {enabled ? <Keyboard /> : <KeyboardOff />}
      </button>
    </div>
  )
}
