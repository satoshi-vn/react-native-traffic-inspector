export type SortOption =
  | 'time'
  | 'responseTime'
  | 'responseCode'
  | 'responseSize'
  | 'endpoint'

export const SORT_OPTIONS: SortOption[] = [
  'time',
  'responseTime',
  'responseCode',
  'responseSize',
  'endpoint',
]

export const SORT_OPTION_LABELS: Record<SortOption, string> = {
  time: 'time',
  responseTime: 'responseTime',
  responseCode: 'responseCode',
  responseSize: 'responseSize',
  endpoint: 'endpoint',
}
