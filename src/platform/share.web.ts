export function downloadFile(file: File) {
  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = file.name
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
type ShareAPI = Partial<Pick<Navigator, 'share' | 'canShare'>>
export function canShareFile(file: File, nav: ShareAPI = navigator) {
  try {
    return Boolean(nav.share && nav.canShare?.({ files: [file] }))
  } catch {
    return false
  }
}
export async function shareOrDownload(
  file: File,
  nav: ShareAPI = navigator,
  download = downloadFile,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (!canShareFile(file, nav)) {
    download(file)
    return 'downloaded'
  }
  try {
    await nav.share!({ files: [file] })
    return 'shared'
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return 'cancelled'
    throw err
  }
}
