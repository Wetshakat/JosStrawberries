import { useEffect, useId, useRef } from 'react';
import { ImagePlusIcon, XIcon } from 'lucide-react';

export interface Photo {
  key: string;
  preview: string;
  state: 'local';
}

const MAX_PHOTOS = 6;
/**
 * Dashed "Add photos" box (DD-026, taste: dashed border means "add here"),
 * then a grid of photos with remove buttons. Uploads start at once.
 */
export function PhotoPicker({ photos, onChange }: { photos: Photo[]; onChange: (update: (p: Photo[]) => Photo[]) => void }) {
  const inputId = useId();
  const latest = useRef(photos);
  latest.current = photos;

  // Free the preview images when the form closes.
  useEffect(() => () => latest.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  function add(files: FileList | null) {
    if (!files) return;
    const room = MAX_PHOTOS - latest.current.length;
    const selected = Array.from(files).slice(0, room).map((file) => ({
      key: crypto.randomUUID(),
      preview: URL.createObjectURL(file),
      state: 'local' as const,
    }));
    onChange((list) => [...list, ...selected]);
  }

  function remove(photo: Photo) {
    URL.revokeObjectURL(photo.preview);
    onChange((list) => list.filter((p) => p.key !== photo.key));
  }

  const full = photos.length >= MAX_PHOTOS;

  return (
    <div className="flex flex-col gap-10">
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-10">
          {photos.map((p, i) => (
            <li key={p.key} className="relative overflow-hidden rounded-10 bg-surface">
              <img src={p.preview} alt={`Photo ${i + 1}`} className="aspect-square w-full object-cover" />
              <button
                type="button"
                onClick={() => remove(p)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute top-0 right-0 flex size-44 items-center justify-center"
              >
                <span className="flex size-27 items-center justify-center rounded-full bg-field shadow-float">
                  <XIcon aria-hidden="true" className="size-16" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-13 text-muted-foreground">
        Photos are previewed on this device. Uploading will be available when the backend supports it.
      </p>
      {!full && (
        <label
          htmlFor={inputId}
          className="flex cursor-pointer flex-col items-center gap-6 rounded-17 border-2 border-dashed border-input px-27 py-27 text-center hover:bg-surface has-focus-visible:ring-2 has-focus-visible:ring-ring"
        >
          <ImagePlusIcon aria-hidden="true" className="size-27 text-primary-strong" />
          <span className="text-16 font-semibold text-primary-strong">{photos.length ? 'Add more photos' : 'Add photos'}</span>
          <span className="text-13 text-muted-foreground">
            Show the door, the inside and the cooling unit. Up to {MAX_PHOTOS} photos.
          </span>
          <input
            id={inputId}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => {
              void add(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      )}
    </div>
  );
}
