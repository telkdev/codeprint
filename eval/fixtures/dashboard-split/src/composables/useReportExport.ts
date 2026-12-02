import { reactive } from 'vue'

export function useReportExport() {
  const progress = reactive({
    done: 0,
    total: 0,
  })

  async function download(format: string) {
    const response = await fetch(`/api/reports/export?format=${format}`)
    const blob = await response.blob()
    progress.done = progress.total = blob.size
    return blob
  }

  return { progress, download }
}
