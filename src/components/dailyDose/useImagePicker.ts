import { useState, useCallback } from 'react'

/** Blob preview + File for upload; revokes blob URLs on replace/clear. */
export function useImagePicker() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  const setFromFile = useCallback((f: File | null) => {
    setPreview((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev)
      return f ? URL.createObjectURL(f) : null
    })
    setFile(f)
  }, [])

  const clear = useCallback(() => setFromFile(null), [setFromFile])

  return { file, preview, setFromFile, clear }
}
