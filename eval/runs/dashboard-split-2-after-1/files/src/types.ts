export type DateRange = '7d' | '30d'

export interface Metric {
  id: string
  label: string
  value: number
  change: number
}

export interface Report {
  id: string
  name: string
  owner: string
}

export interface Alert {
  id: string
  message: string
}

export interface Team {
  id: string
  name: string
}

export interface ViewFilters {
  range: DateRange
  teamId: string
}

export interface SavedView {
  id: string
  name: string
  filters: ViewFilters
}
