import { describe, expect, it } from 'vitest'
import { imageLimit, inspect } from '../src/admin/uploads'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jMZkAAAAASUVORK5CYII=','base64')
describe('file validation before upload', () => {
  it('identifies a supported image from the actual file bytes', async () => {
    await expect(inspect(new File([png],'portrait.png',{type:'image/png'}),'photo')).resolves.toBe('image/png')
  })
  it('rejects a MIME type that disagrees with file bytes', async () => {
    await expect(inspect(new File([png],'portrait.jpg',{type:'image/jpeg'}),'photo')).rejects.toThrow(/contents/)
  })
  it('rejects ordinary text presented as a photo', async () => {
    await expect(inspect(new File(['plain text'],'portrait.png',{type:'image/png'}),'photo')).rejects.toThrow(/contents/)
  })
  it('rejects unsupported file types, unsafe names and category mismatches', async () => {
    for (const name of ['portrait.svg','portrait.exe.png','../portrait.png']) {
      await expect(inspect(new File([png],name,{type:'image/png'}),'photo')).rejects.toThrow(/filename/)
    }
    await expect(inspect(new File([png],'portrait.png',{type:'image/png'}),'video')).rejects.toThrow(/contents/)
  })
  it('rejects empty and oversized files', async () => {
    await expect(inspect(new File([],'empty.png'),'photo')).rejects.toThrow(/limit/)
    const tooLarge = new File([new Uint8Array(imageLimit * 1048576 + 1)],'large.png',{type:'image/png'})
    await expect(inspect(tooLarge,'photo')).rejects.toThrow(/limit/)
  })
})
