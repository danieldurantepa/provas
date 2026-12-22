import { consume } from '../logic/conjunction'
import { format } from '../logic/formula'
import { application } from '../logic/verify'
import type { Book, Row } from './model'

// D35.2. Consultar o julgamento existente. A resposta desta função só
// escolhe índices para a tela e o PDF. Nunca reordenar line.refs.
export function firstUse(book: Book, row: Row): number[] | undefined {
  if (row.tree?.op !== '∧' || row.line.refs.length < 2) return
  const { parents, error, missing } = application(book, row)
  if (error || missing) return
  const parts = row.tree.args
  const sources = parents.map((p) => p.tree!)
  const byFormula = new Map(sources.map((s, i) => [format(s), i]))
  // Duas linhas de mesma fórmula podem permutar seus papéis.
  if (byFormula.size !== sources.length) return
  if (!book.canOpen || !sources.some((s) => s.op === '∧')) {
    return [...new Set(parts.map((p) => byFormula.get(format(p))!))]
  }

  // A abertura admite mais de uma divisão em trechos. Procurar uma
  // leitura completa e depois um contraexemplo à sua ordem de uso.
  // Duas divisões com a mesma ordem não geram ambiguidade.
  const bits = sources.map((_, i) => 1n << BigInt(i))
  const shortest = sources.map(() => Infinity)
  const last = sources.map(() => -1)
  const edges = parts.map((_, pos) =>
    sources.flatMap((s, i) => {
      const end = consume(s, parts, pos)
      if (end < 0) return []
      shortest[i] = Math.min(shortest[i], end - pos)
      last[i] = pos
      return [{ i, end }]
    }),
  )
  const minimum = shortest.reduce((a, b) => a + b, 0)
  function find(reference?: number[]) {
    const seen = new Set<string>()
    const stack = [{ pos: 0, used: 0n, order: [] as number[], different: false, need: minimum }]
    while (stack.length) {
      const { pos, used, order, different, need } = stack.pop()!
      if (pos + need > parts.length) continue
      if (order.length === sources.length && reference && !different) continue
      if (pos === parts.length) return order
      if (last.some((k, i) => k < pos && !(used & bits[i]))) continue
      // O futuro depende da posição, das linhas já usadas e, na
      // segunda busca, de já ter divergido ou não da ordem de referência.
      const key = pos + ':' + used + ':' + different
      if (seen.has(key)) continue
      seen.add(key)
      for (const { i, end } of edges[pos]) {
        if (used & bits[i]) {
          stack.push({ pos: end, used, order, different, need })
        } else {
          stack.push({
            pos: end,
            used: used | bits[i],
            order: [...order, i],
            different: different || (!!reference && reference[order.length] !== i),
            need: need - shortest[i],
          })
        }
      }
    }
  }
  const first = find()
  return first && !find(first) ? first : undefined
}
