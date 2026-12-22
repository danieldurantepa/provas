import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronDown, ChevronRight, X } from 'lucide-react'
import { ruleLabel } from '../proof/systems'
import type { Profile, Row, Rule } from '../proof/model'

const symbols = ['∧', '∨', '¬', '⊥', '→', '↔'] as const
type Kind = 'Intro' | 'Elim'
type Props = {
  profile: Profile
  row: Row
  reading: boolean
  active: boolean
  allowed: readonly Rule[]
  focus: (r: Row) => void
  choose: (r: Row, rule: Rule | null) => void
}

export function RuleMenu({ profile, row, reading, active, allowed, focus, choose }: Props) {
  const [menu, setMenu] = useState<'root' | Kind | null>(null)
  const holder = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const previous = useRef<Kind | null>(null)
  const { number, line } = row
  const options = (kind: Kind) => symbols.filter((s) => allowed.includes(`${s} ${kind}`))
  const finish = (rule: Rule | null) => {
    setMenu(null)
    choose(row, rule)
  }
  function back() {
    if (menu === 'Intro' || menu === 'Elim') {
      previous.current = menu
      setMenu('root')
    } else {
      setMenu(null)
      trigger.current?.focus({ preventScroll: true })
    }
  }
  useLayoutEffect(() => {
    if (!menu) return
    if (!active) {
      setMenu(null)
      return
    }
    const panel = popup.current!
    const families = panel.querySelector<HTMLElement>('.families')!
    const intro = families.querySelector<HTMLElement>('[data-kind="Intro"]')!
    const elim = families.querySelector<HTMLElement>('[data-kind="Elim"]')!
    function position() {
      const r = trigger.current!.getBoundingClientRect()
      const w = Math.max(160, panel.offsetWidth)
      // Alinhar o primeiro símbolo à categoria escolhida, inclusive ao
      // abrir acima do botão. Reservar a altura das duas opções desde o início.
      const rowHeight = elim.getBoundingClientRect().top - intro.getBoundingClientRect().top
      panel.style.setProperty('--submenu-offset', (menu === 'Elim' ? 2 * rowHeight : rowHeight) + 'px')
      const count = families.children.length
      const rows = Math.max(count, 1 + options('Intro').length, 2 + options('Elim').length)
      const h = Math.min(innerHeight - 12, families.offsetHeight + (rows - count) * rowHeight)
      // Manter as categorias próximas do botão quando o menu abre para cima.
      const y = r.bottom + 4 + h <= innerHeight - 6 ? r.bottom + 4 : r.top - families.offsetHeight - 4
      panel.style.left = Math.max(6, Math.min(r.left, innerWidth - w - 6)) + 'px'
      panel.style.top = Math.max(6, Math.min(y, innerHeight - h - 6)) + 'px'
    }
    position()
    const selector =
      menu !== 'root'
        ? '.connectives button'
        : previous.current
          ? '[data-kind="' + previous.current + '"]'
          : '.families button:not(:disabled)'
    panel.querySelector<HTMLButtonElement>(selector)?.focus({ preventScroll: true })
    previous.current = null
    const outside = (e: Event) => {
      if (!holder.current?.contains(e.target as Node)) setMenu(null)
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside)
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [menu, active])

  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const b = e.target as HTMLButtonElement
    if (e.key === 'Escape' || e.key === 'ArrowLeft') back()
    else if (e.key === 'ArrowRight' && b.dataset.kind) setMenu(b.dataset.kind as Kind)
    else if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
      const buttons = [
        ...b.parentElement!.querySelectorAll('button:not(:disabled)'),
      ] as HTMLButtonElement[]
      const i = buttons.indexOf(b) + (e.key === 'ArrowUp' ? -1 : 1)
      buttons[
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? buttons.length - 1
            : (i + buttons.length) % buttons.length
      ]?.focus()
    } else if (e.key === 'Tab') {
      setMenu(null)
      trigger.current?.focus()
      return
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div className="rule-box" ref={holder}>
      <button
        ref={trigger}
        className="rule"
        data-key={reading ? undefined : '↑ ou ↓ · abrir regras'}
        aria-label={'Regra ' + number}
        aria-haspopup="menu"
        aria-expanded={!!menu}
        tabIndex={reading ? -1 : 0}
        onFocus={() => {
          if (!reading) focus(row)
        }}
        onClick={() => {
          focus(row)
          setMenu(menu ? null : 'root')
        }}
        onKeyDown={(e) => {
          if (
            e.nativeEvent.isComposing ||
            e.keyCode === 229 ||
            e.altKey ||
            e.ctrlKey ||
            e.metaKey ||
            e.shiftKey
          )
            return
          if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault()
            setMenu('root')
          } else if (['Backspace', 'Delete'].includes(e.key)) {
            e.preventDefault()
            finish(null)
          }
        }}
      >
        <span>{line.rule ? ruleLabel(profile, line.rule) : reading ? '' : 'Regra'}</span>
        <ChevronDown size={13} />
      </button>
      {active && line.rule && (
        <button
          className="clear-rule"
          aria-label={'Retirar regra ' + number}
          aria-description="Retirar regra"
          onClick={() => finish(null)}
        >
          <X size={12} />
        </button>
      )}
      {menu && (
        <div ref={popup} className="rule-popup" onKeyDown={keys}>
          <div role="menu" aria-label="Regra" className="families">
            <button role="menuitem" tabIndex={-1} onClick={() => finish('Reit')}>
              Reit
            </button>
            {(['Intro', 'Elim'] as const).map((k) => (
              <button
                key={k}
                role="menuitem"
                aria-haspopup="menu"
                aria-expanded={menu === k}
                disabled={!options(k).length}
                data-kind={k}
                tabIndex={-1}
                onClick={() => setMenu(k)}
              >
                {k}
                <ChevronRight size={14} />
              </button>
            ))}
            {allowed.includes('PI') && (
              <button
                role="menuitem"
                aria-description="Prova indireta"
                tabIndex={-1}
                onClick={() => finish('PI')}
              >
                PI
              </button>
            )}
          </div>
          {menu !== 'root' && (
            <div role="menu" className="connectives" aria-label={menu}>
              {options(menu).map((s) => (
                <button key={s} tabIndex={-1} role="menuitem" onClick={() => finish(`${s} ${menu}`)}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
