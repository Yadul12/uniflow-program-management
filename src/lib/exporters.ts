import writeXlsxFile, { type Row, type SheetData } from 'write-excel-file/browser'

export interface ExportColumn {
  key: string
  header: string
  width?: number
  type?: 'string' | 'number'
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function exportToCSV(
  filename: string,
  columns: ExportColumn[],
  rows: Record<string, unknown>[]
): void {
  const headerLine = columns.map((c) => escapeCsvCell(c.header)).join(',')
  const bodyLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(row[c.key])).join(',')
  )
  // Include UTF-8 BOM so Microsoft Excel preserves all characters cleanly
  const csvContent = '\uFEFF' + [headerLine, ...bodyLines].join('\r\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export async function exportToExcel(
  filename: string,
  columns: ExportColumn[],
  rows: Record<string, unknown>[]
): Promise<void> {
  const headerRow: Row = columns.map((c) => ({
    value: c.header,
    type: String,
    fontWeight: 'bold' as const,
    backgroundColor: '#EFF6FF',
    color: '#1E3A8A',
  }))

  const dataRows: Row[] = rows.map((row) =>
    columns.map((col) => {
      const raw = row[col.key]
      if (col.type === 'number' && typeof raw === 'number' && !Number.isNaN(raw)) {
        return { type: Number, value: raw }
      }
      return { type: String, value: raw === null || raw === undefined ? '' : String(raw) }
    })
  )

  const sheetData: SheetData = [headerRow, ...dataRows]
  const columnSpecs = columns.map((c) => ({
    width: c.width ?? Math.max(14, c.header.length + 4),
  }))

  await writeXlsxFile(sheetData, {
    columns: columnSpecs,
    sheet: 'UniFlow MIS Report',
  }).toFile(filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`)
}
