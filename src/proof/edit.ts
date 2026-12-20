import { equal, format } from '../logic/formula'
import { application } from '../logic/verify'
import {
  accessible,
  indexProof,
  selection,
  line,
  block,
  type Line,
  type Proof,
  type Row,
  type Book,
} from './model'

// As operações alteram apenas uma cópia da prova. O chamador guarda a anterior.
export function toggle(r: Row, id: string) {
  const refs = r.line.refs
  if (refs.includes(id)) refs.splice(refs.indexOf(id), 1)
  else if (refs.includes(null)) refs[refs.indexOf(null)] = id
  else refs.push(id)
}
export const empty = (l: Line) => l.kind === 'step' && !l.text.trim() && !l.rule && !l.refs.length
export function insert(p: Proof, r: Row, before = false) {
  const s = line()
  const afterPremises = p.items.findIndex((x) => x.kind !== 'premise')
  const i =
    r.line.kind === 'premise'
      ? afterPremises < 0
        ? p.items.length
        : afterPremises
      : r.index + (before && r.line.kind !== 'hyp' ? 0 : 1)
  r.parent.splice(i, 0, s)
  return s.id
}
export function start(p: Proof, r: Row) {
  if (r.path.length >= 100) throw Error('Limite de 100 níveis de subprova.')
  const b = block('', [], true)
  if (empty(r.line)) {
    r.line.kind = 'hyp'
    b.items[0] = r.line
    r.parent[r.index] = b
  } else {
    const i =
      r.line.kind === 'premise' ? p.items.filter((it) => it.kind === 'premise').length : r.index + 1
    r.parent.splice(i, 0, b)
  }
  // Um bloco editado dentro de outro já encerrado não reabre o contexto externo.
  return b.items[0].id
}
// D50.2. Ao passar para uma linha já existente depois do bloco,
// o limite é dado pela árvore. Não mover, criar ou descartar passos.
// Voltar a uma premissa ou mudar de linha dentro do bloco não o encerra.
export function crossedBlocks(book: Book, destination: Row) {
  return Array.from(book.blocks.values()).filter(
    (b) => b.block.open && b.last.number < destination.number,
  )
}
export function close(book: Book, r: Row) {
  const id = r.path.at(-1)
  if (!id) throw Error('Selecione um passo da subprova.')
  const b = book.blocks.get(id)!
  if (b.block.items.some((x) => x.kind === 'block' && x.open))
    throw Error('Encerre primeiro a subprova interna.')
  const last = b.block.items.at(-1)!
  const reuse = last.kind === 'step' && empty(last)
  const following = b.parent[b.index + 1]
  b.block.open = false
  if (following) {
    // A linha externa pode ser também a hipótese do bloco vizinho.
    // Não apagar um rascunho nem perder uma referência a um passo vazio.
    if (reuse && !book.rows.some((row) => row.line.refs.includes(last.id))) b.block.items.pop()
    return following.kind === 'block' ? following.items[0].id : following.id
  }
  const dest = reuse ? last : line()
  if (reuse) b.block.items.pop()
  b.parent.splice(b.index + 1, 0, dest)
  return dest.id
}
export function remove(p: Proof, book: Book, r: Row) {
  if (r.line.kind === 'premise') throw Error('As premissas pertencem ao enunciado.')
  const loc = r.line.kind === 'hyp' ? book.blocks.get(r.path.at(-1)!)! : r
  loc.parent.splice(loc.index, 1)
  if (!p.items.length) p.items.push(line())
  const next = indexProof(p)
  for (const x of next.rows)
    x.line.refs = x.line.refs.map((id) => (id && (next.byID.has(id) || next.blocks.has(id)) ? id : null))
  return next.rows[Math.min(r.number - 1, next.rows.length - 1)].line.id
}
export function fill(book: Book, r: Row) {
  if (r.line.kind !== 'step' || r.line.text.trim()) return
  const { expected, suggestion } = application(book, r)
  const value = expected ?? suggestion
  if (value) {
    r.line.text = format(value)
    r.tree = value
    r.error = undefined
  }
}
export function fillOnCheck(p: Proof, id?: string) {
  if (p.help === 'manual') return
  const book = indexProof(p)
  for (const r of book.rows) if (!id || r.line.id === id) fill(book, r)
}
export function supports(p: Proof, book: Book, r: Row) {
  if (!p.supports || r.line.rule !== '→ Intro' || r.tree?.op !== '→')
    throw Error('Escreva um condicional e escolha → Intro.')
  if (r.line.refs.length) throw Error('Este passo já tem uma referência. Confira a seleção.')
  const [a, b] = r.tree.args
  for (const span of book.blocks.values()) {
    if (
      accessible(span, r) &&
      span.last.path.at(-1) === span.block.id &&
      equal(a, span.first.tree) &&
      equal(b, span.last.tree)
    )
      throw Error('O suporte necessário já está disponível na prova. Encontre-o e selecione-o.')
  }
  // O caso de identidade já é completo com a hipótese (D28.1).
  const pending = equal(a, b) ? undefined : line(format(b))
  const sub = block(format(a), pending ? [pending] : [])
  r.parent.splice(r.index, 0, sub)
  r.line.refs = [sub.id]
  return pending?.id ?? r.line.id
}
export function selectSupport(book: Book, r: Row, source: Row) {
  if (r.line.kind !== 'step') throw Error('Escolha o passo que deseja justificar.')
  const id = selection(book, r, source)
  if (!id) throw Error('Escolha uma linha anterior acessível ou uma subprova já encerrada.')
  toggle(r, id)
}
// D04. Uma edição invalida resultados dependentes, inclusive se o bloco mantiver seu ID.
export function retained(old: Proof, next: Proof, checked: string[]) {
  const a = indexProof(old),
    b = indexProof(next)
  const valid = new Set<string>()
  for (const r of b.rows) {
    const s = a.byID.get(r.line.id)
    if (!s || JSON.stringify([r.path, r.line]) !== JSON.stringify([s.path, s.line])) continue
    const same = r.line.refs.every((id) => {
      if (!id) return true
      const span = b.blocks.get(id),
        was = a.blocks.get(id)
      if (!span || !was) return valid.has(id)
      if (
        span.block.open !== was.block.open ||
        span.first.line.id !== was.first.line.id ||
        span.last.line.id !== was.last.line.id
      )
        return false
      return b.rows.slice(span.first.number - 1, span.last.number).every((x) => valid.has(x.line.id))
    })
    if (same) valid.add(r.line.id)
  }
  return checked.filter((id) => valid.has(id))
}

// A prévia não pertence ao JSON, não tem árvore no índice e não serve de premissa.
export function preview(book: Book, r: Row) {
  if (r.line.rule !== '∧ Intro' || r.line.refs.length < 2 || r.line.text.trim()) return ''
  const { suggestion } = application(book, r)
  return suggestion ? format(suggestion) : ''
}
