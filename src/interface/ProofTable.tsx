import {
  TouchCaret,
  physicalKey,
  placeAt,
  position,
  focusKeepingRange,
  requestKeyboard,
} from './TouchInput'
import { citations } from '../proof/systems'
import { RuleMenu } from './RuleMenu'
import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Check, CircleX, TriangleAlert, CircleDashed } from 'lucide-react'
import { type Row, type Rule, selection } from '../proof/model'
import { indices, format, editInput } from '../logic/formula'
import { type Result, verify } from '../logic/verify'

type Props = {
  virtual: boolean | null
  selecting?: Row
  extract: (text: string) => void
  suggestion: string
  reading: boolean
  read: () => void
  resume: (r: Row) => void
  report: ReturnType<typeof verify>
  current: Row
  checked: string[]
  zoom: number
  focus: (r: Row) => void
  cite: (r: Row) => void
  choose: (r: Row, rule: Rule | null) => void
  write: (r: Row, value: string) => void
  unref: (r: Row, i: number) => void
  blocked: (message: string) => void
  inspect: (r: Row) => void
}
const labels = {
  missing: 'Incompleta',
  malformed: 'Malformada',
  invalid: 'Incorreta',
  errorBelow: 'Depende de erro',
  pendingBelow: 'Depende de pendência',
  ok: 'Correta',
}
function State({ result, inspect }: { result: Result; inspect: () => void }) {
  const s = result.state
  return (
    <button
      className={'state ' + s}
      aria-description={result.message}
      onClick={inspect}
      aria-label={labels[s]}
    >
      {s === 'ok' ? (
        <Check />
      ) : s === 'missing' || s === 'pendingBelow' ? (
        <CircleDashed />
      ) : s === 'errorBelow' ? (
        <TriangleAlert />
      ) : (
        <CircleX />
      )}
      {s !== 'ok' && <span>{labels[s]}</span>}
    </button>
  )
}
export function inputOf(id: string) {
  return document.getElementById('formula-' + id) as HTMLTextAreaElement | null
}
function FormulaField({
  r,
  virtual,
  zoom,
  active,
  reading,
  write,
  focus,
  blocked,
  maxWidth,
  suggestion,
  measure,
}: {
  r: Row
  virtual: Props['virtual']
  zoom: number
  active: boolean
  reading: boolean
  write: Props['write']
  focus: Props['focus']
  blocked: Props['blocked']
  suggestion: string
  maxWidth: number
  measure: (s: string) => number
}) {
  const field = useRef<HTMLTextAreaElement>(null)
  const { line: l, number: n } = r
  const value = indices(l.text)
  const manual = virtual === false && !reading && l.kind !== 'premise'
  const pointer = useRef('')
  const retap = useRef(false)
  const [composition, setComposition] = useState<string | null>(null)
  const caretAfterEdit = useRef<number | null>(null)
  const fixed = () => {
    if (!reading && l.kind === 'premise') blocked('Premissa fixa. Selecione uma linha editável.')
  }
  const [editing, setEditing] = useState(false)
  // Quebra visual antes do conectivo externo sem modificar a sentença.
  let shown = value
  if (
    !editing &&
    !(virtual !== null && !reading && l.kind !== 'premise') &&
    measure(value) > maxWidth &&
    (r.tree?.op === '→' || r.tree?.op === '↔')
  ) {
    let depth = 0,
      min = Infinity,
      pos = -1
    for (let i = 0; i < value.length; i++) {
      if ('([{'.includes(value[i])) depth++
      else if (')]}'.includes(value[i])) depth--
      else if (value[i] === r.tree.op && depth < min) {
        min = depth
        pos = i
      }
    }
    if (pos > 0) shown = value.slice(0, pos).trimEnd() + '\n' + value.slice(pos)
  }
  useLayoutEffect(() => {
    const t = field.current!
    const pos = caretAfterEdit.current
    caretAfterEdit.current = null
    if (pos !== null && document.activeElement === t) t.setSelectionRange(pos, pos)
    t.style.height = '0px'
    t.style.height = t.scrollHeight + 'px'
  }, [shown, maxWidth, measure, suggestion, composition])
  return (
    <div
      className="formula-entry"
      tabIndex={manual && active ? -1 : undefined}
      onKeyDown={(e) => {
        const t = field.current!
        if (e.nativeEvent.isComposing || (e.keyCode === 229 && e.key !== 'Dead' && e.key !== 'Process'))
          return
        if (manual) {
          // Primeira tecla física depois do bloqueio. Só agora levar o foco
          // à fórmula protegida, inclusive para uma seleção ou um recorte.
          if (e.target === e.currentTarget && e.key !== 'Tab') focusKeepingRange(t)
          return physicalKey(e, t, (text, caret) => {
            if (text === value) position(t, caret)
            else {
              caretAfterEdit.current = caret
              write(r, text)
            }
          })
        }
        if (
          !e.ctrlKey &&
          !e.metaKey &&
          (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete')
        )
          fixed()
      }}
    >
      <textarea
        id={'formula-' + l.id}
        ref={field}
        rows={1}
        aria-label={'Fórmula ' + n}
        className={suggestion ? 'formula preview' : 'formula'}
        value={composition ?? shown}
        tabIndex={reading ? -1 : 0}
        readOnly={manual || reading || l.kind === 'premise'}
        inputMode={manual || reading ? 'none' : virtual && l.kind !== 'premise' ? 'text' : undefined}
        onPointerDown={(e) => {
          pointer.current = e.pointerType
          retap.current = e.pointerType === 'touch' && document.activeElement === e.currentTarget
        }}
        onClick={(e) => {
          if (!e.detail) return
          const t = e.currentTarget
          if (!manual) {
            if (virtual && !t.readOnly && pointer.current === 'touch' && composition === null) {
              // O iPad pode dispensar o teclado sem disparar blur. Um toque
              // simples renova o foco sem desfazer uma seleção nativa.
              if (retap.current && e.detail === 1 && t.selectionStart === t.selectionEnd)
                focusKeepingRange(t, true)
              else if (document.activeElement !== t) focusKeepingRange(t)
              requestKeyboard('show')
            }
            return
          }
          t.focus({ preventScroll: true })
          if (pointer.current !== 'mouse' || t.selectionStart === t.selectionEnd)
            placeAt(t, e.clientX, e.clientY)
        }}
        onCompositionStart={(e) => {
          if (!e.currentTarget.readOnly) setComposition(e.currentTarget.value)
        }}
        onCompositionEnd={(e) => {
          if (e.currentTarget.readOnly && composition === null) return
          setComposition(null)
          const t = e.currentTarget
          const result = editInput(t.value.replace(/[\n\r]/g, ' '), t.selectionStart, value)
          caretAfterEdit.current = result.caret
          write(r, result.text)
        }}
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        placeholder={suggestion || (active ? (l.kind === 'hyp' ? 'Hipótese' : 'Escreva aqui') : '')}
        onFocus={() => {
          if (reading) return
          setEditing(true)
          focus(r)
        }}
        onBlur={() => setEditing(false)}
        onPaste={fixed}
        onCut={fixed}
        onDrop={fixed}
        onChange={(e) => {
          if (e.target.readOnly) return
          const t = e.target,
            raw = t.value.replace(/[\n\r]/g, ' ')
          if (composition !== null) return setComposition(t.value)
          const { text: next, caret } = editInput(raw, t.selectionStart, value)
          if (next === value && raw !== next) {
            t.value = next
            t.setSelectionRange(caret, caret)
            return
          }
          caretAfterEdit.current = next !== raw ? caret : null
          write(r, next)
        }}
      />
      {manual && active && <TouchCaret id={l.id} value={shown} width={maxWidth} zoom={zoom} />}
    </div>
  )
}
export function ProofTable(props: Props) {
  const {
    report: { book, results },
    current,
    reading,
    read,
    resume,
    checked,
    zoom,
    focus,
    write,
    cite,
    blocked,
    unref,
    choose,
    inspect,
  } = props
  const area = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1080)
  const [, refresh] = useState(0)
  useLayoutEffect(() => {
    const el = area.current!
    const observer = new ResizeObserver(() => setWidth(el.clientWidth))
    observer.observe(el)
    document.fonts.ready.then(() => refresh((v) => v + 1))
    return () => observer.disconnect()
  }, [])
  // Ao ampliar a prova, manter à vista o passo em edição.
  useLayoutEffect(() => {
    if (!reading) inputOf(current.line.id)?.scrollIntoView({ block: 'nearest' })
  }, [zoom, width])
  const z = zoom / 100,
    small = width <= 870,
    left = small ? 12 : 24
  const num = small ? 48 : Math.max(52, Math.min(96, 78 * z)),
    nominalIndent = Math.max(10, 24 * z)
  const font = 18 * z,
    ctx = document.createElement('canvas').getContext('2d')!
  ctx.font = font + 'px LogicArrow, MathSans, Inter, sans-serif'
  const measure = (s: string) => ctx.measureText(s).width
  const state = small ? 32 : Math.max(140, Math.min(238, 205 * z))
  // Reservar para todas as linhas o espaço medido com as citações em foco.
  // Só quebrar quando a coluna tiver de disputar espaço com a fórmula.
  const size = Math.max(10, (small ? 12 : 14) * Math.min(1.35, z))
  const labels = document.createElement('canvas').getContext('2d')!
  labels.font = 'bold ' + size + 'px LogicArrow, Inter, sans-serif'
  const ruleWidth = Math.ceil(labels.measureText('↔ Intro').width) + 46
  const refsWidth = Math.max(
    0,
    ...book.rows.map(({ line: { refs } }) =>
      refs.reduce<number>(
        (w, id, i) =>
          w +
          11 +
          Math.ceil(labels.measureText(book.label(id) + (i + 1 === refs.length ? '' : ',')).width),
        0,
      ),
    ),
  )
  // D52.3. As quatro colunas continuam na mesma linha, mesmo a 40%.
  // A rolagem fica na folha. Reservar espaço também para as citações usuais.
  const minFormula = Math.max(156, 196 * z)
  const budget = Math.max(
    ruleWidth + Math.max(55, Math.min(144, refsWidth + 8)),
    width - 2 * left - num - state - minFormula,
  )
  const just = Math.min(
    budget,
    Math.max(small ? 150 : Math.min(242, 184 * z), ruleWidth + 8 + Math.max(46, refsWidth)),
  )
  // D41. Medir também os rótulos vazios, inclusive nos passos sem foco.
  const maxFormula = Math.max(minFormula, width - 2 * left - num - just - state)
  const pad = 14 * z,
    gap = 36 * z
  const hint = (r: Row) => (r.line.kind === 'hyp' ? 'Hipótese' : 'Escreva aqui')
  const hintWidth = Math.ceil(measure('Escreva aqui')) + 6
  const deepest = Math.max(1, ...book.rows.map((r) => r.path.length))
  const minimumRoom = Math.min(hintWidth, 132)
  const roomForHint = Math.min(hintWidth, Math.max(minimumRoom, maxFormula - pad - deepest * 10 - 8))
  const indent = Math.min(nominalIndent, Math.max(1, (maxFormula - pad - roomForHint - 8) / deepest))
  const end = Math.max(
    0,
    ...book.rows.map(
      (r) =>
        measure((r === current && props.suggestion) || indices(r.line.text) || hint(r)) +
        r.path.length * indent,
    ),
  )
  const fw = Math.min(maxFormula, Math.max(125 * z, small ? minFormula : 148, pad + end + gap))
  const hintSize = Math.min(font, (font * (fw - pad - deepest * indent - 8)) / hintWidth)
  const vars = {
    '--num': num + 'px',
    '--indent': indent + 'px',
    '--fw': fw + 'px',
    '--just': just + 'px',
    '--rule-width': ruleWidth + 'px',
    '--state': state + 'px',
    '--tick-length': Math.min(font * 0.67, indent * 0.75) + 'px',
    '--hint-size': Math.max(7, hintSize) + 'px',
    '--math': font + 'px',
    '--pad': pad + 'px',
    '--rh': Math.max(14, 31 * z) + 'px',
    '--small': size + 'px',
    '--left': left + 'px',
  } as CSSProperties
  const firstNotPremise = book.rows.findIndex((r) => r.line.kind !== 'premise')

  return (
    <div
      className={'sheet' + (zoom <= 60 ? ' overview' : '') + (zoom < 100 ? ' reduced' : '')}
      ref={area}
      style={vars}
      aria-label="Prova"
      onClick={(e) => {
        if (!(e.target instanceof Element) || e.target.closest('.step,.headrow')) return
        if (reading) resume(current)
        else read()
      }}
    >
      <div className="headrow grid">
        <span>Nº</span>
        <span>Fórmula</span>
        <span>Justificação</span>
        <span>{small ? '' : 'Estado'}</span>
      </div>
      <div className="steps">
        {firstNotPremise === 0 && (
          <div className="empty-head">
            <i />
          </div>
        )}
        {book.rows.map((r, index) => {
          const previous = book.rows[index - 1]
          const next = book.rows[index + 1]
          const l = r.line,
            n = r.number,
            active = !reading && l.id === current.line.id
          const object = reading ? undefined : selection(book, current, r)
          const picked = object !== undefined && current.line.refs.includes(object)
          // D57. O bloco inteiro, inclusive seus blocos internos, tem a
          // mesma identidade de citação. Só há uma faixa entre referências distintas.
          const above = picked && previous ? selection(book, current, previous) : undefined
          const separate = above !== undefined && above !== object && current.line.refs.includes(above)
          const blockID = r.path.at(-1),
            lastPremise = l.kind === 'premise' && (n === firstNotPremise || n === book.rows.length)
          const result = checked.includes(l.id) ? results.get(l.id) : undefined
          const availableWidth = Math.max(36, fw - pad - 7 - r.path.length * indent)
          return (
            <div
              key={l.id}
              className={
                'step grid' +
                (active ? ' active' : '') +
                (picked ? ' picked' : '') +
                (separate ? ' separate-pick' : '')
              }
              data-line={n}
              onMouseDownCapture={(e) => {
                if (reading) e.preventDefault()
              }}
              onClickCapture={(e) => {
                if (reading) {
                  e.preventDefault()
                  e.stopPropagation()
                  resume(r)
                }
              }}
              onClick={(e) => {
                if (e.target === e.currentTarget) focus(r)
              }}
            >
              <div className="line-no">
                <button
                  className="focus-strip"
                  aria-label={'Focar linha ' + n}
                  aria-description={'Mover o foco para a linha ' + n}
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => resume(r)}
                />
                <button
                  aria-label={'Linha ' + n}
                  tabIndex={reading ? -1 : 0}
                  aria-pressed={picked}
                  aria-description={
                    reading
                      ? 'Editar linha ' + n
                      : object
                        ? 'Selecionar ou desmarcar ' + book.label(object)
                        : 'Linha ' + n
                  }
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => cite(r)}
                >
                  {n}
                </button>
              </div>
              <div
                className="expr"
                style={{ paddingLeft: Math.min(fw - 44, r.path.length * indent + pad) }}
              >
                {[null, ...r.path].map((b, i) => {
                  const hypothesis = b === blockID && l.kind === 'hyp'
                  // D48.7. Apenas as pontas da barra deste bloco recuam,
                  // inclusive quando ambas pertencem à mesma linha.
                  const trimTop = b && previous?.path[i - 1] !== b
                  const trimBottom = b && next?.path[i - 1] !== b
                  return (
                    <i
                      key={b || 'main'}
                      className={
                        'bar' +
                        (b ? ' subbar' : '') +
                        (trimTop ? ' trim-top' : '') +
                        (trimBottom ? ' trim-bottom' : '') +
                        ((!b && lastPremise) || hypothesis ? ' tick' : '')
                      }
                      style={{ left: Math.min(i * indent, fw - 45) }}
                    />
                  )
                })}
                {props.selecting === r && r.tree ? (
                  <div className="components" role="group" aria-label={'Componentes da linha ' + n}>
                    {r.tree.args.map((part, i) => (
                      <Fragment key={i}>
                        {i > 0 && <span aria-hidden="true"> ∧ </span>}
                        <button
                          aria-label={
                            'Extrair ' + format(part) + ' da linha ' + n + ', componente ' + (i + 1)
                          }
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => props.extract(format(part))}
                        >
                          {format(part, true)}
                        </button>
                      </Fragment>
                    ))}
                  </div>
                ) : (
                  <FormulaField
                    key={props.virtual === false ? 'touch' : 'native'}
                    {...{ r, active, reading, focus, write, blocked, measure, zoom }}
                    virtual={props.virtual}
                    suggestion={active ? props.suggestion : ''}
                    maxWidth={availableWidth}
                  />
                )}
              </div>
              <div className="justification" style={{ '--depth': r.path.length } as CSSProperties}>
                {l.kind !== 'step' ? (
                  <span className="fixed">{l.kind === 'hyp' ? 'Hipótese' : 'Premissa'}</span>
                ) : (
                  <>
                    <RuleMenu
                      profile={book.profile}
                      row={r}
                      allowed={book.allowed}
                      {...{ active, reading, focus, choose }}
                    />
                    <div className="citations">
                      {citations(book, r).map((i, position) => {
                        const id = l.refs[i]
                        return (
                          <button
                            tabIndex={reading ? -1 : 0}
                            key={i}
                            className={id ? '' : 'lost'}
                            onClick={() => unref(r, i)}
                            aria-description={
                              reading ? 'Editar linha ' + n : 'Retirar referência ' + book.label(id)
                            }
                            aria-label={'Retirar referência ' + book.label(id)}
                          >
                            {book.label(id)}
                            {position < l.refs.length - 1 ? ',' : ''}
                          </button>
                        )
                      })}
                    </div>
                  </>
                )}
              </div>
              <div className="stateCell">
                {result && (l.kind === 'step' || result.state !== 'ok') && (
                  <State result={result} inspect={() => inspect(r)} />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
