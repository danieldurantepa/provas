// Exportação local e síncrona. Coordenadas em pontos, origem lógica no alto da folha.
// Os textos do usuário entram exclusivamente como índices hexadecimais de glifos.
import font from './pdf-font.json'
import { indexProof, systemName, type Proof } from '../proof/model'
import { justification } from '../proof/systems'
import { indices } from '../logic/formula'

const glyphs: Record<string, number> = font.glyphs
const gid = (ch: string) => glyphs[ch] ?? glyphs['□']
const hex = (n: number) => n.toString(16).padStart(4, '0')
const round = (n: number) => Number(n.toFixed(2))
const width = (s: string, size: number) =>
  [...s].reduce((w, ch) => w + (font.widths[gid(ch)] * size) / 1000, 0)
function wrap(s: string, size: number, w: number) {
  const lines: string[] = []
  let row = ''
  // Nas cadeias extensas manter o conectivo com o grupo que o segue.
  const pieces = s.trim().split(/\s+(?=[∧∨↔→] +\()|(?<=,)\s+/u)
  for (const part of pieces.flatMap((piece) =>
    width(piece, size) > w ? piece.split(/\s+(?=[∧∨↔→])/u) : [piece],
  )) {
    if (row && width(row + ' ' + part, size) <= w) {
      row += ' ' + part
      continue
    }
    if (row) lines.push(row)
    row = ''
    let used = 0,
      space = -1
    for (const ch of part) {
      const advance = width(ch, size)
      if (used + advance > w) {
        if (space > 0) {
          lines.push(row.slice(0, space))
          row = row.slice(space + 1)
        } else {
          lines.push(row)
          row = ''
        }
        used = width(row, size)
        space = -1
      }
      if (ch === ' ') space = row.length
      row += ch
      used += advance
    }
  }
  lines.push(row)
  return lines
}

const W = 595,
  H = 842
function pagesFor(proof: Proof, title: string) {
  const book = indexProof(proof)
  const pages: string[][] = []
  let page: string[],
    y = 0
  const ink = '0.07 0.16 0.21',
    muted = '0.26 0.34 0.39',
    accent = '0 0.36 0.33'
  function text(x: number, top: number, s: string, size: number, color = ink) {
    // Inclinar só o x, preservando o texto pesquisável do nome do livro.
    const parts = s.split(/(?<=Para Tod)(x)(?=s)/u)
    parts.forEach((part, i) => {
      if (!part) return
      page.push(
        'BT ' +
          color +
          ' rg /F ' +
          size +
          (i % 2 ? ' Tf 1 0 0.22 1 ' : ' Tf 1 0 0 1 ') +
          round(x) +
          ' ' +
          round(H - top) +
          ' Tm <' +
          [...part].map((c) => hex(gid(c))).join('') +
          '> Tj ET',
      )
      x += width(part, size)
    })
  }
  const line = (x: number, t: number, u: number, b: number, color = ink, weight = 0.88) =>
    page.push(
      color +
        ' RG ' +
        weight +
        ' w ' +
        round(x) +
        ' ' +
        round(H - t) +
        ' m ' +
        round(u) +
        ' ' +
        round(H - b) +
        ' l S',
    )
  const maxDepth = book.rows.reduce((d, r) => Math.max(d, r.path.length), 0)
  const indent = Math.min(17, 208 / Math.max(1, maxDepth))
  const left = 78,
    right = W - 42
  const labels = book.rows.map((r) => justification(book, r))
  const justWidth = Math.min(170, Math.max(115, ...labels.map((x) => width(x, 10.4) + 5)))
  const ideal = book.rows.reduce(
    (w, r) => Math.max(w, left + 26 + r.path.length * indent + width(indices(r.line.text), 12.5)),
    0,
  )
  const just = Math.min(right - justWidth, Math.max(291, ideal))
  let firstRow = 0
  function start() {
    page = []
    pages.push(page)
    const caption = 'Provas    /    ' + systemName(proof.profile)
    text(42, 42, caption, 10, accent)
    const heading = wrap(title.replace(/[\r\n]/g, ' '), 10, 345)
    heading.forEach((part, i) => text(right - width(part, 10), 42 + 13 * i, part, 10, muted))
    const offset = (heading.length - 1) * 13
    line(42, 54 + offset, right, 54 + offset, '0.68 0.75 0.77', 0.6)
    text(46, 75 + offset, 'Nº', 9, muted)
    text(left + 10, 75 + offset, 'Fórmula', 9, muted)
    text(just, 75 + offset, 'Justificação', 9, muted)
    firstRow = y = 86 + offset
  }
  start()
  if (book.rows[0].line.kind !== 'premise') {
    line(left, y, left, y + 13)
    line(left, y + 10, left + 9, y + 10)
    y += 13
  }
  const bottom = 780
  for (const r of book.rows) {
    const x = left + indent * r.path.length + 11
    const formulas = wrap(indices(r.line.text), 12.5, just - x - 14)
    const refs = wrap(labels[r.number - 1], 10.4, right - just)
    const total = Math.max(formulas.length, refs.length)
    const first = r.line.kind === 'hyp'
    const avoidOrphan = first && book.blocks.get(r.path.at(-1)!)!.last !== r ? 24 : 0
    if (y > firstRow + 14 && y + Math.min(total * 17 + 7, bottom - firstRow) + avoidOrphan > bottom)
      start()
    for (let i = 0; i < total;) {
      if (y + 24 > bottom) start()
      const count = Math.min(total - i, Math.floor((bottom - y - 7) / 17))
      const end = y + count * 17 + 7
      const n = String(r.number) + (i ? '…' : '')
      text(left - 11 - width(n, 9.5), y + 15, n, 9.5, muted)
      line(left, y, left, end)
      r.path.forEach((id, k) => {
        const span = book.blocks.get(id)!
        const bx = left + (k + 1) * indent
        line(
          bx,
          y + (r === span.first && !i ? 3 : 0),
          bx,
          end - (r === span.last && i + count === total ? 3 : 0),
        )
      })
      for (let j = 0; j < count; j++) {
        text(x, y + 16 + j * 17, formulas[i + j] || '', 12.5)
        text(just, y + 15 + j * 17, refs[i + j] || '', 10.4, muted)
      }
      i += count
      const afterPremises = r.line.kind === 'premise' && book.rows[r.number]?.line.kind !== 'premise'
      if (i === total && (first || afterPremises)) line(x - 11, end - 4, x - 2, end - 4)
      y = end
    }
  }
  pages.forEach((p, i) => {
    page = p
    const number = i + 1 + ' / ' + pages.length
    text(right - width(number, 9), 808, number, 9, muted)
  })
  return pages.map((p) => p.join('\n'))
}

// A fonte TrueType tem uma tabela de larguras e um mapa Unicode para busca e cópia.
// Cada posição no índice do PDF é uma contagem de bytes, inclusive na fonte binária.
export function proofPdf(p: Proof, title: string) {
  const pages = pagesFor(p, title)
  const stream = (bytes: string, fields = '') =>
    '<< /Length ' + bytes.length + ' ' + fields + ' >>\nstream\n' + bytes + '\nendstream'
  const entries = Object.entries(glyphs).map(
    ([c, id]) => '<' + hex(id) + '> <' + hex(c.charCodeAt(0)) + '>',
  )
  let mapping =
    '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Provas-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'
  for (let i = 0; i < entries.length; i += 96) {
    const group = entries.slice(i, i + 96)
    mapping += group.length + ' beginbfchar\n' + group.join('\n') + '\nendbfchar\n'
  }
  mapping += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend end'
  const ttf = atob(font.ttf)
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count ' +
      pages.length +
      ' /Kids [' +
      pages.map((_, i) => 8 + 2 * i + ' 0 R').join(' ') +
      '] >>',
    '<< /Type /Font /Subtype /Type0 /BaseFont /PROVAS+DejaVuSans /Encoding /Identity-H /DescendantFonts [4 0 R] /ToUnicode 7 0 R >>',
    '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /PROVAS+DejaVuSans /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor 5 0 R /CIDToGIDMap /Identity /W [0 [' +
      font.widths.join(' ') +
      ']] >>',
    '<< /Type /FontDescriptor /FontName /PROVAS+DejaVuSans /Flags 32 /FontBBox [-1021 -463 1794 1233] /ItalicAngle 0 /Ascent 928 /Descent -236 /CapHeight 729 /StemV 80 /FontFile2 6 0 R >>',
    stream(ttf, '/Length1 ' + ttf.length),
    stream(mapping),
  ]
  pages.forEach((data) => {
    objects.push(
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
        W +
        ' ' +
        H +
        '] /Resources << /Font << /F 3 0 R >> >> /Contents ' +
        (objects.length + 2) +
        ' 0 R >>',
      stream(data),
    )
  })
  let bytes = '%PDF-1.7\n%\xe2\xe3\xcf\xd3\n'
  const size = objects.length + 1
  let xref = 'xref\n0 ' + size + '\n0000000000 65535 f \n'
  objects.forEach((body, i) => {
    xref += String(bytes.length).padStart(10, '0') + ' 00000 n \n'
    bytes += i + 1 + ' 0 obj\n' + body + '\nendobj\n'
  })
  bytes +=
    xref + 'trailer\n<< /Size ' + size + ' /Root 1 0 R >>\nstartxref\n' + bytes.length + '\n%%EOF\n'
  const data = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++) data[i] = bytes.charCodeAt(i)
  return new Blob([data], { type: 'application/pdf' })
}
