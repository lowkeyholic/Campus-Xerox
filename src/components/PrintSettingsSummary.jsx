import { PRINT_CONFIG } from '../config/appConfig'

// Returns short readable labels for a print configuration. Shared by cart, checkout and order views.
export function describePrintConfig(printConfig) {
  const isPoster = printConfig.printType === 'poster'
  const color = printConfig.color === 'color' ? 'Colour' : 'B&W'
  const tags = [isPoster ? 'Poster' : 'Normal', printConfig.paperSize, color]

  if (isPoster) {
    const finish = PRINT_CONFIG.posterFinishOptions.find((f) => f.id === printConfig.posterFinish)
    if (finish) tags.push(finish.label.split(' (')[0])
    tags.push(printConfig.posterOrientation === 'landscape' ? 'Landscape' : 'Portrait')
  } else {
    tags.push(printConfig.sides === 'double' ? 'Double-sided' : 'Single-sided')
    if (Number(printConfig.pagesPerSheet) > 1) tags.push(`${printConfig.pagesPerSheet} pages/sheet`)
    const binding = PRINT_CONFIG.bindingOptions.find((b) => b.id === printConfig.binding)
    if (binding && binding.id !== 'none') tags.push(binding.label.split(' (')[0])
    tags.push(printConfig.pageRangeMode === 'custom' && printConfig.customPageRange ? `Pages ${printConfig.customPageRange}` : 'All pages')
  }
  return tags
}

export default function PrintSettingsSummary({ printConfig }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Printing settings">
      {describePrintConfig(printConfig).map((tag) => (
        <li key={tag} className="rounded-md bg-navy-50 px-2 py-0.5 text-xs font-medium text-navy-700">{tag}</li>
      ))}
    </ul>
  )
}
