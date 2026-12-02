export interface CreateNoteRequestData {
  title: string
  content: string
}

export interface NoteRequestData {
  /** 当前页码 */
  currentPage: number
  /** 查询条数 */
  size: number
}

export interface NoteData {
  id: number
  title: string
  content: string
  createTime: string
}

export type NoteResponseData = ApiResponseData<{
  list: NoteData[]
  total: number
}>
