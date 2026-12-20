// O formato da prova é o mesmo nos dois caminhos. Nenhuma permissão é guardada.
// O navegador associa a pasta a este id. Na mesma aba, o último arquivo
// gravado também indica a pasta, mesmo quando a origem é file://.
let lastSaved: FileSystemFileHandle | undefined
type Picker = (options: {
  id: string
  startIn?: FileSystemFileHandle
  suggestedName: string
  types: { description: string; accept: Record<string, string[]> }[]
  excludeAcceptAllOption: boolean
}) => Promise<FileSystemFileHandle>

export const pdfName = (name: string) => name.trim().replace(/\.(json|pdf)$/i, '') + '.pdf'
export const jsonName = (name: string) => name.trim().replace(/\.json$/i, '') + '.json'

export async function saveAs(data: string | ((filename: string) => Blob), suggestedName: string) {
  const host = window as Window & { showSaveFilePicker?: Picker }
  if (typeof host.showSaveFilePicker !== 'function') return { result: 'unavailable' } as const
  let handle: FileSystemFileHandle
  try {
    handle = await host.showSaveFilePicker({
      id: 'fitch-provas',
      ...(lastSaved ? { startIn: lastSaved } : {}),
      suggestedName,
      types:
        typeof data === 'string'
          ? [{ description: 'Prova editável', accept: { 'application/json': ['.json'] } }]
          : [{ description: 'Documento PDF', accept: { 'application/pdf': ['.pdf'] } }],
      excludeAcceptAllOption: true,
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return { result: 'cancelled' } as const
    if (e instanceof DOMException && e.name === 'SecurityError')
      return { result: 'unavailable' } as const
    throw e
  }
  // A escolha do usuário pode diferir do nome sugerido. Gerar o documento
  // antes de abrir o fluxo de escrita, para que uma falha não afete o arquivo.
  const content = typeof data === 'string' ? data : data(handle.name)
  const output = await handle.createWritable()
  try {
    await output.write(content)
    await output.close()
  } catch (e) {
    try {
      await output.abort()
    } catch {
      /* O navegador pode já ter fechado o fluxo. */
    }
    throw e
  }
  lastSaved = handle
  return { result: 'saved', name: handle.name } as const
}
export function downloadCopy(data: string | Blob, name: string) {
  const el = document.createElement('a')
  const url = URL.createObjectURL(
    typeof data === 'string' ? new Blob([data], { type: 'application/json' }) : data,
  )
  el.href = url
  el.download = typeof data === 'string' ? jsonName(name) : pdfName(name)
  document.body.append(el)
  el.click()
  el.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
