import { firstUse } from './firstUse'
import { equal } from '../logic/formula'
import {
  indexProof,
  LPL,
  PT,
  readProof,
  rulesFor,
  type Book,
  type Proof,
  type Profile,
  type Row,
  type Rule,
} from './model'
import original from './peirce.json'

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

// A prova recebida permanece intacta. Só a cópia do Para Todxs troca
// as três contradições de nome e deriva o terceiro excluído diretamente por PI.
export function peirce(profile: Profile): Proof {
  const proof = readProof(JSON.stringify(original))
  if (profile === LPL) return proof
  if (proof.version !== 2) throw Error('Exemplo inesperado.')
  proof.profile = PT
  proof.allowed = [...rulesFor(PT)]
  const rows = indexProof(proof).rows
  for (const { line } of rows) if (line.rule === '⊥ Intro') line.rule = '¬ Elim'
  const dn = rows[19].line,
    excluded = rows[20].line
  if (dn.rule !== '¬ Intro' || excluded.rule !== '¬ Elim' || excluded.refs[0] !== dn.id)
    throw Error('Confira a demonstração do terceiro excluído.')
  excluded.rule = 'PI'
  excluded.refs = dn.refs
  proof.items = proof.items.filter((item) => item.id !== dn.id)
  return proof
}
