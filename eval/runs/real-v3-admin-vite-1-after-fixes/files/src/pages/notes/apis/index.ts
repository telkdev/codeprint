import type * as Note from "./type"
import { request } from "@/http/axios"

/** 增 */
export function createNoteApi(data: Note.CreateNoteRequestData) {
  return request({
    url: "notes",
    method: "post",
    data
  })
}

/** 删 */
export function deleteNoteApi(id: number) {
  return request({
    url: `notes/${id}`,
    method: "delete"
  })
}

/** 查 */
export function getNoteApi(params: Note.NoteRequestData) {
  return request<Note.NoteResponseData>({
    url: "notes",
    method: "get",
    params
  })
}
