import { jsPDF } from 'jspdf'
import { attendance, beds, events, formatDate, guestCount, type Guest } from './data'

const wine = '#681628'
const ink = '#43292a'
const margin = 36
const lineHeight = 16

// Use the browser's font shaping for scripts and emoji outside the PDF's built-in Latin font.
function unicodeLines(text: string, width: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * 3)
  canvas.height = lineHeight * 3
  const ctx = canvas.getContext('2d')!
  ctx.scale(3, 3)
  ctx.font = '11px "DM Sans Variable", sans-serif'
  ctx.fillStyle = ink
  const lines: string[] = []
  const words = new Intl.Segmenter(undefined, { granularity: 'word' })
  const glyphs = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  let line = ''
  for (const { segment } of words.segment(text)) {
    if (line && ctx.measureText(line + segment).width > width) {
      lines.push(line)
      line = ''
    }
    for (const part of glyphs.segment(segment)) {
      if (ctx.measureText(line + part.segment).width > width) {
        lines.push(line)
        line = ''
      }
      line += part.segment
    }
  }
  lines.push(line)
  return lines.map(value => () => {
    ctx.clearRect(0, 0, width, lineHeight)
    ctx.fillText(value, 0, 12)
    return canvas
  })
}

export function exportPdf(rows: Guest[], messages: boolean) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const width = doc.internal.pageSize.getWidth()
  const bottom = doc.internal.pageSize.getHeight() - 52
  const title = messages ? 'Guest messages' : 'Wedding RSVPs'
  const total = (fn: (g: Guest) => number) => rows.reduce((n, g) => n + fn(g), 0)
  const summary = messages ? `${rows.length} messages` : `${rows.length} responses   /   ${total(guestCount)} attending   /   ${total(beds)} staying`
  let y = 0
  function newPage() {
    if (y) doc.addPage()
    doc.setFillColor(wine).rect(0, 0, width, 76, 'F')
    doc.setFont('times', 'bold').setFontSize(21).setTextColor('#fff7e7').text('Saumya & Animesh', margin, 34)
    doc.setFont('helvetica', 'normal').setFontSize(10).text(summary, margin, 56)
    doc.text(title, width - margin, 34, { align: 'right' })
    y = 104
  }
  newPage()
  rows.forEach((g, index) => {
    const fields = messages ? [] : [
      ['Contact', g.phone || 'Not provided'],
      ['Attendance', `${attendance(g)}   /   Guests: ${guestCount(g)}   /   Staying: ${beds(g)}`],
      ['Events', events.filter(([key]) => g[key]).map(e => e[1]).join(', ') || 'None'],
      ['Dietary notes', g.dietary_requirements || 'None'],
    ]
    fields.push(['Message', g.message || 'No message'])
    doc.setFont('helvetica', 'normal').setFontSize(11)
    const contentWidth = width - 2 * margin - 90
    const lines = [['Guest', g.full_name], ['Received', `${formatDate(g)} IST`], ...fields].flatMap(([label, value]) => {
      const parts = value.split(/\r?\n/).flatMap<string | (() => HTMLCanvasElement)>(paragraph =>
        /[^\x20-\x7e]/.test(paragraph) ? unicodeLines(paragraph, contentWidth) : doc.splitTextToSize(paragraph, contentWidth))
      return parts.map((text, i) => ({ label: i ? '' : label, text }))
    })
    if (y > 104 && y + lines.length * lineHeight > bottom) newPage()
    for (const { label, text } of lines) {
      if (y > bottom) {
        newPage()
        doc.setTextColor(wine).text(`Response ${index + 1} (continued)`, margin, y)
        y += 22
      }
      doc.setFont('helvetica', 'bold').setTextColor(wine).text(label, margin, y)
      if (typeof text === 'string') doc.setFont('helvetica', 'normal').setTextColor(ink).text(text, margin + 90, y)
      else doc.addImage(text(), 'PNG', margin + 90, y - 12, contentWidth, lineHeight)
      y += lineHeight
    }
    doc.setDrawColor('#e7d4b8').line(margin, y, width - margin, y)
    y += 22
  })
  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page).setFont('helvetica', 'normal').setFontSize(9).setTextColor('#735c56')
      .text(`Private   /   ${title}   /   ${page} of ${pages}`, margin, bottom + 32)
  }
  doc.save(`wedding-${messages ? 'messages' : 'rsvps'}-${new Date().toISOString().slice(0, 10)}.pdf`)
}
