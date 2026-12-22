export interface CompressedImage {
  dataUrl: string
  originalKb: number
  compressedKb: number
}

export function compressPhoto(file: File, maxWidth = 1080, quality = 0.72): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('无法读取图片文件'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('图片格式暂不支持（如 iPhone HEIC 可先转为 JPG 或截图）'))
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('浏览器不支持图片压缩'))
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        const base64Bytes = Math.round(((dataUrl.length - 'data:image/jpeg;base64,'.length) * 3) / 4)
        resolve({
          dataUrl,
          originalKb: Math.max(1, Math.round(file.size / 1024)),
          compressedKb: Math.max(1, Math.round(base64Bytes / 1024)),
        })
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}
