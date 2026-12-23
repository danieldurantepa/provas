import { matchesGoal } from '../logic/conjunction'
import { parse, formulaInput, type Parsed } from '../logic/formula'
export const rules = [
  'Reit',
  '→ Intro',
  '→ Elim',
  '∧ Intro',
  '∧ Elim',
  '∨ Intro',
  '∨ Elim',
  '↔ Intro',
  '↔ Elim',
  '¬ Intro',
  '¬ Elim',
  '⊥ Intro',
  '⊥ Elim',
] as const
export type Rule = (typeof rules)[number] | 'PI'
export type Profile = 'Fitch/LPL' | 'Para Todxs'
export const LPL = 'Fitch/LPL',
  PT = 'Para Todxs'
export const systemName = (profile: Profile) => (profile === LPL ? 'LPL' : PT)
const ptRules: readonly Rule[] = [...rules.filter((r) => r !== '⊥ Intro'), 'PI']
export function rulesFor(profile: Profile): readonly Rule[] {
  return profile === PT ? ptRules : rules
}
export const logicalRules = rules.filter((r) => r !== 'Reit')
// D26.1. Arquivos anteriores podiam omitir Reit. Preservar todas
// as restrições sobre regras lógicas ao reabrir e ao recomeçar.
function withReit(allowed: Rule[]): Rule[] {
  return allowed.includes('Reit') ? allowed : ['Reit', ...allowed]
}
export type Mode = 'check' | 'instant' | 'manual'
// Os identificadores A e B são os da v0.1. O enunciado integra o contrato JSON.
const chainGoal = [...'ABCDEFGHIJK'].reduceRight(
  (tail, letter, i) => '(' + letter + ' → ' + 'BCDEFGHIJKL'[i] + ') → (' + tail + ')',
  'A → L',
)
const complementary = {
  A: { name: 'Complementar 01', goal: 'P → (Q → P)', premises: [] as string[] },
  B: { name: 'Complementar 02', goal: 'P → R', premises: ['P → Q', 'Q → R'] },
  C: { name: 'Complementar 03', goal: 'P → P', premises: [] as string[] },
  D: { name: 'Complementar 04', goal: 'Q', premises: ['P', 'P → Q', 'R'] },
  E: { name: 'Complementar 05', goal: 'R', premises: ['P', 'Q', 'P → (Q → R)'] },
  F: { name: 'Complementar 06', goal: 'R', premises: ['P ∧ Q', '(P ∧ Q) → R'] },
  G: { name: 'Complementar 07', goal: 'Q → (P → R)', premises: ['P → (Q → R)'] },
  H: { name: 'Complementar 08', goal: 'Q', premises: ['(P → P) → Q'] },
  I: { name: 'Complementar 09', goal: '(P → Q) → ((Q → R) → (P → R))', premises: [] as string[] },
  J: { name: 'Complementar 10', goal: 'P → R', premises: ['P → (Q → R)', 'P → Q'] },
  K: { name: 'Complementar 11', goal: '⊥', premises: ['P₁ → (P₂ → ⊥)', 'P₁', 'P₂'] },
  L: { name: 'Complementar 12', goal: chainGoal, premises: [] as string[] },
  M: { name: 'Complementar 13', goal: 'R', premises: ['P ∧ (Q ∧ R)'] },
  N: { name: 'Complementar 14', goal: 'A ∧ B ∧ A', premises: ['A', 'B'] },
  O: { name: 'Complementar 15', goal: 'C ∧ (A ∧ B)', premises: ['A ∧ B', 'C'] },
  P: { name: 'Complementar 16', goal: 'A ∧ B ∧ C ∧ A', premises: ['A', 'C', 'D', 'D → B'] },
  Q: { name: 'Complementar 17', goal: '(P ∧ Q) → (Q ∧ P)', premises: [] as string[] },
  R: { name: 'Complementar 18', goal: 'A ∧ B ∧ A', premises: ['C', 'C → A', 'C → B'] },
  S: { name: 'Complementar 19', goal: 'B ∨ A', premises: ['A ∨ B'] },
  T: { name: 'Complementar 20', goal: 'R', premises: ['P ∨ Q', 'P → R', 'Q → R'] },
  U: { name: 'Complementar 21', goal: 'P ↔ ¬¬P', premises: [] as string[] },
  V: { name: 'Complementar 22', goal: 'P', premises: ['P ↔ Q', 'Q'] },
  W: { name: 'Complementar 23', goal: '¬P', premises: ['P → Q', '¬Q'] },
  Y: { name: 'Complementar 24', goal: 'R', premises: ['P ∨ Q', '¬P', '¬Q'] },
}
// D59.6. Cada código pertence ao enunciado, independentemente da ordenação do seletor.
const principal = {
  N01: { name: 'Exercício 01', goal: 'B ∧ C', premises: ['A ∧ B', 'C'] },
  N02: { name: 'Exercício 02', goal: 'R', premises: ['P → Q', 'Q → R', 'P'] },
  N03: { name: 'Exercício 03', goal: 'R ∨ S', premises: ['M ∧ N', 'N → R'] },
  N04: { name: 'Exercício 04', goal: 'R ∧ S', premises: ['(P ∧ Q) ↔ R', 'P ∧ (Q ∧ S)'] },
  N05: { name: 'Exercício 05', goal: 'C ∧ D', premises: ['A → B', 'A ∧ ¬B'] },
  N06: { name: 'Exercício 06', goal: 'A → B', premises: ['B'] },
  N07: { name: 'Exercício 07', goal: 'A → C', premises: ['A → B', 'B → C'] },
  N08: { name: 'Exercício 08', goal: '¬P₁', premises: ['P₁ → P₂', '¬P₂'] },
  N09: { name: 'Exercício 09', goal: '¬(F ∧ G)', premises: ['F → ¬G'] },
  N10: { name: 'Exercício 10', goal: 'P', premises: ['¬P → Q', '¬Q'] },
  N11: { name: 'Exercício 11', goal: 'Q', premises: ['P ∨ Q', '¬P'] },
  N12: { name: 'Exercício 12', goal: 'Q₁ ∨ Q₂', premises: ['P₁ ∨ P₂', 'P₁ → Q₁', 'P₂ → Q₂'] },
  N13: { name: 'Exercício 13', goal: 'X ↔ Z', premises: ['X ↔ Y', 'Y ↔ Z'] },
  N14: { name: 'Exercício 14', goal: 'A ∧ (B ∨ C)', premises: ['(A ∧ B) ∨ (A ∧ C)'] },
  N15: { name: 'Exercício 15', goal: '¬A ∧ ¬B', premises: ['¬(A ∨ B)'] },
  N16: { name: 'Exercício 16', goal: 'A → (B → C)', premises: ['(A ∧ B) → C'] },
  N17: { name: 'Exercício 17', goal: 'R → S', premises: ['¬S → ¬R'] },
  N18: { name: 'Exercício 18', goal: '¬P ↔ ¬Q', premises: ['P ↔ Q'] },
  N19: { name: 'Exercício 19', goal: 'A ∨ (B₁ ∧ B₂)', premises: ['(A ∨ B₁) ∧ (A ∨ B₂)'] },
  N20: { name: 'Exercício 20', goal: 'P ∧ ¬Q', premises: ['¬(P → Q)'] },
  N21: { name: 'Exercício 21', goal: '(A → (B → C)) → ((A → B) → (A → C))', premises: [] as string[] },
  N22: { name: 'Exercício 22', goal: 'T ∨ ¬T', premises: [] as string[] },
  N23: { name: 'Exercício 23', goal: '¬A ∨ B', premises: ['A → B'] },
  N24: { name: 'Exercício 24', goal: '¬A ∨ ¬B', premises: ['¬(A ∧ B)'] },
  N25: { name: 'Exercício 25', goal: 'B ∨ C', premises: ['¬A → B', 'A → C'] },
  N26: { name: 'Exercício 26', goal: '((A ∨ B) → C) ↔ ((A → C) ∧ (B → C))', premises: [] as string[] },
  N27: { name: 'Exercício 27', goal: '(M → R) ∨ (N → R)', premises: ['(M ∧ N) → R'] },
  N28: { name: 'Exercício 28', goal: '((D → E) → D) → D', premises: [] as string[] },
  N29: { name: 'Exercício 29', goal: '(Q₁ → Q₂) ∨ (Q₂ → Q₁)', premises: [] as string[] },
  N30: { name: 'Exercício 30', goal: '(A ↔ B) ↔ ((A ∧ B) ∨ (¬A ∧ ¬B))', premises: [] as string[] },
}
export const exercises = { ...principal, ...complementary }
export type Exercise = keyof typeof exercises
export const primaryIDs = Object.keys(principal) as Exercise[]
export const complementaryIDs = Object.keys(complementary) as Exercise[]
export const exerciseIDs = Object.keys(exercises) as Exercise[]
export type Line = {
  id: string
  kind: 'premise' | 'hyp' | 'step'
  text: string
  rule: Rule | null
  refs: (string | null)[]
}
export type Block = { id: string; kind: 'block'; open: boolean; items: Item[] }
export type Item = Block | Line
type Problem =
  | { version: 1; exercise: Exercise }
  | {
      version: 2
      exercise: 'custom'
      premises: string[]
      allowed: Rule[]
    }
export type Proof = Problem & {
  profile: Profile
  mode: 'strict' | 'open-and-intro'
  goal: string
  help: Mode
  supports: boolean
  items: Item[]
}
export type Row = Parsed & { line: Line; number: number; path: string[]; parent: Item[]; index: number }
export type Span = { block: Block; first: Row; last: Row; path: string[]; parent: Item[]; index: number }
export type Book = ReturnType<typeof indexProof>
export function line(
  text = '',
  kind: Line['kind'] = 'step',
  rule: Rule | null = null,
  refs: Line['refs'] = [],
): Line {
  return { kind, text, id: crypto.randomUUID(), rule, refs }
}
export function block(hyp: string, steps: Item[] = [], open = false): Block {
  return { kind: 'block', id: crypto.randomUUID(), open, items: [line(hyp, 'hyp'), ...steps] }
}
export function create(
  exercise: Exercise,
  help: Mode = 'check',
  supports = true,
  profile: Profile = LPL,
): Proof {
  const { goal, premises } = exercises[exercise]
  return {
    version: 1,
    profile,
    mode: 'strict',
    exercise,
    goal,
    help,
    supports,
    items: [...premises.map((p) => line(p, 'premise')), line()],
  }
}
// D17. O enunciado fica separado dos passos. Não reaproveitar uma prova
// antiga ao mudar as hipóteses ou as regras permitidas.
export function statement(p: Proof) {
  if (p.version === 1) return exercises[p.exercise]
  return { name: 'Argumento próprio', premises: p.premises, goal: p.goal }
}
function validProblem(premises: string[], goal: string, allowed: Rule[], profile: Profile) {
  if (!Array.isArray(premises) || premises.length >= 5000)
    throw Error('Quantidade de premissas incompatível com o limite de 5.000 objetos.')
  if (
    !Array.isArray(allowed) ||
    allowed.some((r) => !rulesFor(profile).includes(r)) ||
    new Set(allowed).size !== allowed.length
  )
    throw Error('Confira as regras permitidas.')
  function validate(text: string, label: string) {
    if (typeof text !== 'string' || /[\r\n]/.test(text)) throw Error('Confira o campo ' + label + '.')
    const parsed = parse(text)
    if (!parsed.tree) throw Error(label + '. ' + (parsed.error || 'Escreva uma fórmula.'))
  }
  premises.forEach((x, i) => validate(x, 'Premissa ' + (i + 1)))
  validate(goal, 'Conclusão')
}
export function custom(
  premises: string[],
  goal: string,
  help: Mode = 'check',
  supports = true,
  allowed: Rule[] | undefined = undefined,
  profile: Profile = LPL,
): Extract<Proof, { version: 2 }> {
  const normalize = (x: string) => formulaInput(x.trim())
  premises = premises.map(normalize)
  goal = normalize(goal)
  allowed ??= [...rulesFor(profile)]
  validProblem(premises, goal, allowed, profile)
  const items = premises.map((x) => line(x, 'premise'))
  const target = parse(goal).tree
  if (!items.some((x) => matchesGoal(parse(x.text).tree, target))) items.push(line())
  return {
    version: 2,
    exercise: 'custom',
    profile,
    mode: 'strict',
    goal,
    help,
    supports,
    premises,
    allowed: withReit([...allowed]),
    items,
  }
}
export function restart(p: Proof) {
  const fresh =
    p.version === 1
      ? create(p.exercise, p.help, p.supports, p.profile)
      : custom(p.premises, p.goal, p.help, p.supports, p.allowed, p.profile)
  fresh.mode = p.mode
  return fresh
}
// Números visíveis nunca servem como identificadores.
export function indexProof(proof: Proof) {
  const rows: Row[] = [],
    byID = new Map<string, Row>(),
    blocks = new Map<string, Span>()
  function visit(parent: Item[], path: string[]) {
    parent.forEach((item, index) => {
      if (item.kind === 'block') {
        const start = rows.length
        visit(item.items, [...path, item.id])
        blocks.set(item.id, { block: item, first: rows[start], last: rows.at(-1)!, path, parent, index })
      } else {
        const row = { line: item, number: rows.length + 1, path, parent, index, ...parse(item.text) }
        rows.push(row)
        byID.set(item.id, row)
      }
    })
  }
  visit(proof.items, [])
  function label(id: string | null) {
    if (!id) return '?'
    const b = blocks.get(id)
    return b ? b.first.number + '–' + b.last.number : String(byID.get(id)?.number ?? '?')
  }
  const allowed =
    proof.version === 1
      ? rulesFor(proof.profile)
      : withReit(proof.allowed).filter((rule) => rulesFor(proof.profile).includes(rule))
  const canOpen =
    proof.mode === 'open-and-intro' && allowed.includes('∧ Elim') && allowed.includes('∧ Intro')
  return { rows, byID, blocks, label, allowed, canOpen, profile: proof.profile }
}
export const prefix = (outer: string[], inner: string[]) => outer.every((id, i) => inner[i] === id)
export const available = (source: Row, target: Row) =>
  source.number < target.number && prefix(source.path, target.path)
const complete = (b: Block): boolean =>
  !b.open && b.items.every((x) => x.kind !== 'block' || complete(x))
export const accessible = (b: Span, r: Row) =>
  complete(b.block) && b.last.number < r.number && prefix(b.path, r.path)
// D10. Primeiro bloco que não contém mais o passo ativo.
export function selection(book: Book, target: Row, source: Row): string | undefined {
  if (source.number >= target.number) return
  const outside = source.path.find((p, i) => target.path[i] !== p)
  if (!outside) return source.line.id
  if (accessible(book.blocks.get(outside)!, target)) return outside
}
// D38.3. Reconstituir primeiro uma árvore íntegra. Diagnósticos de inferência
// (p.ex., um suporte fora de escopo) pertencem à verificação, não à leitura.
export function readProof(json: string): Proof {
  const reject = (msg = 'Estrutura de prova inválida.'): never => {
    throw Error(msg)
  }
  if (json.length > 5000000) reject('O arquivo excede 5 MB de texto.')
  let p: Proof
  try {
    p = JSON.parse(json)
  } catch {
    return reject('Selecione um arquivo JSON de prova.')
  }
  if (
    (p?.version !== 1 && p?.version !== 2) ||
    (p.profile !== LPL && p.profile !== PT) ||
    (p.mode !== 'strict' && p.mode !== 'open-and-intro') ||
    (p.version === 1 ? !exerciseIDs.includes(p.exercise) : p.exercise !== 'custom')
  )
    return reject('Formato, perfil ou versão incompatível.')
  if (p.version === 2) {
    validProblem(p.premises, p.goal, p.allowed, p.profile)
    p.allowed = withReit(p.allowed)
  }
  const ex = statement(p)
  if (
    p.goal !== ex.goal ||
    !['check', 'instant', 'manual'].includes(p.help) ||
    typeof p.supports !== 'boolean'
  )
    reject()
  const seen = new Set<string>()
  function scan(items: Item[], depth: number) {
    if (!Array.isArray(items) || !items.length || depth > 100) reject()
    items.forEach((it, i) => {
      if (!it || typeof it.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(it.id) || seen.has(it.id))
        reject('Identidade ausente, inválida ou duplicada.')
      seen.add(it.id)
      if (seen.size > 5000) reject('Arquivo com mais de 5.000 objetos.')
      const expected =
        depth > 0 && i === 0 ? 'hyp' : depth === 0 && i < ex.premises.length ? 'premise' : 'step'
      if (it.kind === 'block') {
        if (expected !== 'step' || typeof it.open !== 'boolean') reject()
        scan(it.items, depth + 1)
        // Uma edição pode abrir um bloco novo dentro de um bloco já delimitado.
      } else {
        if (
          it.kind !== expected ||
          typeof it.text !== 'string' ||
          (it.kind === 'premise' && it.text !== ex.premises[i])
        )
          reject()
        if (it.rule !== null && !rulesFor(p.profile).includes(it.rule)) reject()
        if (
          !Array.isArray(it.refs) ||
          it.refs.some((x) => x !== null && typeof x !== 'string') ||
          (it.kind !== 'step' && (it.refs.length || it.rule !== null))
        )
          reject()
      }
    })
  }
  scan(p.items, 0)
  if (p.items.length < ex.premises.length) reject()
  for (const r of indexProof(p).rows)
    r.line.refs = r.line.refs.map((id) => (id && seen.has(id) ? id : null))
  return p
}
