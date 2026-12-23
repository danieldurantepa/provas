import { flushSync } from 'react-dom'
import {
  TouchControls,
  useTouchKeyboard,
  move,
  position,
  requestKeyboard,
  focusKeepingRange,
} from './TouchInput'
import { useLayoutEffect, useEffect, useRef, useState, useMemo, type ReactNode } from 'react'
import {
  TriangleAlert,
  BookOpen,
  Keyboard,
  Info,
  ArrowRight,
  Eye,
  Pencil,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCheck,
  ChevronDown,
  CircleCheck,
  CircleHelp,
  Clock3,
  Copy,
  CornerDownLeft,
  Download,
  FolderOpen,
  LockKeyhole,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  ListTree,
  FilePlus2,
  Settings2,
} from 'lucide-react'
import { applies, completeRequest, plan, type Request } from '../proof/conjunction'
import { proofPdf } from './pdf'
import { peirce, switchSystem, corresponding, justification } from '../proof/systems'
import { editInput, insertAt } from '../logic/formula'
import { application, verify } from '../logic/verify'
import {
  create,
  custom,
  restart,
  statement,
  rulesFor,
  LPL,
  PT,
  type Profile,
  type Rule,
  exercises,
  complementaryIDs,
  primaryIDs,
  indexProof,
  readProof,
  type Proof,
  type Book,
  type Row,
  type Exercise,
  type Mode,
} from '../proof/model'
import {
  insert,
  close,
  crossedBlocks,
  start,
  remove,
  selectSupport,
  supports,
  fillOnCheck,
  fill,
  preview,
  retained,
} from '../proof/edit'
import { ProofTable, inputOf } from './ProofTable'
import { saveAs, downloadCopy, jsonName, pdfName } from './files'
import { Dialog, Guide, SystemName, Credits, release } from './Dialog'
import {
  ShortcutPanel,
  SymbolButton,
  Letters,
  symbols,
  editorCommand,
  keys as hints,
  useButtonHints,
} from './Shortcuts'

// D51. Recursos em desenvolvimento ficam fora da compilação de distribuição.
const insertion = import.meta.env.VITE_SUPORTES === '1'
const exampleName = 'Lei de Peirce'
function Emblem() {
  return (
    <svg
      className="logo"
      viewBox="0 0 26 30"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path strokeWidth="3" d="M2 2V28" />
      <path strokeWidth="2" d="M2 8H20" />
      <g className="inner">
        <path strokeWidth="3" d="M9 14V28" />
        <path strokeWidth="2" d="M9 19H25" />
      </g>
    </svg>
  )
}
function Systems({
  value,
  select,
  disabled = false,
  label,
}: {
  value: Profile
  select: (p: Profile) => void
  disabled?: boolean
  label: string
}) {
  return (
    <select
      className="system-picker"
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => select(e.target.value as Profile)}
    >
      <option value={LPL}>LPL</option>
      {/* O menu nativo aceita apenas texto. O valor persistido continua idêntico. */}
      <option value={PT} aria-label={PT}>
        Para Tod𝑥s
      </option>
    </select>
  )
}
type Frame = { proof: Proof; focusID: string; checked: string[]; all: boolean; reopened?: boolean }
type Modal =
  | 'new'
  | 'help'
  | 'keys'
  | 'about'
  | 'system'
  | 'pdf'
  | 'remove'
  | 'report'
  | 'analysis'
  | 'info'
  | 'replace'
  | 'detail'
  | 'download'
  | 'confirmCopy'
type Change = (p: Proof, book: Book, r: Row) => string | void
const modes: Record<Mode, string> = {
  check: 'Ao verificar',
  instant: 'Imediato',
  manual: 'Desabilitado',
}
const startFrame = (proof: Proof): Frame => ({
  proof,
  focusID: indexProof(proof).rows.find((r) => r.line.kind === 'step')?.line.id || proof.items[0].id,
  checked: [],
  all: false,
})
const saveText = (p: Proof) => JSON.stringify(p, null, 2)
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Não foi possível completar a operação.')
function Menu({ label, children, cls = '' }: { label: ReactNode; children: ReactNode; cls?: string }) {
  return (
    <details
      className={'menu ' + cls}
      onToggle={(e) => {
        const menu = e.currentTarget
        if (menu.open)
          document.querySelectorAll<HTMLDetailsElement>('details.menu[open]').forEach((d) => {
            if (d !== menu) d.open = false
          })
      }}
    >
      <summary>
        {label}
        <ChevronDown size={15} />
      </summary>
      <div
        className="drop"
        onClick={(e) => {
          const d = e.currentTarget.closest('details')
          if (d) d.open = false
        }}
      >
        {children}
      </div>
    </details>
  )
}
const levels = [
  'Regras diretas',
  'Primeiras subprovas',
  'Subprovas irmãs',
  'Subprovas aninhadas',
  'Teoremas e estratégias de prova',
  'Desafios avançados',
]
function NewExercise({
  profile,
  proof: p,
  fromFile = false,
  dirty = false,
  initialOwn = false,
  closeDialog,
  replace,
}: {
  profile: Profile
  proof?: Proof
  fromFile?: boolean
  dirty?: boolean
  initialOwn?: boolean
  closeDialog: () => void
  replace: (next: Proof, filename?: string, locked?: boolean) => void
}) {
  // Abertura e troca de exercício usam o mesmo formulário. Nunca copiar
  // as condições de uma prova recebida para um formulário editável.
  const template = !fromFile && p?.version === 2 ? p : null
  const [draftSystem, setDraftSystem] = useState(profile)
  const logicalRules = rulesFor(draftSystem).filter((r) => r !== 'Reit')
  const current = p?.version === 1 ? p.exercise : null
  const [primary, selectPrimary] = useState(
    current && primaryIDs.includes(current) ? current : primaryIDs[0],
  )
  const [extra, selectExtra] = useState(
    current && complementaryIDs.includes(current) ? current : complementaryIDs[0],
  )
  const [series, setSeries] = useState(
    initialOwn || !!template || (fromFile && !current) ? 'own' : current === extra ? 'extra' : 'primary',
  )
  const own = series === 'own'
  const levelsOpen = series === 'primary'
  const pick = levelsOpen ? primary : extra
  const level = Math.floor(primaryIDs.indexOf(primary) / 5)
  const visible = levelsOpen ? primaryIDs.slice(level * 5, level * 5 + 5) : complementaryIDs
  const [premises, setPremises] = useState(template?.premises.join('\n') ?? '')
  const [goal, setGoal] = useState(template?.goal ?? '')
  const [permitted, setPermitted] = useState<Rule[]>(() =>
    (template ? indexProof(template).allowed : rulesFor(profile)).filter((r) => r !== 'Reit'),
  )
  const [inputError, setInputError] = useState('')
  const authorField = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  const [mode, setMode] = useState<Mode>(fromFile ? 'check' : (p?.help ?? 'check'))
  const [openIntro, setOpenIntro] = useState(() => !!p && !fromFile && indexProof(p).canOpen)
  const enabled = !own || (permitted.includes('∧ Intro') && permitted.includes('∧ Elim'))
  const [allow, setAllow] = useState(insertion && (fromFile || (p?.supports ?? true)))
  function showExercise(ex: Exercise) {
    document.getElementById('exercise-' + ex)?.scrollIntoView({ block: 'start' })
  }
  useEffect(() => {
    if (series === 'extra') showExercise(extra)
    if (levelsOpen) document.querySelector('.choices')?.scrollTo(0, 0)
  }, [series, level])
  // O mesmo exercício do catálogo, se veio de arquivo, só pode ser reiniciado.
  const sameFile = fromFile && !own && p?.version === 1 && p.exercise === pick
  function begin() {
    if (sameFile) return replace(restart(p), '', true)
    try {
      const next = own
        ? custom(
            premises.split(/\r?\n/).filter((x) => x.trim()),
            goal,
            mode,
            allow,
            permitted,
            draftSystem,
          )
        : create(pick, mode, allow, draftSystem)
      if (openIntro && enabled) next.mode = 'open-and-intro'
      replace(next)
    } catch (e) {
      setInputError(msg(e))
    }
  }
  const authorCaret = useRef<number | null>(null)
  useLayoutEffect(() => {
    const el = authorField.current
    const pos = authorCaret.current
    authorCaret.current = null
    if (pos !== null && el && document.activeElement === el) el.setSelectionRange(pos, pos)
  })
  function writeAuthor(field: HTMLTextAreaElement | HTMLInputElement) {
    authorField.current = field
    const old = field.id === 'premises' ? premises : goal
    const { text: next, caret } = editInput(field.value, field.selectionStart ?? field.value.length, old)
    if (old === next && field.value !== next) {
      field.value = next
      field.setSelectionRange(caret, caret)
      return
    }
    authorCaret.current = field.value === next ? null : caret
    if (field.id === 'premises') setPremises(next)
    else setGoal(next)
  }
  function insertSymbol(symbol: string) {
    const field = authorField.current ?? document.querySelector<HTMLTextAreaElement>('#premises')
    if (!field) return
    const i = field.selectionStart ?? field.value.length
    const { text: next, caret } = insertAt(field.value, i, field.selectionEnd ?? i, symbol)
    if (field.id === 'premises') setPremises(next)
    else setGoal(next)
    setInputError('')
    field.focus()
    requestAnimationFrame(() => field.setSelectionRange(caret, caret))
  }
  const dirtyWarning = dirty ? (
    <p className="warning">Há alterações sem salvar. Você poderá salvar a prova antes de trocá-la.</p>
  ) : null
  return (
    <Dialog title="Escolher exercício" close={closeDialog}>
      <div className="problem-mode">
        <button aria-pressed={levelsOpen} onClick={() => setSeries('primary')}>
          Por níveis · 30
        </button>
        <button aria-pressed={series === 'extra'} onClick={() => setSeries('extra')}>
          Complementares · 24
        </button>
        <button
          aria-pressed={own}
          onClick={() => {
            setSeries('own')
            authorField.current = null
          }}
        >
          Insira seu argumento
        </button>
      </div>
      {own ? (
        <section className="author" onChange={() => setInputError('')}>
          <div className="author-symbols">
            {symbols.map((s) => (
              <SymbolButton key={s} symbol={s} insert={insertSymbol} />
            ))}
          </div>
          <label htmlFor="premises">
            Premissas <small>Uma por linha. Deixe em branco para um teorema.</small>
          </label>
          <textarea
            id="premises"
            rows={3}
            value={premises}
            className="math"
            spellCheck={false}
            onFocus={(e) => (authorField.current = e.currentTarget)}
            onChange={(e) => writeAuthor(e.currentTarget)}
          />
          <label htmlFor="goal">Conclusão</label>
          <input
            id="goal"
            className="math"
            value={goal}
            spellCheck={false}
            onFocus={(e) => (authorField.current = e.currentTarget)}
            onChange={(e) => writeAuthor(e.currentTarget)}
          />
          <details>
            <summary>
              Regras lógicas · {permitted.length} de {logicalRules.length} <ChevronDown size={14} />
            </summary>
            <div className="rule-list">
              {logicalRules.map((rule) => (
                <label key={rule}>
                  <input
                    type="checkbox"
                    checked={permitted.includes(rule)}
                    onChange={(e) =>
                      setPermitted(
                        logicalRules.filter((x) =>
                          x === rule ? e.target.checked : permitted.includes(x),
                        ),
                      )
                    }
                  />
                  {rule}
                </label>
              ))}
            </div>
            <button onClick={() => setPermitted([...logicalRules])}>Todas</button>
            <button onClick={() => setPermitted([])}>Nenhuma</button>
          </details>
          <small>Reit está sempre disponível, mesmo sem regras lógicas selecionadas.</small>
          {inputError && (
            <p role="alert" className="warning">
              {inputError}
            </p>
          )}
        </section>
      ) : (
        <>
          {levelsOpen ? (
            <>
              <div className="levels" role="group" aria-label="Níveis">
                {levels.map((title, i) => (
                  <button
                    key={title}
                    aria-pressed={i === level}
                    onClick={() => {
                      if (i !== level) selectPrimary(primaryIDs[i * 5])
                    }}
                  >
                    Nível {i + 1}{' '}
                    <span>
                      {primaryIDs[i * 5].slice(1)}–{primaryIDs[i * 5 + 4].slice(1)}
                    </span>
                  </button>
                ))}
              </div>
              <h3 className="catalog-title">{levels[level]}</h3>
            </>
          ) : (
            <>
              <p className="catalog-note">Lista da versão 1.2.0, com a numeração original.</p>
              <div className="jump">
                {(
                  [
                    ['A', '01–12 · Condicional'],
                    ['M', '13–18 · Conjunção'],
                    ['S', '19–24 · Outras regras'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => {
                      selectExtra(id)
                      showExercise(id)
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className={'choices' + (levelsOpen ? ' primary-list' : '')}>
            {visible.map((ex) => (
              <button
                id={'exercise-' + ex}
                key={ex}
                aria-pressed={pick === ex}
                onClick={() => (levelsOpen ? selectPrimary(ex) : selectExtra(ex))}
              >
                <b>{exercises[ex].name}</b>
                <span className={'argument math' + (exercises[ex].premises.length ? '' : ' theorem')}>
                  {exercises[ex].premises.map((text, i) => (
                    <span key={i} className="given">
                      {text}
                    </span>
                  ))}
                  <span className="therefore">
                    {ex === 'L'
                      ? exercises.L.goal.split(/ (?=→ \()/).map((part, i) => (
                          <span key={i}>
                            {i > 0 && ' '}
                            <span className="term">{part}</span>
                          </span>
                        ))
                      : exercises[ex].goal}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      {sameFile ? (
        <p className="file-conditions">
          <LockKeyhole size={15} /> Condições do arquivo bloqueadas. Recomeçar preserva as regras e as
          ajudas.
        </p>
      ) : (
        <>
          <label className="setting">
            Sistema
            <Systems
              label="Sistema do novo exercício"
              value={draftSystem}
              select={(to) => {
                setPermitted(permitted.map((r) => corresponding(r, to)))
                setDraftSystem(to)
              }}
            />
          </label>
          <label
            className="setting"
            title={
              enabled
                ? 'Manter juntos todos os componentes de cada grupo aberto, na ordem original.'
                : 'Requer ∧ Intro e ∧ Elim.'
            }
          >
            <input
              type="checkbox"
              checked={openIntro && enabled}
              disabled={!enabled}
              onChange={(e) => setOpenIntro(e.target.checked)}
            />
            Permitir abrir conjunções em ∧ Intro
          </label>
          <label className="setting">
            Preenchimento de conclusões
            <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
              {Object.entries(modes).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          {insertion && (
            <label className="setting">
              <input type="checkbox" checked={allow} onChange={(e) => setAllow(e.target.checked)} />{' '}
              Habilitar Inserir suportes em → Intro e ∧ Intro
            </label>
          )}
        </>
      )}
      {dirtyWarning}
      <div className="actions">
        <button onClick={closeDialog}>Cancelar</button>
        {!own && <span className="selected-title">Seleção · {exercises[pick].name}</span>}
        <button className="primary" onClick={begin}>
          {sameFile ? 'Recomeçar' : 'Começar'}
        </button>
      </div>
    </Dialog>
  )
}

type Attempt = { proof: Proof; name: string; locked: boolean }
function frameFor({ proof, name, locked }: Attempt) {
  const initial = startFrame(proof)
  if (!locked && name === exampleName) {
    const rows = indexProof(proof).rows
    initial.focusID = rows[0].line.id
    initial.checked = rows.map((r) => r.line.id)
    initial.all = true
  }
  initial.reopened = locked && !!name
  return initial
}
const savedText = (proof: Proof, name: string) => (proof.version === 2 && !name ? '' : saveText(proof))
function ProofFile({
  file,
  open,
  fail,
}: {
  file: React.RefObject<HTMLInputElement | null>
  open: (proof: Proof, name: string, locked: boolean) => void
  fail: (message: string) => void
}) {
  return (
    <input
      type="file"
      hidden
      ref={file}
      accept=".json,application/json"
      onChange={async (e) => {
        const f = e.target.files?.[0]
        e.target.value = ''
        if (!f) return
        try {
          if (f.size > 5000000) throw Error('O arquivo é maior que 5 MB.')
          open(readProof(await f.text()), f.name, true)
        } catch (error) {
          fail('Não foi possível abrir. ' + msg(error))
        }
      }}
    />
  )
}
function ReferenceButtons({ show }: { show: (which: 'keys' | 'help') => void }) {
  return (
    <div className="references">
      <button
        className="shortcuts"
        onClick={(e) => {
          e.currentTarget.focus({ preventScroll: true })
          show('keys')
        }}
      >
        <Keyboard />
        Atalhos
      </button>
      <button
        className="help"
        onClick={(e) => {
          e.currentTarget.focus({ preventScroll: true })
          show('help')
        }}
      >
        <CircleHelp />
        Ajuda
      </button>
    </div>
  )
}
function ReferenceDialog({
  modal,
  close,
  profile,
}: {
  modal: Modal | null
  close: () => void
  profile: Profile
}) {
  if (modal === 'about') {
    const repo = 'https://github.com/danieldurantepa/provas'
    const external = { target: '_blank', rel: 'noopener noreferrer' }
    return (
      <Dialog title="Sobre o Provas" close={close}>
        <section className="about">
          <Emblem />
          <h3>Provas</h3>
          <small>{release}</small>
          <p>
            Editor didático de provas em dedução natural no estilo Fitch, para o ensino e a aprendizagem
            de lógica. Versão atual dedicada à lógica proposicional, com suporte aos sistemas de{' '}
            <i>Language, Proof and Logic</i> e <SystemName profile={PT} />.
          </p>
          <div className="about-links">
            <a {...external} href={repo}>
              Projeto no GitHub
            </a>
            <a {...external} href={repo + '/releases/latest'}>
              Última versão
            </a>
          </div>
          <p className="author-name">
            <strong>Daniel Durante</strong>
            <br />
            Departamento de Filosofia
            <br />
            Universidade Federal do Rio Grande do Norte
          </p>
          <div className="about-links">
            <a {...external} href="https://www.danieldurante.net.br/">
              Página do autor
            </a>
            <a {...external} href="https://philpapers.org/archive/MAGPTN.pdf">
              Para Tod<i>x</i>s – Natal
            </a>
          </div>
          <p className="copyright">
            © 2026 Daniel Durante. Software livre sob a{' '}
            <a {...external} href={repo + '/blob/main/LICENSE'}>
              Licença Pública Geral GNU, versão 3
            </a>
            .
          </p>
          <Credits />
        </section>
      </Dialog>
    )
  }
  if (modal === 'keys')
    return (
      <Dialog title="Atalhos" close={close}>
        <ShortcutPanel />
      </Dialog>
    )
  if (modal === 'help')
    return (
      <Dialog title="Como usar o Provas" close={close}>
        <Guide profile={profile} insertion={insertion} />
      </Dialog>
    )
  return null
}

function aboutTrigger(trigger: HTMLElement, detail: number) {
  trigger.focus({ preventScroll: true })
  trigger.toggleAttribute('data-about-pointer', detail > 0)
}
export function App() {
  useButtonHints()
  useEffect(() => {
    document.title = 'Provas ' + release + ' · Dedução natural'
    // D60.2. Um toque pode manter :hover inclusive depois de retirar a citação.
    // Os MouseEvents sintéticos não devem ser tratados como trackpad.
    function pointer(e: PointerEvent) {
      const root = document.documentElement
      if (e.pointerType === 'mouse') root.removeAttribute('data-touch')
      else if (e.type === 'pointerdown') root.setAttribute('data-touch', '')
    }
    document.addEventListener('pointerdown', pointer, true)
    document.addEventListener('pointermove', pointer, true)
    return () => {
      document.removeEventListener('pointerdown', pointer, true)
      document.removeEventListener('pointermove', pointer, true)
    }
  }, [])
  const [initial, launch] = useState<Attempt | null>(null)
  return initial ? <Editor initial={initial} /> : <Home launch={launch} />
}
function Home({ launch }: { launch: (initial: Attempt) => void }) {
  const [profile, setProfile] = useState<Profile>(LPL)
  const [modal, dialog] = useState<Modal | null>(null)
  const [own, setOwn] = useState(false)
  const [warning, warn] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const close = () => dialog(null)
  const replace = (proof: Proof, name = '', locked = false) => launch({ proof, name, locked })
  function choose(custom: boolean) {
    warn('')
    setOwn(custom)
    dialog('new')
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (modal || e.defaultPrevented || e.isComposing || !(e.metaKey || e.ctrlKey)) return
      if (e.key.toLowerCase() === 's') e.preventDefault()
      if (e.key.toLowerCase() === 'o') {
        e.preventDefault()
        if (!e.repeat) file.current?.click()
      }
    }
    document.addEventListener('keydown', keys)
    return () => document.removeEventListener('keydown', keys)
  }, [modal])
  return (
    <main className="home">
      <nav className="top">
        <button
          className="brand"
          aria-label="Sobre o Provas"
          onClick={(e) => {
            aboutTrigger(e.currentTarget, e.detail)
            dialog('about')
          }}
        >
          <Emblem />
          <strong>Provas</strong>
        </button>
        <div className="profile">
          <label>
            Sistema <Systems value={profile} select={setProfile} label="Sistema" />
          </label>
        </div>
        <button className="save" data-key={hints.save} disabled>
          <Save />
          Salvar
        </button>
        <ProofFile file={file} open={replace} fail={warn} />
      </nav>
      <div className="toolbar" aria-label="Comandos de prova">
        <div className="group undo">
          <button disabled data-key={hints.undo} aria-label="Desfazer">
            <Undo2 />
          </button>
          <button disabled data-key={hints.redo} aria-label="Refazer">
            <Redo2 />
          </button>
        </div>
        <div className="group commands">
          <button disabled data-key={hints.after}>
            <Plus />
            Novo passo
          </button>
          <button disabled data-key={hints.start}>
            <Emblem />
            Nova subprova
          </button>
          <button disabled data-key={hints.close}>
            <CornerDownLeft />
            Encerrar subprova
          </button>
          <button disabled data-key={hints.remove}>
            <Trash2 />
            Excluir passo
          </button>
        </div>
        <div className="group verify">
          <button disabled data-key={hints.check}>
            <Check />
            Verificar passo
          </button>
          <button disabled data-key={hints.whole}>
            <CheckCheck />
            Verificar prova
          </button>
        </div>
      </div>
      <div className="welcome">
        <section>
          <div className="welcome-title">
            <Emblem />
            <span>Dedução natural</span>
          </div>
          <h1>Como quer começar?</h1>
          <div className="paths">
            <button aria-label="Escolher exercício" onClick={() => choose(false)}>
              <BookOpen />
              <span>
                Escolher exercício<small>30 por níveis e 24 complementares</small>
              </span>
              <ArrowRight />
            </button>
            <button aria-label="Insira seu argumento" onClick={() => choose(true)}>
              <FilePlus2 />
              <span>
                Insira seu argumento<small>Defina as premissas e a conclusão</small>
              </span>
              <ArrowRight />
            </button>
            <button aria-label="Abrir prova" data-key={hints.open} onClick={() => file.current?.click()}>
              <FolderOpen />
              <span>
                Abrir prova<small>Retome um arquivo .json</small>
              </span>
              <ArrowRight />
            </button>
          </div>
          <button className="example" onClick={() => replace(peirce(profile), exampleName)}>
            <ListTree />
            Ver exemplo de prova
          </button>
          {warning && (
            <p className="warning" role="alert">
              {warning}
            </p>
          )}
        </section>
      </div>
      <footer>
        <small>{release}</small>
        <ReferenceButtons show={dialog} />
      </footer>
      {modal === 'new' && (
        <NewExercise profile={profile} initialOwn={own} closeDialog={close} replace={replace} />
      )}
      <ReferenceDialog modal={modal} close={close} profile={profile} />
    </main>
  )
}
function Editor({ initial }: { initial: Attempt }) {
  const [frame, setFrame] = useState(() => frameFor(initial))
  const { proof: p, checked, focusID, all } = frame
  const report = useMemo(() => verify(p), [p]),
    { book, finished, winner, groups, extra, open, results } = report
  const current = book.byID.get(focusID) ?? book.rows.at(-1)!
  const active = current.line
  const [sourceTitle, setSourceTitle] = useState(initial.name.replace(/\.json$/i, ''))
  const problem = statement(p)
  const title = (p.version === 2 && sourceTitle) || problem.name
  const [pendingSwitch, setPendingSwitch] = useState<ReturnType<typeof switchSystem> | null>(null)
  const undo = useRef<Frame[]>([]),
    redo = useRef<Frame[]>([])
  const saved = useRef(savedText(initial.proof, initial.name)),
    dirty = saveText(p) !== saved.current
  // D39. A visualização não altera o histórico, o JSON nem a seleção lógica.
  // O foco que um clique deixa num botão não é uma escolha do botão por Tab.
  const clickedControl = useRef<Element | null>(null)
  const [virtual, setVirtual] = useTouchKeyboard()
  const [reading, setReading] = useState(false)
  const [focusRequest, requestFocus] = useState<{ id: string; caret?: number } | null>({
    id: frame.focusID,
  })
  const [writing, setWriting] = useState(false)
  const [name, setName] = useState('')
  const [afterCopy, setAfterCopy] = useState(false)
  const documentName = useRef(initial.name)
  const [denial, setDenial] = useState('')
  const blocked = (message: string) => {
    say('')
    setDenial(message)
  }
  const [zoom, setZoom] = useState(100)
  const [notice, say] = useState('')
  const [modal, dialog] = useState<Modal | null>(null)
  // A origem da tentativa sobrevive a editar, salvar, desfazer e recomeçar.
  // A indicação A verificar vale só até a primeira conferência.
  const [fromFile, setFromFile] = useState(initial.locked)
  const incoming = useRef<Attempt | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const lastEdit = useRef({ id: '', time: 0 })
  const firstBad = book.rows.find((r) => results.get(r.line.id)?.state !== 'ok')
  const scope = current.path.at(-1)
  const enclosing = scope ? book.blocks.get(scope) : undefined
  // D61.1. Apagar a continuação não reabre o bloco. Na última linha,
  // permita sair dele de novo, sempre para o nível imediatamente externo.
  const canExit =
    !reading && !!enclosing && (enclosing.block.open || enclosing.last.line.id === active.id)
  const canDelete = active.kind !== 'premise'
  const [waiting, setWaiting] = useState<Request | null>(null)
  const pendingRequest =
    applies(book, waiting) && waiting.id === active.id ? plan(book, current).message : ''
  const source =
    !reading &&
    p.help !== 'manual' &&
    active.rule === '∧ Elim' &&
    !active.text.trim() &&
    active.refs.length === 1
      ? application(book, current)
      : null
  const selecting = source && !source.error && !source.missing ? source.parents[0] : undefined
  const suggestion = !reading && p.help === 'instant' ? preview(book, current) : ''
  const canSupport =
    insertion &&
    p.supports &&
    !!active.rule &&
    book.allowed.includes(active.rule) &&
    ((active.rule === '→ Intro' && current.tree?.op === '→' && !active.refs.length) ||
      (active.rule === '∧ Intro' && current.tree?.op === '∧'))
  const selected = checked.includes(active.id) ? results.get(active.id) : undefined
  // Aplicar o foco assim que o novo campo existir. Um quadro atrasado
  // poderia desfazer uma seleção que o usuário já começou a substituir.
  const stepTo = (id: string, caret?: number) => requestFocus({ id, caret })
  useLayoutEffect(() => {
    if (!focusRequest) return
    const el = inputOf(focusRequest.id)
    if (!el || document.querySelector('dialog[open]')) return
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'nearest' })
    const pos = focusRequest.caret ?? el.value.length
    position(el, pos)
  }, [focusRequest])
  function toggleKeyboard() {
    if (reading || virtual === null) return
    const prior = active.kind === 'premise' ? null : inputOf(active.id)
    const range =
      prior &&
      ([prior.selectionStart, prior.selectionEnd, prior.selectionDirection === 'backward'] as const)
    if (virtual) requestKeyboard('hide')
    prior?.blur()
    // D60.3. Trocar efetivamente o campo dentro do gesto. O controle anterior
    // não pode mais receber digitação atrasada depois do bloqueio.
    flushSync(() => setVirtual(!virtual))
    const next = inputOf(active.id)
    if (!next || !range) return
    if (virtual) {
      // A linha conserva o foco lógico. Nenhuma área de texto recebe foco.
      next.closest<HTMLElement>('.formula-entry')?.focus({ preventScroll: true })
      position(next, ...range)
    } else {
      next.focus({ preventScroll: true })
      position(next, ...range)
      requestKeyboard('show')
    }
  }
  function read() {
    setDenial('')
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    lastEdit.current.id = ''
    say('')
    setReading(true)
  }
  function resume(r: Row = current) {
    setReading(false)
    focus(r)
    stepTo(r.line.id)
  }
  const focus = (r: Row) => {
    setDenial('')
    setReading(false)
    if (r.line.id !== active.id) {
      say('')
      lastEdit.current.id = ''
      const ended = crossedBlocks(book, r)
      if (ended.length) {
        const next = structuredClone(p)
        const nb = indexProof(next)
        for (const span of ended) nb.blocks.get(span.block.id)!.block.open = false
        setWaiting(null)
        push({ proof: next, focusID: r.line.id, checked: retained(p, next, checked), all: false })
      } else setFrame((prev) => ({ ...prev, focusID: r.line.id }))
    }
  }
  function push(next: Frame, typing = '') {
    const t = Date.now()
    if (!typing || typing !== lastEdit.current.id || t - lastEdit.current.time > 700) {
      undo.current.push(frame)
      if (undo.current.length > 160) undo.current.shift()
    }
    lastEdit.current = { id: typing, time: t }
    redo.current = []
    setFrame(next)
  }
  function finishEditing() {
    if (!applies(book, waiting)) setWaiting(null)
  }
  function change(fn: Change, target = active.id, typing = false, request = false) {
    if (reading) return
    setDenial('')
    say('')
    try {
      const next = structuredClone(p),
        nb = indexProof(next),
        r = nb.byID.get(target)!
      let dest = fn(next, nb, r) || target
      if (
        next.help === 'instant' &&
        !typing &&
        r.line.kind === 'step' &&
        dest === r.line.id &&
        r.line.rule !== '∧ Intro'
      )
        fill(nb, r)
      if (!typing) {
        const after = indexProof(next)
        const keep = applies(book, waiting) && applies(after, waiting)
        const cited = JSON.stringify(active.refs) !== JSON.stringify(r.line.refs)
        if (request || (keep && waiting?.id === target && cited)) {
          const outcome = completeRequest(after, after.byID.get(target)!)
          setWaiting(outcome.waiting)
          if (outcome.focus) dest = outcome.focus
          else if (!outcome.waiting) say('Todos os suportes necessários estão selecionados.')
        } else if (!keep) setWaiting(null)
      }
      if (saveText(next) !== saveText(p))
        push(
          { proof: next, focusID: dest, checked: retained(p, next, checked), all: false },
          typing ? target : '',
        )
      if (!typing) stepTo(dest)
    } catch (e) {
      blocked(msg(e))
    }
  }
  function history(back: boolean) {
    if (reading) return
    const from = back ? undo : redo,
      to = back ? redo : undo
    setDenial('')
    const item = from.current.pop()
    if (!item) return
    lastEdit.current.id = ''
    to.current.push(frame)
    setWaiting(null)
    setFrame(item)
    say(back ? 'Alteração desfeita.' : 'Alteração refeita.')
    stepTo(item.focusID)
  }
  function check(whole: boolean) {
    if (reading) return
    setDenial('')
    say('')
    lastEdit.current.id = ''
    const next = structuredClone(p)
    fillOnCheck(next, whole ? undefined : active.id)
    if (!applies(indexProof(next), waiting)) setWaiting(null)
    const ids = whole
      ? book.rows.map((x) => x.line.id)
      : [...new Set([...retained(p, next, checked), active.id])]
    const changed = saveText(next) !== saveText(p)
    const result = { proof: next, checked: ids, all: whole || (!changed && all), focusID: active.id }
    if (changed) push(result)
    else setFrame(result)
    if (whole) {
      const v = verify(next)
      const issue = v.book.rows.find((r) => v.results.get(r.line.id)?.state !== 'ok')
      if (issue) {
        setFrame((f) => ({ ...f, focusID: issue.line.id }))
        stepTo(issue.line.id)
      }
    }
  }
  function askRemove() {
    if (!canDelete) return
    if (active.kind === 'hyp' && enclosing && enclosing.block.items.length > 1) dialog('remove')
    else change(remove)
  }
  const newStep = (before = false) => change((p, _, r) => insert(p, r, before))
  const openSubproof = () => change((p, _, r) => start(p, r))
  const closeSubproof = () => change((_, b, r) => close(b, r))
  const openNew = () => dialog('new')
  function load(next: Proof, filename: string, locked: boolean) {
    setSourceTitle(filename ? filename.replace(/\.json$/i, '') : locked ? sourceTitle : '')
    setFromFile(locked)
    setDenial('')
    documentName.current = filename
    incoming.current = null
    setReading(false)
    setWaiting(null)
    const initial = frameFor({ proof: next, name: filename, locked })
    saved.current = savedText(next, filename)
    undo.current = []
    redo.current = []
    lastEdit.current.id = ''
    setFrame(initial)
    dialog(null)
    say('')
    stepTo(initial.focusID)
  }
  function applySwitch(next: Proof) {
    setPendingSwitch(null)
    dialog(null)
    setDenial('')
    setWaiting(null)
    if (!dirty && p.version === 1 && !documentName.current) {
      load(next, '', false)
    } else {
      push({ proof: next, focusID, checked: [], all: false })
      say('Sistema alterado. Verifique novamente a prova.')
    }
  }
  function chooseSystem(to: Profile) {
    if (fromFile || p.profile === to) return
    if (sourceTitle === exampleName && saveText(p) === saveText(peirce(p.profile))) {
      load(peirce(to), exampleName, false)
      return
    }
    const result = switchSystem(p, to)
    if (result.affected.length) {
      setPendingSwitch(result)
      dialog('system')
    } else applySwitch(result.proof)
  }
  function proceed() {
    const next = incoming.current
    if (next) load(next.proof, next.name, next.locked)
  }
  function replace(next: Proof, filename = '', locked = !!filename) {
    if (!dirty) return load(next, filename, locked)
    incoming.current = { proof: next, name: filename, locked }
    dialog('replace')
  }
  function pdfFor(filename: string) {
    const ownArgument = p.version === 2 && (fromFile || sourceTitle !== exampleName)
    const heading = filename.replace(/\.pdf$/i, '').normalize('NFC')
    return proofPdf(p, ownArgument && heading.trim() ? heading : title)
  }
  async function exportPDF() {
    if (writing) return
    setDenial('')
    setWriting(true)
    const filename = pdfName(documentName.current || title)
    try {
      const outcome = await saveAs(pdfFor, filename)
      if (outcome.result === 'unavailable') {
        setName(filename.replace(/\.pdf$/i, ''))
        dialog('pdf')
      } else
        say(
          outcome.result === 'saved'
            ? 'PDF exportado em “' + outcome.name + '”.'
            : 'Exportação cancelada.',
        )
    } catch (e) {
      blocked('Falha ao exportar PDF. ' + msg(e))
    } finally {
      setWriting(false)
    }
  }
  function askDownload(andOpen = false) {
    setName((documentName.current || title).replace(/\.json$/i, ''))
    setAfterCopy(andOpen)
    dialog('download')
  }
  async function save(andOpen = false) {
    if (writing) return
    setDenial('')
    const data = saveText(p)
    setWriting(true)
    dialog(null)
    try {
      const outcome = await saveAs(data, jsonName(documentName.current || title))
      if (outcome.result === 'unavailable') {
        askDownload(andOpen)
        return
      }
      if (outcome.result === 'cancelled') {
        say('Salvamento cancelado. A prova atual foi mantida.')
        return
      }
      saved.current = data
      documentName.current = outcome.name
      if (andOpen) proceed()
      else say('Prova salva em “' + outcome.name + '”.')
    } catch {
      blocked(
        'Não foi possível salvar. A prova foi mantida. Tente de novo ou use Arquivo › Baixar cópia.',
      )
    } finally {
      setWriting(false)
    }
  }
  function requestCopy() {
    if (modal === 'pdf') {
      try {
        downloadCopy(pdfFor(pdfName(name)), name)
        say('Download do PDF solicitado.')
      } catch (e) {
        blocked(msg(e))
      }
      dialog(null)
      return
    }
    downloadCopy(saveText(p), name)
    setName(jsonName(name))
    // O navegador não informa se a transferência chegou ao destino.
    dialog('confirmCopy')
  }
  function confirmCopy() {
    documentName.current = name
    saved.current = saveText(p)
    if (afterCopy) proceed()
    else {
      dialog(null)
      say('Cópia confirmada.')
    }
  }
  function addText(s: string) {
    if (active.kind === 'premise') {
      blocked('Premissa fixa. Selecione uma linha editável.')
      return
    }
    const el = inputOf(active.id)
    const from = el?.selectionStart ?? active.text.length,
      to = el?.selectionEnd ?? from
    const { text, caret } = insertAt(active.text, from, to, s)
    applyText(text, caret)
  }
  function applyText(text: string, caret: number) {
    change(
      (_, __, r) => {
        r.line.text = text
      },
      active.id,
      true,
    )
    lastEdit.current.id = ''
    stepTo(active.id, caret)
  }
  async function copyGoal() {
    if (active.kind !== 'premise' && !active.text.trim()) {
      change((_, __, r) => {
        r.line.text = p.goal
      })
      return
    }
    try {
      await navigator.clipboard.writeText(p.goal)
      say('Conclusão copiada. Cole-a em um passo editável.')
    } catch {
      blocked('Selecione um passo vazio e clique novamente em copiar.')
    }
  }
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    const outside = (e: PointerEvent) => {
      clickedControl.current = e.target instanceof Element ? e.target.closest('button, summary') : null
      document.querySelectorAll<HTMLDetailsElement>('details.menu[open]').forEach((d) => {
        if (!d.contains(e.target as Node)) d.open = false
      })
    }
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Tab') clickedControl.current = null
      if (modal || writing || e.defaultPrevented || e.isComposing || e.keyCode === 229) return
      const target = e.target instanceof Element ? e.target : null
      const native = target?.closest('select, input, textarea:not(.formula), [contenteditable=true]')
      const menuOpen = document.querySelector('details.menu[open], .rule-popup')
      // D57. O destino é a linha em foco, mesmo sem cursor na fórmula.
      // Enter ainda ativa um controle alcançado pelo teclado.
      if (!reading && !native && !menuOpen) {
        const command = editorCommand(e)
        const control = target?.closest('button, summary')
        if (
          command === 'after' &&
          control &&
          (control !== clickedControl.current || control.closest('.rule-box'))
        )
          return
        if (command) {
          e.preventDefault()
          if (e.repeat) return
          switch (command) {
            case 'after':
              newStep()
              break
            case 'before':
              if (active.kind === 'step') newStep(true)
              break
            case 'check':
              check(false)
              break
            case 'whole':
              check(true)
              break
            case 'start':
              openSubproof()
              break
            case 'close':
              if (canExit) closeSubproof()
              break
            case 'remove':
              askRemove()
              break
          }
          return
        }
      }
      if (!native && !menuOpen && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault()
          const i = current.number - 1 + (e.key === 'ArrowUp' ? -1 : 1)
          const dest = book.rows[i]
          if (dest || reading) resume(dest || current)
          return
        }
        if (e.key === 'Escape') {
          e.preventDefault()
          if (reading) resume()
          else read()
          return
        }
      }
      if (e.key === 'Escape') {
        document.querySelectorAll<HTMLDetailsElement>('details').forEach((d) => (d.open = false))
        say('')
      }
      if (e.metaKey || e.ctrlKey) {
        if (e.key.toLowerCase() === 'z') {
          e.preventDefault()
          history(!e.shiftKey)
        }
        if (e.key.toLowerCase() === 's') {
          e.preventDefault()
          void save()
        }
        if (e.key.toLowerCase() === 'o') {
          e.preventDefault()
          file.current?.click()
        }
      }
    }
    addEventListener('beforeunload', leave)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', keys)
    return () => {
      removeEventListener('beforeunload', leave)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', keys)
    }
  })
  // D19 e D49.2. O estado do exercício independe do foco e da visualização.
  const achieved = all && !!winner
  const status = achieved ? 'Demonstrada' : frame.reopened ? 'A verificar' : 'Em aberto'
  const reopenedHint = 'Arquivo aberto. Clique em Verificar prova para conferir esta tentativa.'
  const reviewMessage = extra.length
    ? 'Conclusão demonstrada. Exercício em aberto. Retire os passos excedentes: ' +
      extra.join(', ') +
      '.'
    : firstBad
      ? (winner ? 'Conclusão demonstrada. Exercício em aberto. ' : '') +
        (reading || current !== firstBad ? 'Linha ' + firstBad.number + '. ' : '') +
        results.get(firstBad.line.id)!.message
      : open.length
        ? 'Encerre a subprova que começa na linha ' + open[0].first.number + '.'
        : finished
          ? 'Prova verificada.' +
            (report.regrouped
              ? ' O agrupamento de ∧ difere, mas a ordem e as repetições coincidem com a conclusão.'
              : '') +
            (groups.length ? ' Há passos dispensáveis. A retirada é opcional.' : '')
          : 'A conclusão ainda não foi demonstrada no nível principal.'
  const scopeMessage = enclosing
    ? 'Sob ' + current.path.map((b) => book.blocks.get(b)!.first.line.text || '…').join(', ') + '.'
    : 'No nível principal.'
  const initialHint =
    problem.premises.length === 0
      ? 'Comece com Nova subprova ou copie a conclusão para construir a prova de trás para a frente.'
      : 'Clique nos números das linhas para citar suportes. Clique em uma fórmula para editá-la.'
  const message =
    denial ||
    notice ||
    pendingRequest ||
    (!active.text && !selected && (active.rule === '∨ Intro' || active.rule === '⊥ Elim')
      ? 'Escreva a conclusão desejada. Os suportes não determinam uma fórmula única.'
      : '') ||
    (selecting
      ? 'Clique no componente destacado que deseja extrair da linha ' +
        selecting.number +
        ' ou escreva a conclusão.'
      : '') ||
    (suggestion ? 'Você pode citar mais linhas, aceitar a sugestão ou escrever outra fórmula.' : '') ||
    (all ? reviewMessage : '') ||
    selected?.message ||
    (frame.reopened ? reopenedHint : '') ||
    (book.rows.length === problem.premises.length + 1 && !active.text
      ? initialHint
      : active.kind === 'hyp'
        ? 'Escreva a hipótese. Use Novo passo ou abra outra subprova.'
        : active.kind === 'premise'
          ? 'Esta premissa é fixa. Selecione um passo para trabalhar.'
          : scopeMessage + ' Selecione suportes pelos números das linhas anteriores.')
  const deleteButton = (
    <button
      data-key={hints.remove}
      onClick={askRemove}
      disabled={reading || !canDelete}
      className="danger"
    >
      <Trash2 />
      {active.kind === 'hyp' ? 'Excluir subprova' : 'Excluir passo'}
    </button>
  )
  const closeDialog = () => dialog(null)
  return (
    <main
      onBlurCapture={(e) => {
        if (e.target instanceof HTMLTextAreaElement) finishEditing()
      }}
      inert={writing}
      onClickCapture={(e) => {
        if (
          denial &&
          e.target instanceof Element &&
          e.target.closest('button,summary,select,textarea,.step')
        )
          setDenial('')
      }}
      className={reading ? 'reading' : ''}
    >
      <nav className="top">
        <button
          className="brand"
          aria-label="Sobre o Provas"
          onClick={(e) => {
            aboutTrigger(e.currentTarget, e.detail)
            dialog('about')
          }}
        >
          <Emblem />
          <strong>Provas</strong>
        </button>
        <Menu label="Arquivo">
          <button onClick={openNew}>
            <FilePlus2 />
            Novo exercício…
          </button>
          <button data-key={hints.open} onClick={() => file.current?.click()}>
            <FolderOpen />
            Abrir prova…
          </button>
          <button data-key={hints.save} onClick={() => void save()}>
            <Save />
            Salvar prova…
          </button>
          <button onClick={() => void exportPDF()}>
            <Download />
            Exportar PDF…
          </button>
          <button onClick={() => askDownload()}>
            <Download />
            Baixar cópia…
          </button>
          <hr />
          <button
            onClick={(e) => {
              const trigger = e.currentTarget.closest('details')?.querySelector('summary')
              if (trigger) aboutTrigger(trigger, e.detail)
              dialog('about')
            }}
          >
            <Info /> Sobre o Provas
          </button>
        </Menu>
        <Menu label="Editar">
          <button
            data-key={hints.undo}
            onClick={() => history(true)}
            disabled={reading || !undo.current.length}
          >
            <Undo2 />
            Desfazer
          </button>
          <button
            data-key={hints.redo}
            onClick={() => history(false)}
            disabled={reading || !redo.current.length}
          >
            <Redo2 />
            Refazer
          </button>
          <button
            data-key={hints.before}
            onClick={() => newStep(true)}
            disabled={reading || active.kind !== 'step'}
          >
            <ArrowUp />
            Inserir antes
          </button>
          <button disabled={reading} data-key={hints.after} onClick={() => newStep()}>
            <ArrowDown />
            Inserir depois
          </button>
          {deleteButton}
        </Menu>
        <Menu label="Prova">
          <button data-key={hints.view} onClick={() => (reading ? resume() : read())}>
            {reading ? <Pencil /> : <Eye />}
            {reading ? 'Voltar à edição' : 'Visualizar prova'}
          </button>
          <button onClick={() => replace(peirce(p.profile), exampleName, false)}>
            <ListTree />
            Exemplo de prova
          </button>
          <button onClick={() => dialog('info')}>
            <Settings2 />
            Condições do exercício
          </button>
          <button onClick={() => dialog('report')} disabled={!all}>
            <CheckCheck />
            Revisar prova
          </button>
          <button onClick={() => dialog('analysis')} disabled={!all || !finished}>
            <ListTree />
            Analisar dependências
          </button>
          <button onClick={() => replace(restart(p), '', fromFile)}>
            <RotateCcw />
            Recomeçar
          </button>
        </Menu>
        <button
          onClick={fromFile ? () => dialog('info') : openNew}
          className="exercise"
          aria-description={fromFile ? 'Consultar condições do arquivo' : 'Escolher exercício e ajudas'}
        >
          <span>{title}</span>
          {fromFile ? <LockKeyhole size={15} /> : <ChevronDown size={15} />}
        </button>
        <div
          className="profile"
          title={fromFile ? 'Sistema definido pelo arquivo' : 'Sistema de dedução natural'}
        >
          <Systems value={p.profile} select={chooseSystem} label="Sistema" disabled={fromFile} />
          <span>· &nbsp;{book.canOpen ? '∧ Intro ampliada' : 'Estrita'}</span>
        </div>
        <button
          className="save"
          data-key={hints.save}
          onClick={() => void save()}
          aria-description="Escolher nome e local para salvar a prova"
        >
          <Save size={17} />
          Salvar{dirty && <i />}
        </button>
        <ProofFile file={file} open={replace} fail={blocked} />
      </nav>
      <div className="toolbar" inert={reading}>
        <div className="group undo">
          <button
            aria-label="Desfazer"
            disabled={reading || !undo.current.length}
            data-key={hints.undo}
            onClick={() => history(true)}
          >
            <Undo2 />
          </button>
          <button
            aria-label="Refazer"
            disabled={reading || !redo.current.length}
            data-key={hints.redo}
            onClick={() => history(false)}
          >
            <Redo2 />
          </button>
        </div>
        <div className="group commands">
          <div className="split">
            <button disabled={reading} data-key={hints.after} onClick={() => newStep()}>
              <Plus />
              Novo passo
            </button>
            <Menu label={<span className="a11y">Mais opções de passo</span>}>
              <button
                data-key={hints.before}
                onClick={() => newStep(true)}
                disabled={reading || active.kind !== 'step'}
              >
                Inserir antes
              </button>
              <button disabled={reading} data-key={hints.after} onClick={() => newStep()}>
                Inserir depois
              </button>
              <button
                className="danger"
                data-key={hints.remove}
                onClick={askRemove}
                disabled={reading || !canDelete}
              >
                Excluir {active.kind === 'hyp' ? 'subprova' : 'passo'}
              </button>
            </Menu>
          </div>
          <button data-key={hints.start} onClick={openSubproof}>
            <Emblem />
            Nova subprova
          </button>
          <button data-key={hints.close} onClick={closeSubproof} disabled={!canExit}>
            <CornerDownLeft />
            Encerrar subprova
          </button>
          {deleteButton}
          {insertion && (
            <button
              disabled={!canSupport}
              aria-description="Escreva a conclusão e escolha → Intro ou ∧ Intro."
              onClick={() =>
                active.rule === '∧ Intro' ? change(() => {}, active.id, false, true) : change(supports)
              }
            >
              Inserir suportes
            </button>
          )}
        </div>
        <div className="group verify">
          <button className="outline" data-key={hints.check} onClick={() => check(false)}>
            <Check />
            Verificar passo
          </button>
          <button className="primary" data-key={hints.whole} onClick={() => check(true)}>
            <CheckCheck />
            Verificar prova
          </button>
        </div>
      </div>
      <div className="palette">
        <div className="symbols" inert={reading}>
          {symbols.map((s) => (
            <SymbolButton key={s} symbol={s} insert={addText} />
          ))}
          <Letters statement={[...problem.premises, problem.goal].join('\n')} insert={addText} />
        </div>
        {virtual !== null && (
          <TouchControls
            enabled={virtual}
            reading={reading}
            locked={active.kind === 'premise'}
            toggle={toggleKeyboard}
            edit={(op) => {
              const t = inputOf(active.id)
              if (t) {
                focusKeepingRange(t)
                move(t, op, applyText)
              }
            }}
          />
        )}
        <div className="zoom">
          <span>Zoom da prova</span>
          <button
            aria-label="Diminuir zoom"
            disabled={zoom <= 40}
            onClick={() => setZoom((z) => z - 10)}
          >
            <Minus />
          </button>
          <button aria-description="Restaurar zoom" onClick={() => setZoom(100)}>
            {zoom}%
          </button>
          <button
            aria-label="Aumentar zoom"
            disabled={zoom >= 200}
            onClick={() => setZoom((z) => z + 10)}
          >
            <Plus />
          </button>
        </div>
      </div>
      <ProofTable
        virtual={virtual}
        selecting={selecting}
        extract={(text) =>
          change((_, __, t) => {
            t.line.text = text
          })
        }
        suggestion={suggestion}
        reading={reading}
        blocked={blocked}
        read={read}
        resume={resume}
        report={report}
        current={current}
        checked={checked}
        zoom={zoom}
        focus={focus}
        cite={(r) => change((_, b, t) => selectSupport(b, t, r))}
        write={(r, v) =>
          change(
            (_, __, x) => {
              x.line.text = v
            },
            r.line.id,
            true,
          )
        }
        unref={(r, i) =>
          change((_, __, t) => {
            t.line.refs.splice(i, 1)
          }, r.line.id)
        }
        choose={(r, rule) =>
          change((_, __, x) => {
            x.line.rule = rule
          }, r.line.id)
        }
        inspect={(r) => {
          focus(r)
          dialog('detail')
        }}
      />
      <div className="objective">
        <strong>Conclusão</strong>
        <span className="math">{p.goal}</span>
        <button
          disabled={reading}
          aria-label="Copiar conclusão"
          aria-description="Copiar para o passo vazio ou para a área de transferência"
          onClick={copyGoal}
        >
          <Copy />
        </button>
        <span className={'completion' + (achieved && !finished ? ' needs-review' : '')}>
          <span className={'status' + (all && finished ? ' success' : '')}>
            {achieved ? finished ? <CircleCheck /> : <TriangleAlert /> : <Clock3 />}
            {status}
          </span>
          {achieved && <small>{finished ? 'Prova verificada' : 'Exercício em aberto'}</small>}
        </span>
      </div>
      <footer
        className={
          denial
            ? 'blocked'
            : notice
              ? ''
              : all && finished
                ? 'good'
                : (all && (firstBad || extra.length || open.length)) ||
                    (selected && selected.state !== 'ok')
                  ? 'attention'
                  : ''
        }
      >
        <div className="feedback">
          <strong>
            {denial ? (
              <>
                <TriangleAlert aria-hidden="true" />
                Atenção
              </>
            ) : reading ? (
              <>
                <Eye /> Visualização
              </>
            ) : all && finished ? (
              <CircleCheck />
            ) : (
              'Linha ' + current.number
            )}
          </strong>
          <span role="status">
            {reading
              ? denial ||
                notice ||
                (all && !finished
                  ? reviewMessage
                  : (all ? reviewMessage + ' ' : frame.reopened ? reopenedHint + ' ' : '') +
                    'Clique no fundo para voltar ao modo de edição.')
              : message}
          </span>
        </div>
        {suggestion && (
          <button className="accept-preview" onClick={() => change((_, b, r) => fill(b, r))}>
            Aceitar fórmula sugerida
          </button>
        )}
        {reading && (
          <button data-key={hints.view} className="backedit" onClick={() => resume()}>
            Voltar à edição
          </button>
        )}
        {all && (
          <button className="review" onClick={() => dialog('report')}>
            Revisar
          </button>
        )}
        <ReferenceButtons show={dialog} />
      </footer>
      <ReferenceDialog modal={modal} close={closeDialog} profile={p.profile} />
      {modal === 'info' && (
        <Dialog title="Condições do exercício" close={closeDialog}>
          <p>
            {title} · <SystemName profile={p.profile} /> ·{' '}
            {book.canOpen ? 'Ampliada apenas em ∧ Intro' : 'Modalidade estrita'}
          </p>

          <p>
            Regras lógicas permitidas ·{' '}
            {book.allowed.filter((r) => r !== 'Reit').join(', ') || 'Nenhuma'}.
          </p>
          <p>Uma conclusão no nível principal.</p>
          <p>
            Preenchimento de conclusões · {modes[p.help]}
            {insertion && (
              <>
                <br />
                Inserir suportes em → Intro e ∧ Intro · {p.supports ? 'Habilitado' : 'Desabilitado'}
              </>
            )}
          </p>
          <p>
            {fromFile
              ? 'As condições do arquivo estão bloqueadas. Recomeçar preserva todas as restrições.'
              : 'As condições ficam fixas nesta prova. Para usar outras ajudas, abra um novo exercício.'}
          </p>
          <button className="primary" onClick={openNew}>
            Novo exercício
          </button>
        </Dialog>
      )}
      {modal === 'detail' && (
        <Dialog title={'Linha ' + current.number} close={closeDialog}>
          <p className="math">{active.text || '—'}</p>
          <p>{selected?.message}</p>
          {selected?.errors.length ? <p>Erros · {selected.errors.join(', ')}</p> : null}
          {selected?.pending.length ? <p>Pendências · {selected.pending.join(', ')}</p> : null}
          <p>{scopeMessage}</p>
        </Dialog>
      )}
      {modal === 'system' && pendingSwitch && (
        <Dialog title="Trocar de sistema" close={closeDialog}>
          <p>
            Em <SystemName profile={pendingSwitch.proof.profile} />,{' '}
            {p.profile === LPL
              ? 'a retirada direta da dupla negação'
              : 'a prova indireta em um único passo'}{' '}
            não está disponível.
          </p>
          <p>
            As fórmulas serão mantidas. Será preciso refazer a justificação{' '}
            {pendingSwitch.affected.length === 1 ? 'da linha' : 'das linhas'}{' '}
            {pendingSwitch.affected.join(', ')}. Você pode desfazer a troca.
          </p>
          <div className="actions">
            <button onClick={closeDialog}>Cancelar</button>
            <button className="primary" onClick={() => applySwitch(pendingSwitch.proof)}>
              Trocar sistema
            </button>
          </div>
        </Dialog>
      )}
      {modal === 'new' && (
        <NewExercise
          profile={p.profile}
          proof={p}
          fromFile={fromFile}
          dirty={dirty}
          closeDialog={closeDialog}
          replace={replace}
        />
      )}
      {(modal === 'download' || modal === 'pdf') && (
        <Dialog title={modal === 'pdf' ? 'Exportar PDF' : 'Baixar cópia'} close={closeDialog}>
          <p>Escolha o nome do arquivo. O navegador define onde colocar o download.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              requestCopy()
            }}
          >
            <label className="setting">
              Nome da prova
              <input
                type="text"
                autoFocus
                required
                maxLength={140}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onFocus={(e) => e.target.select()}
              />
            </label>
            <small>
              O editor acrescenta a extensão {modal === 'pdf' ? '.pdf' : '.json'} se necessário.
            </small>
            <div className="actions">
              <button type="button" onClick={closeDialog}>
                Cancelar
              </button>
              <button
                type="submit"
                className="primary"
                disabled={!name.trim().replace(/\.(json|pdf)$/i, '') || /[\\/]/.test(name)}
              >
                Baixar
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {modal === 'confirmCopy' && (
        <Dialog title="Conferir a cópia" close={closeDialog}>
          <p>
            Confirme que o arquivo <b>{name}</b> foi salvo antes de{' '}
            {afterCopy ? 'trocar de prova' : 'marcar a prova como salva'}.
          </p>
          <div className="actions">
            <button onClick={closeDialog}>Voltar sem confirmar</button>
            <button className="primary" onClick={confirmCopy}>
              {afterCopy ? 'Confirmar e abrir' : 'Confirmar'}
            </button>
          </div>
        </Dialog>
      )}
      {modal === 'replace' && (
        <Dialog title="Trocar de prova?" close={closeDialog}>
          <p>A prova atual tem alterações sem salvar.</p>
          <div className="actions">
            <button onClick={closeDialog}>Cancelar</button>
            <button className="danger" onClick={proceed}>
              Descartar e abrir
            </button>
            <button className="primary" onClick={() => void save(true)}>
              Salvar e abrir
            </button>
          </div>
        </Dialog>
      )}
      {modal === 'remove' && enclosing && (
        <Dialog title="Excluir subprova?" close={closeDialog}>
          <p>
            Linhas {book.label(enclosing.block.id)}. Serão excluídas{' '}
            {enclosing.last.number - enclosing.first.number + 1} linhas, incluindo{' '}
            {[...book.blocks.values()].filter((b) => b.path.includes(enclosing.block.id)).length}{' '}
            subprova(s) interna(s).
          </p>
          <div className="actions">
            <button onClick={closeDialog}>Cancelar</button>
            <button
              className="danger"
              onClick={() => {
                closeDialog()
                change(remove)
              }}
            >
              Excluir subprova
            </button>
          </div>
        </Dialog>
      )}
      {modal === 'report' && (
        <Dialog title={finished ? 'Prova verificada' : 'Revisão da prova'} close={closeDialog}>
          <p>
            {winner
              ? 'Conclusão demonstrada na linha ' + winner.number + '.'
              : 'A conclusão ainda não foi demonstrada.'}
          </p>
          {report.regrouped && (
            <p>
              A conclusão e a linha {winner?.number} diferem apenas no agrupamento da conjunção. A ordem
              e as repetições coincidem.
            </p>
          )}
          {!!extra.length && (
            <p>Retire os passos posteriores à demonstração da conclusão. Linhas {extra.join(', ')}.</p>
          )}
          {open.map((x) => (
            <p key={x.block.id}>A subprova iniciada na linha {x.first.number} continua aberta.</p>
          ))}
          {book.rows.map((r) => {
            const result = results.get(r.line.id)!
            return result.state !== 'ok' ? (
              <button
                key={r.line.id}
                className="issue"
                onClick={() => {
                  focus(r)
                  closeDialog()
                  stepTo(r.line.id)
                }}
              >
                <b>Linha {r.number}</b> {result.message}
              </button>
            ) : null
          })}
          {groups.map((g) => (
            <p key={g[0]}>
              {g.length === 1
                ? 'A linha ' + g[0] + ' é dispensável.'
                : 'As linhas ' + g.join(', ') + ' estão ligadas e podem ser retiradas juntas.'}{' '}
              A retirada é opcional.
            </p>
          ))}
          {finished && (
            <button className="outline" onClick={() => dialog('analysis')}>
              Analisar dependências
            </button>
          )}
        </Dialog>
      )}
      {modal === 'analysis' && finished && (
        <Dialog title="Analisar dependências" close={closeDialog}>
          <p className="math">{p.goal}</p>
          <p>
            {report.premises.length
              ? 'Premissas usadas nesta derivação · ' + report.premises.join(', ')
              : 'A derivação não usa premissas.'}
          </p>
          {book.rows
            .filter((r) => report.used.has(r.line.id))
            .map((r) => (
              <div key={r.line.id} className="trace">
                <b>{r.number}</b>
                <span className="math">{r.line.text}</span>
                <span>{justification(book, r)}</span>
              </div>
            ))}
          <p>
            As hipóteses dos blocos citados fazem parte da estrutura, mesmo quando não são reiteradas.
          </p>
        </Dialog>
      )}
    </main>
  )
}
