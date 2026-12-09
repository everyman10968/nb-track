'use client';

import { useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2 } from 'lucide-react';

// เลือกรูป -> ย่อขนาดในเบราว์เซอร์ (กว้าง/สูงไม่เกิน 1280px, JPEG) -> ส่งไปพร้อมฟอร์ม
export default function ImagePicker({ name = 'image', initialUrl }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(initialUrl || null);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const small = await compress(file);
      const dt = new DataTransfer();
      dt.items.add(small);
      inputRef.current.files = dt.files;
      setPreview(URL.createObjectURL(small));
      setRemoved(false);
    } finally {
      setBusy(false);
    }
  }

  function handleRemove() {
    inputRef.current.value = '';
    setPreview(null);
    setRemoved(true);
  }

  return (
    <div>
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="รูปอุปกรณ์" className="h-full w-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-slate-400">
            <Camera className="h-10 w-10" />
            <span className="text-sm">ยังไม่มีรูป</span>
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-semibold text-slate-600">
            กำลังเตรียมรูป...
          </div>
        )}
      </div>

      <input ref={inputRef} type="file" name={name} accept="image/*" className="hidden" onChange={handleChange} />
      {removed && <input type="hidden" name="remove_image" value="on" />}

      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => inputRef.current?.click()} className="btn btn-light flex-1">
          <ImagePlus className="h-4 w-4" /> {preview ? 'เปลี่ยนรูป' : 'เพิ่มรูป'}
        </button>
        {preview && (
          <button type="button" onClick={handleRemove} className="btn btn-light text-rose-600">
            <Trash2 className="h-4 w-4" /> ลบรูป
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-slate-500">ถ่ายจากมือถือหรือเลือกไฟล์ได้ ระบบจะย่อขนาดให้อัตโนมัติ</p>
    </div>
  );
}

async function compress(file, max = 1280, quality = 0.82) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return file; // อ่านรูปไม่ได้ ส่งไฟล์เดิม
  }
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  return blob ? new File([blob], 'device.jpg', { type: 'image/jpeg' }) : file;
}
