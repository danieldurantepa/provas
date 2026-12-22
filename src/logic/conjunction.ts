import { equal, format, type Formula } from './formula'

// D24, D33–35. A impressão canônica conserva os agrupamentos internos.
// Uma linha cobre várias ocorrências. Cada linha citada precisa de pelo
// menos uma posição própria. A ordem das citações é irrelevante aqui.
export function matchConjunction(goal: Formula, sources: Formula[]) {
  const slots = new Map<string, number>()
  const needed = new Map<string, Formula>()
  for (const part of goal.args) {
    const key = format(part)
    slots.set(key, (slots.get(key) ?? 0) + 1)
    needed.set(key, part)
  }
  let unused = -1
  for (const [i, source] of sources.entries()) {
    const key = format(source)
    const n = slots.get(key) ?? 0
    if (!n) unused = i
    else slots.set(key, n - 1)
    needed.delete(key)
  }
  return { extra: unused !== -1, unused, missing: Array.from(needed.values()) }
}

// Comparação exclusiva do objetivo. Parar em qualquer outro conectivo.
// Manter a árvore original para Reit, ∧ Elim, os suportes e as dependências.
function leaves(node: Formula): Formula[] {
  return node.op === '∧' ? node.args.flatMap(leaves) : [node]
}
export function matchesGoal(line?: Formula, goal?: Formula): boolean {
  if (equal(line, goal)) return true
  if (line?.op !== '∧' || goal?.op !== '∧') return false
  const a = leaves(line),
    b = leaves(goal)
  return a.length === b.length && a.every((x, i) => equal(x, b[i]))
}

// D34.2. A partir de uma posição só há uma leitura possível de cada
// suporte. Se ele cabe inteiro, nenhum filho próprio pode ocupar o mesmo
// lugar. Caso contrário, é necessário consumir todos os filhos em ordem.
export function consume(source: Formula, target: Formula[], start: number): number {
  if (equal(source, target[start])) return start + 1
  if (source.op !== '∧') return -1
  for (const child of source.args) {
    start = consume(child, target, start)
    if (start < 0) break
  }
  return start
}

// Procurar uma divisão da conclusão em trechos contíguos. Uma mesma
// linha pode ser usada mais de uma vez, mas cada linha citada deve
// justificar ao menos um trecho distinto (D33 e D43.1).
export function opening(goal: Formula, sources: Formula[]) {
  if (!sources.some((s) => s.op === '∧') || sources.length > goal.args.length) return 'impossible'
  const grouped = new Map<string, { tree: Formula; count: number }>()
  for (const tree of sources) {
    const key = format(tree)
    const entry = grouped.get(key)
    if (entry) entry.count++
    else grouped.set(key, { tree, count: 1 })
  }
  const groups = [...grouped.values()]
  const edges = goal.args.map(() => [] as { group: number; end: number }[])
  let minimum = 0
  const lastStart: number[] = []
  for (const [group, { tree, count }] of groups.entries()) {
    let shortest = Infinity,
      matches = 0
    for (let i = 0; i < edges.length; ++i) {
      const end = consume(tree, goal.args, i)
      if (end < 0) continue
      lastStart[group] = i
      edges[i].push({ group, end })
      shortest = Math.min(shortest, end - i)
      matches++
    }
    if (matches < count) return 'impossible'
    minimum += shortest * count
  }
  if (minimum > edges.length) return 'impossible'
  const required = groups.map((x) => x.count)
  // As alternativas importam quando mais de um suporte cabe na mesma
  // posição. Evitar escolher um deles pela ordem dos cliques.
  function search(allowGaps: boolean) {
    const pending = [{ i: 0, need: required, remaining: sources.length }]
    const seen = new Set<string>()
    while (pending.length) {
      const { i, need, remaining } = pending.pop()!
      if (!remaining && (allowGaps || i === edges.length)) return true
      if (i === edges.length || remaining > edges.length - i) continue
      if (remaining && need.some((n, k) => n > 0 && lastStart[k] < i)) continue
      const key = i + ':' + need.join(',')
      if (seen.has(key)) continue
      seen.add(key)
      if (allowGaps) pending.push({ i: i + 1, need, remaining })
      for (const { group, end } of edges[i]) {
        if (need[group]) {
          const next = need.slice()
          next[group]--
          pending.push({ i: end, need: next, remaining: remaining - 1 })
        } else if (!allowGaps) pending.push({ i: end, need, remaining })
      }
    }
    return false
  }
  return search(false) ? 'complete' : search(true) ? 'partial' : 'impossible'
}
