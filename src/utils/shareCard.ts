function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function loadSvgImage(svgEl: SVGSVGElement): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    try {
      const clone = svgEl.cloneNode(true) as SVGSVGElement
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
      clone.setAttribute('width', '288')
      clone.setAttribute('height', '248')
      const xml = new XMLSerializer().serializeToString(clone)
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const img = new Image()
      img.onload = () => {
        URL.revokeObjectURL(url)
        resolve(img)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        resolve(null)
      }
      img.src = url
    } catch {
      resolve(null)
    }
  })
}

export async function shareEasterCard({
  svgEl,
  total,
  goal,
  hits,
  ratio,
  subtitle,
  dateLabel,
  shareTitle
}: {
  svgEl: SVGSVGElement | null
  total: number
  goal: number
  hits: number
  ratio: string
  subtitle: string
  dateLabel: string
  shareTitle: string
}): Promise<'shared' | 'downloaded' | 'cancelled' | 'error'> {
  try {
    const W = 1200
    const H = 630
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return 'error'

    // Base dark-navy background
    ctx.fillStyle = '#12233f'
    ctx.fillRect(0, 0, W, H)

    // Subtle outer border frame
    roundRectPath(ctx, 28, 28, W - 56, H - 56, 26)
    ctx.strokeStyle = '#243857'
    ctx.lineWidth = 2
    ctx.stroke()

    // Header row
    ctx.fillStyle = '#ff8753'
    ctx.font = '700 26px system-ui, -apple-system, sans-serif'
    ctx.fillText('Tandas · DBD', 72, 92)

    ctx.fillStyle = '#9bb2d4'
    ctx.font = '500 22px system-ui, -apple-system, sans-serif'
    const dateWidth = ctx.measureText(dateLabel).width
    ctx.fillText(dateLabel, W - 72 - dateWidth, 92)

    // Left hero metric column
    const overloadFactor = (total / Math.max(1, goal)).toFixed(2)
    ctx.fillStyle = '#f2f6ff'
    ctx.font = '800 108px system-ui, -apple-system, sans-serif'
    ctx.fillText(`${total}`, 72, 214)
    const totalW = ctx.measureText(`${total}`).width
    ctx.fillStyle = '#8fa8cc'
    ctx.font = '600 44px system-ui, -apple-system, sans-serif'
    ctx.fillText(` / ${goal}`, 72 + totalW, 214)

    ctx.fillStyle = '#ff9d6e'
    ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(`${ratio}% · ${overloadFactor}x`, 72, 258)

    // Terminal EXPLAIN card
    roundRectPath(ctx, 72, 290, 620, 198, 16)
    ctx.fillStyle = '#0b1628'
    ctx.fill()
    ctx.strokeStyle = '#243857'
    ctx.lineWidth = 2
    ctx.stroke()

    const lines = [
      'psql> EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM dbd_brain;',
      `Bitmap Heap Scan  (actual rows=${total} loops=1)`,
      `Buffers: shared hit=${hits}  miss=${total - hits}  disk read=0`,
      `Hit ratio: ${ratio}%  (overload: ${overloadFactor}x)`,
      'Status: BUFFER OVERFLOW [LEGENDARY]',
      'Planning: 0.01 ms  ·  Execution: 0.00 ms (pinned in RAM)'
    ]
    ctx.font = '500 16px ui-monospace, SFMono-Regular, Menlo, monospace'
    lines.forEach((line, i) => {
      if (i === 0) ctx.fillStyle = '#ff8753'
      else if (i === 4) ctx.fillStyle = '#ff9d6e'
      else if (i === 5) ctx.fillStyle = '#9bb2d4'
      else ctx.fillStyle = '#eef3ff'
      ctx.fillText(line, 96, 330 + i * 28)
    })

    // Right illustration pedestal
    roundRectPath(ctx, 738, 128, 390, 360, 22)
    ctx.fillStyle = '#0b1628'
    ctx.fill()
    ctx.strokeStyle = '#243857'
    ctx.lineWidth = 2
    ctx.stroke()

    if (svgEl) {
      const img = await loadSvgImage(svgEl)
      if (img) {
        ctx.drawImage(img, 738 + (390 - 288) / 2, 128 + (360 - 248) / 2, 288, 248)
      }
    }

    // Subtitle & footer URL
    ctx.fillStyle = '#dbe5f6'
    ctx.font = '600 24px system-ui, -apple-system, sans-serif'
    ctx.fillText(subtitle, 72, 542)

    ctx.fillStyle = '#7f99bf'
    ctx.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace'
    const host = 'tandasdbd.pages.dev'
    const hostW = ctx.measureText(host).width
    ctx.fillText(host, W - 72 - hostW, 578)

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) return 'error'

    const fileName = `tandas-dbd-${total}.png`
    const file = new File([blob], fileName, { type: 'image/png' })

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({ title: shareTitle, files: [file] })
        return 'shared'
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
      }
    }

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return 'downloaded'
  } catch {
    return 'error'
  }
}
