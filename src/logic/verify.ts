import { equal, format, implies, parse, type Formula } from './formula'
import { matchesGoal, matchConjunction, opening } from './conjunction'
import {
  accessible,
  available,
  indexProof,
  type Proof,
  type Row,
  type Span,
  type Book,
} from '../proof/model'

export type State = 'ok' | 'invalid' | 'malformed' | 'missing' | 'errorBelow' | 'pendingBelow'
export type Result = {
  state: State
  message: string
  errors: number[]
  pending: number[]
  parents: Row[]
}
// expected expressa uma conclusão obrigatória. suggestion só orienta a edição de campos vazios.
type Application = {
  parents: Row[]
  expected?: Formula
  suggestion?: Formula
  error?: string
  missing?: string
}
const uniq = (n: number[]) => [...new Set(n)].sort((x, y) => x - y)

// Verificação de forma e escopo, independente da situação das dependências.
export function application(book: Book, r: Row): Application {
  const parents: Row[] = []
  const bad = (error: string) => ({ parents, error })
  const wait = (missing: string) => ({ parents, missing })
  const { kind, rule, refs } = r.line
  if (kind !== 'step') return { parents }
  if (!rule) return wait('Escolha uma regra.')
  if (!book.allowed.includes(rule)) return bad('Esta regra foi desabilitada no enunciado.')
  const ids = refs.filter((id) => id !== null)
  if (new Set(ids).size !== ids.length) return bad('Referência repetida. Cite cada suporte uma só vez.')
  if (
    rule === 'PI' ||
    rule === '→ Intro' ||
    rule === '¬ Intro' ||
    rule === '↔ Intro' ||
    rule === '∨ Elim'
  )
    return withBlocks(book, r, rule)
  const contradiction = rule === '⊥ Intro' || (rule === '¬ Elim' && book.profile === 'Para Todxs')
  const count = rule === '→ Elim' || rule === '↔ Elim' || contradiction ? 2 : 1
  if (rule !== '∧ Intro' && refs.length > count)
    return bad('Há suportes a mais para ' + rule + '. Desmarque os que não pertencem à aplicação.')
  for (const id of refs) {
    if (!id) continue
    const s = book.byID.get(id)
    if (!s)
      return bad(
        rule +
          ' exige ' +
          (rule === '∧ Intro'
            ? 'linhas acessíveis'
            : count === 1
              ? 'uma linha acessível'
              : 'duas linhas acessíveis') +
          '. A referência ' +
          book.label(id) +
          ' é um bloco.',
      )
    if (!available(s, r))
      return bad(
        s.number >= r.number
          ? 'A linha ' + s.number + ' não é anterior a este passo.'
          : 'A linha ' +
              s.number +
              ' está fora de escopo. A hipótese do bloco ' +
              book.label(s.path.find((v, i) => r.path[i] !== v)!) +
              ' já não está em vigor.',
      )
    parents.push(s)
  }
  if (refs.includes(null))
    return wait('Suporte excluído. Selecione outra referência para substituir o sinal ?.')
  if (parents.length < count)
    return wait(
      'Selecione ' +
        (count - parents.length === 1 ? 'um suporte' : 'dois suportes') +
        ' pelo número da linha.',
    )
  const missing = parents.find((x) => !x.tree)
  if (missing) return wait('Falta uma fórmula bem formada na linha ' + missing.number + '.')
  if (rule === 'Reit') return { parents, expected: parents[0].tree }
  if (rule === '∧ Elim') {
    const source = parents[0].tree!
    if (source.op !== '∧') return bad('O conectivo principal do suporte deve ser ∧.')
    if (r.tree && !source.args.some((part) => equal(part, r.tree)))
      return bad(
        'Extraia um único componente imediato da conjunção. Aplique ∧ Elim um nível de cada vez.',
      )
    return { parents }
  }
  if (rule === '∧ Intro') {
    const args = parents.map((x) => x.tree!)
    if (!r.tree)
      return { parents, suggestion: { op: '∧', args: args.length === 1 ? [args[0], args[0]] : args } }
    if (r.tree.op !== '∧') return bad('A conclusão de ∧ Intro deve ser uma conjunção.')
    const match = matchConjunction(r.tree, args)
    if (match.extra) {
      const expanded = opening(r.tree, args)
      if (expanded !== 'impossible') {
        if (!book.allowed.includes('∧ Elim'))
          return bad(
            'Este exercício não permite ∧ Elim. Para usar a conjunção citada, mantenha-a entre parênteses como um só componente.',
          )
        if (book.canOpen)
          return expanded === 'complete' ? { parents } : wait('Falta suporte para parte da conjunção.')
        const group =
          parents.find((x) => x.tree?.op === '∧' && !r.tree!.args.some((y) => equal(x.tree, y))) ??
          parents.find((x) => x.tree?.op === '∧')!
        const name = format(group.tree!)
        return bad(
          'A linha ' +
            group.number +
            ' fornece ' +
            name +
            '. Você separou os componentes desse grupo. Na modalidade estrita, escreva (' +
            name +
            ') ou use ∧ Elim antes de reuni-los.',
        )
      }
      const row = parents[match.unused]
      const detail = 'linha ' + row.number + ' (' + format(row.tree!) + ')'
      if (!match.missing.length)
        return bad('Há uma citação a mais. Retire a referência à ' + detail + ' e verifique de novo.')
      if (row.tree!.op === '∧')
        return bad(
          'Confira a ' +
            detail +
            '. ' +
            (book.canOpen
              ? 'Use o grupo inteiro ou mantenha todos os seus componentes juntos, na mesma ordem.'
              : 'Use o grupo entre parênteses ou cite separadamente as partes de que precisa.'),
        )
      return bad(
        'A ' + detail + ' não justifica outro componente da conclusão. Confira a fórmula e as citações.',
      )
    }
    if (match.missing.length) {
      // D33 permite que a mesma linha entre inteira e volte a ser usada aberta.
      if (book.canOpen && opening(r.tree, args) === 'complete') return { parents }
      return wait('Faltam suportes para um ou mais componentes imediatos da conjunção.')
    }
    return { parents }
  }
  const source = parents[0].tree!
  if (rule === '∨ Intro') {
    if (r.tree && (r.tree.op !== '∨' || !r.tree.args.some((part) => equal(part, source))))
      return bad('A fórmula citada precisa ser um disjunto imediato da conclusão.')
    return { parents }
  }
  if (rule === '¬ Elim' && !contradiction) {
    if (source.op !== '¬' || source.args[0].op !== '¬')
      return bad('¬ Elim exige uma dupla negação no início da fórmula.')
    return { parents, expected: source.args[0].args[0] }
  }
  if (rule === '⊥ Elim') {
    if (source.op !== '⊥') return bad('Para ⊥ Elim, cite a linha com ⊥.')
    return { parents }
  }
  if (contradiction) {
    const other = parents[1].tree!
    if (
      !(source.op === '¬' && equal(source.args[0], other)) &&
      !(other.op === '¬' && equal(other.args[0], source))
    )
      return bad(rule + ' exige uma fórmula e a sua negação exata.')
    return { parents, expected: { op: '⊥', args: [] } }
  }
  if (rule === '↔ Elim') {
    for (const [index, s] of parents.entries()) {
      const bic = s.tree!
      if (bic.op !== '↔') continue
      const k = bic.args.findIndex((side) => equal(side, parents[1 - index].tree))
      if (k !== -1) return { parents, expected: bic.args[1 - k] }
    }
    return bad('↔ Elim exige um bicondicional e um de seus lados por inteiro.')
  }
  for (const [a, b] of [
    [0, 1],
    [1, 0],
  ]) {
    const c = parents[a].tree!
    if (c.op === '→' && equal(c.args[0], parents[b].tree)) return { parents, expected: c.args[1] }
  }
  const cond = parents.find((s) => s.tree?.op === '→')
  return bad(
    cond
      ? 'O condicional da linha ' +
          cond.number +
          ' exige ' +
          format(cond.tree!.args[0]) +
          ' como antecedente. Confira os suportes.'
      : 'Nenhuma das duas linhas tem → como conectivo principal.',
  )
}

// F estrito. Só os extremos no nível do bloco entram como pais diretos.
// Cada extremo carrega separadamente suas dependências e pendências (D05).
function withBlocks(
  book: Book,
  r: Row,
  rule: 'PI' | '→ Intro' | '¬ Intro' | '↔ Intro' | '∨ Elim',
): Application {
  const parents: Row[] = []
  const bad = (error: string) => ({ parents, error })
  const wait = (missing: string) => ({ parents, missing })
  const cases = rule === '∨ Elim'
  const spans: Span[] = []
  let disjunction: Row | undefined
  for (const id of r.line.refs) {
    if (!id) continue
    const span = book.blocks.get(id)
    if (!span) {
      if (!cases) return bad(rule + ' exige subprova inteira. Uma linha isolada não basta.')
      const s = book.byID.get(id)
      if (!s || !available(s, r))
        return bad(
          'A linha ' +
            book.label(id) +
            ' não está acessível. Cite o bloco inteiro de cada caso e a linha da disjunção.',
        )
      if (disjunction) return bad('Cite uma única linha com a disjunção e uma subprova por caso.')
      disjunction = s
      parents.push(s)
      continue
    }
    if (!accessible(span, r))
      return bad('A subprova ' + book.label(id) + ' está aberta, é posterior ou está fora de escopo.')
    const { first, last } = span
    if (last.path.at(-1) !== id)
      return bad('A última linha deve estar no nível da hipótese, fora da subprova interna.')
    spans.push(span)
    // D28.1 e D44.2a. Em i–i, a hipótese é também a conclusão do bloco.
    // Ela participa uma só vez da análise de dependências.
    parents.push(first)
    if (last !== first) parents.push(last)
  }
  if (r.line.refs.includes(null)) return wait('Reponha a referência perdida.')
  const incomplete = parents.find((x) => !x.tree)
  if (incomplete) return wait('Falta uma fórmula bem formada na linha ' + incomplete.number + '.')
  if (cases) {
    if (!disjunction) return wait('Selecione a linha com a disjunção.')
    const disj = disjunction.tree!
    if (disj.op !== '∨') return bad('A linha citada precisa ter ∨ como conectivo principal.')
    // D44.2b. Uma cobertura por fórmula distinta é suficiente. Cada
    // bloco adicional precisa ainda corresponder a uma ocorrência livre.
    const slots = new Map<string, number>()
    for (const part of disj.args) {
      const key = format(part)
      slots.set(key, (slots.get(key) ?? 0) + 1)
    }
    const uncovered = new Set(slots.keys())
    for (const span of spans) {
      const key = format(span.first.tree!)
      const n = slots.get(key)
      if (n === undefined)
        return bad('A hipótese da linha ' + span.first.number + ' precisa ser um disjunto imediato.')
      if (!n) return bad('Há mais casos com a mesma hipótese do que ocorrências desse disjunto.')
      slots.set(key, n - 1)
      uncovered.delete(key)
      if (!equal(span.last.tree, spans[0].last.tree))
        return bad(
          'Os casos de ∨ Elim devem terminar com a mesma fórmula. Confira as linhas ' +
            spans[0].last.number +
            ' e ' +
            span.last.number +
            '.',
        )
    }
    if (uncovered.size)
      return wait(
        uncovered.size === 1
          ? 'Falta uma subprova para um dos disjuntos imediatos.'
          : 'Faltam casos para ' + uncovered.size + ' disjuntos imediatos distintos.',
      )
    return { parents, expected: spans[0].last.tree }
  }
  const count = rule === '↔ Intro' ? 2 : 1
  if (spans.length > count) return bad('Há subprovas a mais para ' + rule + '.')
  if (spans.length < count)
    return wait(
      count === 2
        ? 'Selecione duas subprovas encerradas, uma para cada sentido.'
        : 'Selecione uma subprova encerrada pelo número de uma de suas linhas.',
    )
  const a = spans[0].first.tree!,
    b = spans[0].last.tree!
  if (rule === '→ Intro') return { parents, expected: implies(a, b) }
  if (rule === 'PI') {
    if (a.op !== '¬') return bad('PI exige uma hipótese negada. Para provar A, suponha ¬A.')
    if (b.op !== '⊥') return bad('A subprova de PI deve terminar em ⊥.')
    return { parents, expected: a.args[0] }
  }
  if (rule === '¬ Intro') {
    if (b.op !== '⊥') return bad('A subprova de ¬ Intro deve terminar em ⊥.')
    return { parents, expected: { op: '¬', args: [a] } }
  }
  if (!equal(a, spans[1].last.tree) || !equal(b, spans[1].first.tree))
    return bad('As duas subprovas devem demonstrar sentidos opostos do bicondicional.')
  const forward = { op: '↔', args: [a, b] }
  if (r.tree && !equal(r.tree, forward) && !equal(r.tree, { op: '↔', args: [b, a] }))
    return bad('Confira os dois lados do bicondicional com os extremos das subprovas.')
  return { parents, suggestion: forward }
}

function check(book: Book, r: Row, results: Map<string, Result>): Result {
  const { parents, error, missing, expected } = application(book, r)
  const prior = parents.map((x) => results.get(x.line.id)!)
  const errors = uniq(prior.flatMap((x) => x.errors)),
    pending = uniq(prior.flatMap((x) => x.pending))
  const done = (state: State, message: string): Result => ({
    state,
    message,
    parents,
    errors: state === 'invalid' || state === 'malformed' ? [...errors, r.number] : errors,
    pending: state === 'missing' ? [...pending, r.number] : pending,
  })
  if (r.error) return done('malformed', r.error)
  if (error) return done('invalid', error)
  if (!r.tree) return done('missing', 'Escreva a fórmula deste passo.')
  if (missing) return done('missing', missing)
  if (expected && !equal(expected, r.tree)) {
    const reason =
      r.line.rule === 'Reit'
        ? 'A linha ' + parents[0].number + ' contém '
        : 'A regra com esses suportes produz '
    return done('invalid', 'Você escreveu ' + r.line.text + '. ' + reason + format(expected) + '.')
  }
  const detail = [
    errors.length ? 'Erro em ' + errors.join(', ') + '.' : '',
    pending.length ? 'Justificação pendente em ' + pending.join(', ') + '.' : '',
  ]
    .filter(Boolean)
    .join(' ')
  if (errors.length) return done('errorBelow', 'Aplicação local correta. ' + detail)
  if (pending.length) return done('pendingBelow', 'Aplicação local correta. ' + detail)
  return done(
    'ok',
    r.line.kind === 'hyp'
      ? 'Hipótese da subprova.'
      : r.line.kind === 'premise'
        ? 'Premissa do exercício.'
        : 'Passo correto.',
  )
}

export function verify(proof: Proof) {
  const book = indexProof(proof),
    results = new Map<string, Result>()
  const goal = parse(proof.goal).tree
  let winner: Row | undefined
  for (const row of book.rows) {
    const result = check(book, row, results)
    results.set(row.line.id, result)
    if (!winner && !row.path.length && result.state === 'ok' && matchesGoal(row.tree, goal)) winner = row
  }
  const used = new Set<string>()
  const stack = winner ? [winner] : []
  while (stack.length) {
    const id = stack.pop()!.line.id
    if (!used.has(id)) {
      used.add(id)
      stack.push(...results.get(id)!.parents)
    }
  }
  const premises = book.rows
    .filter((r) => r.line.kind === 'premise' && used.has(r.line.id))
    .map((r) => r.number)
  const extra = winner
    ? book.rows
        .filter((r) => r.number > winner!.number && r.line.kind !== 'premise')
        .map((r) => r.number)
    : []
  const open = [...book.blocks.values()].filter((b) => b.block.open)
  const finished =
    !!winner && !extra.length && !open.length && [...results.values()].every((x) => x.state === 'ok')
  // D21–22. Somente sugerir conjuntos seguros. Proteger os extremos de blocos
  // citados e as linhas que sustentam passos que continuarão na prova.
  const groups: number[][] = []
  if (finished) {
    const spare = new Set(
      book.rows.filter((r) => r.line.kind === 'step' && !used.has(r.line.id)).map((r) => r.number),
    )
    const links = new Map<number, Set<number>>()
    for (const n of spare) links.set(n, new Set())
    const protectedNumbers = new Set<number>()
    for (const r of book.rows) {
      for (const id of r.line.refs) {
        if (!id) continue
        const block = book.blocks.get(id)
        if (block) {
          protectedNumbers.add(block.last.number)
          continue
        }
        const other = book.byID.get(id)!.number
        if (!spare.has(other)) continue
        if (!spare.has(r.number)) protectedNumbers.add(other)
        else {
          links.get(r.number)!.add(other)
          links.get(other)!.add(r.number)
        }
      }
    }
    for (const n of spare) {
      const component = new Set([n])
      for (const x of component) {
        spare.delete(x)
        for (const y of links.get(x)!) component.add(y)
      }
      if (![...component].some((x) => protectedNumbers.has(x))) groups.push(uniq([...component]))
    }
  }
  const regrouped = !!winner && !equal(winner.tree, goal)
  return { book, results, regrouped, winner, used, premises, extra, open, finished, groups }
}
