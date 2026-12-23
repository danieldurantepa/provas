import { useEffect, useMemo } from 'react'
import { parse, shortcuts, type Formula } from '../logic/formula'

const entries = Object.entries(shortcuts)
export const symbols = [...Object.values(shortcuts), '(', ')']
type Insert = { insert: (text: string) => void }
export function SymbolButton({ symbol, insert }: Insert & { symbol: string }) {
  const seq = entries.find(([, s]) => s === symbol)?.[0]
  const key = seq ? '*' + seq : undefined
  return (
    <button
      className={symbol === '(' ? 'separate' : ''}
      aria-label={symbol}
      data-key={key}
      aria-description={key ? 'Digite ' + key : undefined}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => insert(symbol)}
    >
      {symbol}
    </button>
  )
}

// A lista depende exclusivamente do enunciado, inclusive depois de
// reabrir um arquivo. Um passo intermediário admite qualquer outra letra.
function atoms(statement: string) {
  const seen = new Set<string>()
  function visit(node: Formula) {
    if (!node.args.length && node.op !== '⊥') seen.add(node.op)
    node.args.forEach(visit)
  }
  for (const line of statement.split('\n')) {
    const { tree } = parse(line)
    if (tree) visit(tree)
  }
  return [...seen]
}
export function Letters({ statement, insert }: Insert & { statement: string }) {
  const letters = useMemo(() => atoms(statement), [statement])
  if (!letters.length) return null
  return (
    <div className="letters" role="group" aria-label="Letras do argumento" key={statement}>
      {letters.map((l) => (
        <button key={l} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(l)}>
          {l}
        </button>
      ))}
    </div>
  )
}

const apple = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent)
const mod = apple ? '⌘' : 'Ctrl',
  option = apple ? '⌥' : 'Alt',
  back = apple ? '⌫' : 'Backspace'
export const keys = {
  after: 'Enter',
  before: 'Shift + Enter',
  check: mod + ' + Enter',
  whole: mod + ' + Shift + Enter',
  start: option + ' + Enter',
  close: option + ' + Shift + Enter',
  remove: option + ' + Shift + ' + back,
  view: 'Esc',
  undo: mod + ' + Z',
  redo: mod + ' + Shift + Z',
  save: mod + ' + S',
  open: mod + ' + O',
} as const
const commands = {
  after: 'Inserir passo abaixo',
  before: 'Inserir passo acima',
  check: 'Verificar passo',
  whole: 'Verificar prova',
  start: 'Nova subprova',
  close: 'Encerrar subprova',
  remove: 'Excluir passo ou subprova',
} as const
export function editorCommand(e: KeyboardEvent): keyof typeof commands | undefined {
  if (e.isComposing || e.keyCode === 229 || e.defaultPrevented || (e.metaKey && e.ctrlKey)) return
  const modifier = e.metaKey || e.ctrlKey
  if (e.altKey && modifier) return
  if (e.key === 'Backspace' && e.altKey && e.shiftKey) return 'remove'
  if (e.key !== 'Enter') return
  if (modifier) return e.shiftKey ? 'whole' : 'check'
  if (e.altKey) return e.shiftKey ? 'close' : 'start'
  return e.shiftKey ? 'before' : 'after'
}
export function ShortcutPanel() {
  return (
    <div className="key-panel">
      <p>
        Digite o asterisco seguido da letra. Por exemplo, <kbd>p*i*nq</kbd> escreve{' '}
        <b className="math">P → ¬Q</b>.
      </p>
      <dl className="pairs">
        {entries.map(([key, symbol]) => (
          <div key={key}>
            <dt className="math">{symbol}</dt>
            <dd>
              <kbd>*{key}</kbd>
            </dd>
          </div>
        ))}
      </dl>
      <p>
        Você também pode digitar <kbd>p12</kbd> para P₁₂. Os botões de letras são opcionais.
      </p>
      <dl className="navigation-keys">
        <div>
          <dt>Alternar entre edição e visualização</dt>
          <dd>
            <kbd>{keys.view}</kbd>
          </dd>
        </div>
        <div>
          <dt>Mover o foco para a linha anterior</dt>
          <dd>
            <kbd>↑</kbd>
          </dd>
        </div>
        <div>
          <dt>Mover o foco para a linha seguinte</dt>
          <dd>
            <kbd>↓</kbd>
          </dd>
        </div>
      </dl>
      <details>
        <summary>Outros atalhos</summary>
        <p>
          Os comandos atuam na linha em foco, mesmo com o cursor fora da fórmula. Excluir uma hipótese
          exclui a subprova inteira.
        </p>
        <dl>
          {[
            ...Object.entries(commands).map(([id, label]) => [label, keys[id as keyof typeof commands]]),
            ['Desfazer', keys.undo],
            ['Refazer', keys.redo],
            ['Salvar', keys.save],
            ['Abrir prova', keys.open],
          ].map(([label, keys]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                <kbd>{keys}</kbd>
              </dd>
            </div>
          ))}
        </dl>
        {apple && <p>⌘ é Command, ⌥ é Option e ⌫ é a tecla de apagar à esquerda.</p>}
        <p>
          No campo Premissas, Enter inicia outra premissa. No menu de regras, use as setas para navegar e
          Esc para voltar um nível.
        </p>
      </details>
    </div>
  )
}

// Uma dica para toda a interface, fora das faixas que rolam. Em uma janela
// modal ela precisa ficar dentro do próprio dialog (camada superior).
export function useButtonHints() {
  useEffect(() => {
    const hint = document.createElement('div')
    hint.className = 'button-hint'
    hint.setAttribute('role', 'tooltip')
    let owner: HTMLElement | null = null
    let keyboard = false
    const hide = () => {
      owner = null
      hint.remove()
    }
    function show(e: Event) {
      const button =
        e.target instanceof Element ? e.target.closest<HTMLElement>('button, summary') : null
      if (!button || button === owner || button.closest('[inert]')) return
      if (e instanceof PointerEvent && (e.pointerType !== 'mouse' || e.buttons)) return
      if (e.type === 'focusin' && (!keyboard || !button.matches(':focus-visible'))) return
      hide()
      const key = button.dataset.key
      const disabled = button.matches(':disabled')
      const description = button.getAttribute('aria-description')
      if (!key && !description) return
      hint.textContent = key || description
      if (disabled) {
        const small = document.createElement('small')
        small.textContent = 'Indisponível'
        hint.append(small)
      }
      owner = button
      const r = button.getBoundingClientRect()
      hint.style.left = hint.style.top = '0'
      const layer = button.closest('dialog') || document.body
      layer.append(hint)
      const w = hint.offsetWidth,
        h = hint.offsetHeight
      let x = r.left + (r.width - w) / 2
      let y = r.top >= h + 10 ? r.top - h - 4 : r.bottom + 4
      if (button.closest('.toolbar') && !button.closest('.drop') && r.bottom + h + 10 <= innerHeight)
        y = r.bottom + 4
      // Os itens vizinhos de um menu precisam continuar visíveis.
      if (button.closest('.drop, .rule-popup')) {
        if (r.right + 12 + w < innerWidth) x = r.right + 6
        else if (r.left > 12 + w) x = r.left - w - 6
        if (x > r.right || x < r.left - w) y = r.top + (r.height - h) / 2
      }
      hint.style.left = Math.max(6, Math.min(x, innerWidth - w - 6)) + 'px'
      hint.style.top = Math.max(6, Math.min(y, innerHeight - h - 6)) + 'px'
    }
    function leave(e: MouseEvent | FocusEvent) {
      if (
        owner &&
        e.target instanceof Node &&
        owner.contains(e.target) &&
        !(e.relatedTarget instanceof Node && owner.contains(e.relatedTarget))
      )
        hide()
    }
    function input(e: Event) {
      keyboard = e instanceof KeyboardEvent && (e.key === 'Tab' || e.key.startsWith('Arrow'))
      hide()
    }
    const controller = new AbortController()
    const options = { capture: true, signal: controller.signal }
    // Só movimento real. Fechar um menu com Esc também gera pointerover
    // no botão revelado debaixo do ponteiro imóvel.
    document.addEventListener('pointermove', show, options)
    document.addEventListener('focusin', show, options)
    document.addEventListener('pointerout', leave, options)
    document.addEventListener('focusout', leave, options)
    document.addEventListener('pointerdown', input, options)
    document.addEventListener('keydown', input, options)
    window.addEventListener('scroll', hide, options)
    window.addEventListener('resize', hide, options)
    window.addEventListener('blur', hide, options)
    return () => {
      controller.abort()
      hide()
    }
  }, [])
}
