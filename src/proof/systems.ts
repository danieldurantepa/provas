import { firstUse } from './firstUse'
import { equal } from '../logic/formula'
import {
  indexProof,
  LPL,
  PT,
  type Line,
  type Block,
  type Item,
  rulesFor,
  type Book,
  type Proof,
  type Profile,
  type Row,
  type Rule,
} from './model'

// Regra do arquivo + perfil determinam a operação. Nunca ler o ¬ Elim antigo como ¬E.
export function corresponding(r: Rule, to: Profile): Rule {
  if (to === PT) return r === '⊥ Intro' ? '¬ Elim' : r === '¬ Elim' ? 'PI' : r
  return r === '¬ Elim' ? '⊥ Intro' : r === 'PI' ? '¬ Elim' : r
}
export function switchSystem(source: Proof, profile: Profile) {
  const proof = structuredClone(source),
    affected: number[] = []
  if (profile !== source.profile) {
    proof.profile = profile
    if (proof.version === 2) proof.allowed = proof.allowed.map((r) => corresponding(r, profile))
    for (const { line, number } of indexProof(proof).rows) {
      if (!line.rule) continue
      if (line.rule === 'PI' || (source.profile === LPL && line.rule === '¬ Elim')) {
        affected.push(number)
        line.rule = null
        line.refs = []
      } else line.rule = corresponding(line.rule, profile)
    }
  }
  return { proof, affected }
}
// D03. Somente a ordem visual muda. O índice original identifica a referência removida.
export function citations(book: Book, r: Row) {
  const ids = r.line.refs,
    order = ids.map((_, i) => i)
  if (book.profile !== PT) return order
  const rule = r.line.rule
  if (rule === '∧ Intro') return firstUse(book, r) ?? order
  if (rule === '∨ Elim')
    return order.sort(
      (i, j) => Number(book.blocks.has(ids[i] ?? '')) - Number(book.blocks.has(ids[j] ?? '')),
    )
  if (ids.length !== 2 || (rule !== '→ Elim' && rule !== '¬ Elim' && rule !== '↔ Elim')) return order
  const a = book.byID.get(ids[0] ?? '')?.tree,
    b = book.byID.get(ids[1] ?? '')?.tree
  if (!a || !b) return order
  const op = rule[0]
  if (b.op === op && (equal(b.args[0], a) || (op === '↔' && equal(b.args[1], a)))) return [1, 0]
  return order
}
export const ruleLabel = (profile: Profile, rule: Rule) =>
  profile === LPL ? rule : rule.replace(' Intro', 'I').replace(' Elim', 'E')
export function justification(book: Book, r: Row) {
  const { kind, rule, refs } = r.line
  if (kind !== 'step') return kind === 'hyp' ? 'Hipótese' : 'Premissa'
  return [
    rule ? ruleLabel(book.profile, rule) : '',
    citations(book, r)
      .map((i) => book.label(refs[i]))
      .join(', '),
  ]
    .filter(Boolean)
    .join('   ')
}

// D60.1. O exemplo precisa de identidades estáveis para distinguir uma
// troca de perfil no original intacto de uma conversão da tentativa do aluno.
export function peirce(profile: Profile): Proof {
  const goal = '((A → B) → A) → A'
  const step = (id: string, text: string, rule: Rule | null, ...refs: string[]): Line => ({
    kind: rule ? 'step' : 'hyp',
    id,
    text,
    rule,
    refs,
  })
  const sub = (id: string, ...items: Item[]): Block => ({ kind: 'block', id, open: false, items })
  const clash = profile === LPL ? '⊥ Intro' : '¬ Elim'
  const conditional = sub(
    'conditional',
    step('a', 'A', null),
    step('clash1', '⊥', clash, 'a', 'notA'),
    step('b', 'B', '⊥ Elim', 'clash1'),
  )
  const indirect = sub(
    'indirect',
    step('notA', '¬A', null),
    conditional,
    step('ab', 'A → B', '→ Intro', 'conditional'),
    step('applied', 'A', '→ Elim', 'major', 'ab'),
    step('clash2', '⊥', clash, 'applied', 'notA'),
  )
  const finish =
    profile === LPL
      ? [step('double', '¬¬A', '¬ Intro', 'indirect'), step('result', 'A', '¬ Elim', 'double')]
      : [step('result', 'A', 'PI', 'indirect')]
  return {
    version: 2,
    exercise: 'custom',
    profile,
    mode: 'strict',
    goal,
    help: 'instant',
    supports: true,
    premises: [],
    allowed: [...rulesFor(profile)],
    items: [
      sub('outer', step('major', '(A → B) → A', null), indirect, ...finish),
      step('conclusion', goal, '→ Intro', 'outer'),
    ],
  }
}
