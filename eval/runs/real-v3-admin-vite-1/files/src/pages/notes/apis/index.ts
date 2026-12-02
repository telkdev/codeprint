import type * as Notes from "./type"
import { request } from "@/http/axios"

/** 增 */
export function createNoteDataApi(data: Notes.CreateNoteRequestData) {
  return request({
    url: "notes",
    method: "post",
    data
  })
}

/** 删 */
export function deleteNoteDataApi(id: number) {
  return request({
    url: `notes/${id}`,
    method: "delete"
  })
}

/** 查 */
export function getNoteDataApi(params: Notes.NoteRequestData) {
  return request<Notes.NoteResponseData>({
    url: "notes",
    method: "get",
    params
  })
}
