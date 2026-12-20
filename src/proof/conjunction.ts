import { format } from '../logic/formula'
import { matchConjunction, opening } from '../logic/conjunction'
import { available, line, type Book, type Row } from './model'

// D37.5–6. Comparar só ao concluir a edição. Grafias equivalentes têm a
// mesma chave. Somente as citações da própria conclusão podem variar.
export type Request = { id: string; signature: string }
export function requestKey(book: Book, id: string): Request {
  const signature = JSON.stringify([
    book.rows.map(({ line: l, tree, path }) => [
      l.id,
      path,
      l.kind,
      tree ?? l.text,
      l.rule,
      l.id === id ? null : l.refs,
    ]),
    Array.from(book.blocks.values(), (b) => [b.block.id, b.block.open]),
  ])
  return { id, signature }
}
export function applies(book: Book, request: Request | null): request is Request {
  return !!request && requestKey(book, request.id).signature === request.signature
}

const units = [
  'zero',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
  'onze',
  'doze',
  'treze',
  'quatorze',
  'quinze',
  'dezesseis',
  'dezessete',
  'dezoito',
  'dezenove',
]
const tens = [
  '',
  '',
  'vinte',
  'trinta',
  'quarenta',
  'cinquenta',
  'sessenta',
  'setenta',
  'oitenta',
  'noventa',
]
const hundreds = [
  '',
  'cento',
  'duzentos',
  'trezentos',
  'quatrocentos',
  'quinhentos',
  'seiscentos',
  'setecentos',
  'oitocentos',
  'novecentos',
]
function countName(n: number): string {
  if (n < 20) return units[n]
  if (n === 100) return 'cem'
  if (n >= 1000) {
    const rest = n % 1000
    return (
      (n < 2000 ? 'mil' : countName(Math.floor(n / 1000)) + ' mil') +
      (rest ? (rest < 100 || rest % 100 === 0 ? ' e ' : ' ') + countName(rest) : '')
    )
  }
  const base = n < 100 ? 10 : 100
  return (
    (n < 100 ? tens : hundreds)[Math.floor(n / base)] + (n % base ? ' e ' + countName(n % base) : '')
  )
}
export function countMessage(n: number) {
  if (!n) return ''
  if (n === 1)
    return 'Um dos suportes necessários já está disponível na prova. Encontre-o e selecione-o.'
  const word = countName(n)
  return (
    word[0].toUpperCase() +
    word.slice(1) +
    ' dos suportes necessários já estão disponíveis na prova. Encontre-os e selecione-os.'
  )
}

// D37.1–4. Não revelar quais dos componentes já estão acessíveis.
export function plan(book: Book, r: Row) {
  if (r.tree?.op !== '∧' || r.line.rule !== '∧ Intro')
    throw Error('Escreva uma conjunção e escolha ∧ Intro.')
  const selected = []
  let invalid = false
  for (const id of r.line.refs) {
    const s = id && book.byID.get(id)
    if (!s || !available(s, r) || !s.tree) invalid = true
    else selected.push(s.tree)
  }
  const { extra, missing } = matchConjunction(r.tree, selected)
  if (!invalid && (extra || missing.length) && book.canOpen) {
    const expanded = opening(r.tree, selected)
    if (expanded === 'complete') return { absent: [], count: 0, message: '' }
    if (extra && expanded === 'partial')
      return {
        absent: [],
        count: 0,
        message: 'Com um grupo aberto, selecione os demais suportes manualmente.',
      }
  }
  const found = new Set(book.rows.filter((s) => s.tree && available(s, r)).map((s) => format(s.tree!)))
  const absent = missing.filter((x) => !found.has(format(x)))
  const count = missing.length - absent.length
  const correction = invalid || extra ? 'Confira as citações antes de prosseguir.' : ''
  return { absent, count, message: [countMessage(count), correction].filter(Boolean).join(' ') }
}

// Mutação única no histórico, inclusive ao atender a última seleção.
export function completeRequest(book: Book, r: Row) {
  const { absent, message } = plan(book, r)
  if (message) return { waiting: requestKey(book, r.line.id) }
  const added = absent.map((part) => line(format(part)))
  r.parent.splice(r.index, 0, ...added)
  r.line.refs.push(...added.map((s) => s.id))
  return { waiting: null, focus: added[0]?.id }
}
