'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import Image from 'next/image';
import { AssetService } from '../../services/api';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 5;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const noop = () => {};

const PhotoUploader = forwardRef(function PhotoUploader(
  { assetId, photos = [], disabled = false, onPhotosChange = noop, onSelectionChange = noop },
  ref
) {
  const [queue, setQueue] = useState([]);
  const [announcement, setAnnouncement] = useState('');
  const browseRef = useRef(null);
  const cameraRef = useRef(null);
  const queueRef = useRef([]);
  const uploadChainRef = useRef(Promise.resolve());
  const objectUrlsRef = useRef(new Set());

  const updateQueue = (updater) => {
    const next = typeof updater === 'function' ? updater(queueRef.current) : updater;
    queueRef.current = next;
    setQueue(next);
  };

  useEffect(() => {
    onSelectionChange(queue.length);
  }, [queue.length, onSelectionChange]);

  useEffect(() => () => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current.clear();
  }, []);

  const uploadOne = async (item, targetId) => {
    updateQueue((current) => current.map((entry) =>
      entry.key === item.key
        ? { ...entry, status: 'uploading', progress: 0, error: '', slowMessage: '' }
        : entry
    ));
    try {
      const result = await AssetService.uploadAssetPhoto(
        targetId,
        item.file,
        (progress) => {
          updateQueue((current) => current.map((entry) =>
            entry.key === item.key ? { ...entry, progress } : entry
          ));
        },
        item.isPrimary,
        () => updateQueue((current) => current.map((entry) =>
          entry.key === item.key
            ? {
                ...entry,
                slowMessage: 'The backend may be waking from its free-tier sleep or processing the image. The first upload can take a minute.',
              }
            : entry
        ))
      );
      onPhotosChange(result.data.photos);
      objectUrlsRef.current.delete(item.previewUrl);
      URL.revokeObjectURL(item.previewUrl);
      updateQueue((current) => current.filter((entry) => entry.key !== item.key));
      setAnnouncement(`${item.file.name} uploaded successfully.`);
      return true;
    } catch (error) {
      const message = error.message || 'Upload failed. Please retry.';
      updateQueue((current) => current.map((entry) =>
        entry.key === item.key
          ? { ...entry, status: 'error', error: message }
          : entry
      ));
      setAnnouncement(`${item.file.name}: ${message}`);
      return false;
    }
  };

  const scheduleUpload = (item, targetId) => {
    uploadChainRef.current = uploadChainRef.current.then(() => uploadOne(item, targetId));
    return uploadChainRef.current;
  };

  useImperativeHandle(ref, () => ({
    async uploadPending(targetId) {
      await uploadChainRef.current;
      let success = true;
      for (const item of [...queueRef.current]) {
        if (item.status === 'uploading' || item.status === 'queued') continue;
        const uploaded = await uploadOne(item, targetId);
        if (!uploaded) success = false;
      }
      return success;
    },
    clear() {
      queueRef.current.forEach((item) => {
        URL.revokeObjectURL(item.previewUrl);
        objectUrlsRef.current.delete(item.previewUrl);
      });
      updateQueue([]);
      setAnnouncement('');
    },
  }));

  const addFiles = (fileList) => {
    const selected = Array.from(fileList || []);
    if (!selected.length) return;
    const pendingCount = queueRef.current.length;
    const remaining = MAX_PHOTOS - photos.length - pendingCount;
    const accepted = [];
    const rejected = [];
    let hasPrimary = photos.some((photo) => photo.isPrimary) ||
      queueRef.current.some((item) => item.isPrimary);

    for (const file of selected) {
      if (!file.size) {
        rejected.push(`${file.name}: the selected file is empty.`);
      } else if (!ALLOWED_TYPES.has(file.type)) {
        rejected.push(`${file.name}: choose JPG, PNG, or WEBP.`);
      } else if (file.size > MAX_FILE_BYTES) {
        rejected.push(`${file.name}: files must be 5 MB or smaller.`);
      } else if (accepted.length >= remaining) {
        rejected.push(`${file.name}: an asset can have up to 5 photos.`);
      } else {
        const item = {
          key: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
          file,
          previewUrl: URL.createObjectURL(file),
          status: assetId ? 'queued' : 'waiting',
          progress: 0,
          error: '',
          isPrimary: !hasPrimary,
        };
        if (!hasPrimary) hasPrimary = true;
        objectUrlsRef.current.add(item.previewUrl);
        accepted.push(item);
      }
    }

    if (accepted.length) {
      updateQueue((current) => [...current, ...accepted]);
      setAnnouncement(`${accepted.length} photo${accepted.length === 1 ? '' : 's'} ready.`);
      if (assetId) accepted.forEach((item) => { void scheduleUpload(item, assetId); });
    }
    if (rejected.length) setAnnouncement(rejected.join(' '));
  };

  const removeQueued = (item) => {
    URL.revokeObjectURL(item.previewUrl);
    objectUrlsRef.current.delete(item.previewUrl);
    updateQueue((current) => {
      const remaining = current.filter((entry) => entry.key !== item.key);
      if (item.isPrimary && !photos.some((photo) => photo.isPrimary) && remaining.length) {
        return remaining.map((entry, index) => ({ ...entry, isPrimary: index === 0 }));
      }
      return remaining;
    });
  };

  const setQueuedPrimary = (item) => {
    updateQueue((current) => current.map((entry) => ({
      ...entry,
      isPrimary: entry.key === item.key,
    })));
    setAnnouncement(`${item.file.name} will be the primary photo.`);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    if (!disabled) addFiles(event.dataTransfer.files);
  };

  return (
    <div className="space-y-3 md:col-span-3">
      <div
        role="region"
        tabIndex={disabled ? -1 : 0}
        aria-label="Photo upload area. Drop photos here or press Enter to browse."
        onClick={() => !disabled && browseRef.current?.click()}
        onKeyDown={(event) => {
          if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            browseRef.current?.click();
          }
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        className="rounded-xl border-2 border-dashed border-slate-400 p-5 text-center outline-none transition hover:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600"
      >
        <p className="font-semibold text-slate-800 dark:text-slate-100">Add asset photos</p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Drop JPG, PNG, or WEBP files here. Up to 5 photos, 5 MB each.
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation();
              browseRef.current?.click();
            }}
            className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Browse files
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation();
              cameraRef.current?.click();
            }}
            className="min-h-10 rounded-lg border border-slate-400 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            Take photo
          </button>
        </div>
        <input
          ref={browseRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          disabled={disabled}
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = '';
          }}
          aria-label="Browse for asset photos"
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          disabled={disabled}
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = '';
          }}
          aria-label="Take an asset photo"
        />
      </div>

      {queue.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2" aria-label="Selected photos">
          {queue.map((item) => (
            <li key={item.key} className="flex min-w-0 gap-3 rounded-lg border border-slate-300 p-3 dark:border-slate-600">
              <Image
                src={item.previewUrl}
                alt={`Preview of ${item.file.name}`}
                width={80}
                height={80}
                unoptimized
                className="h-20 w-20 shrink-0 rounded-md object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.file.name}</p>
                {item.status === 'uploading' ? (
                  <>
                    <progress className="mt-2 w-full" max="100" value={item.progress} aria-label={`Uploading ${item.file.name}`} />
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {item.slowMessage || `${item.progress}% uploaded`}
                    </p>
                  </>
                ) : item.status === 'error' ? (
                  <>
                    <p className="mt-1 text-xs text-red-700 dark:text-red-300">{item.error}</p>
                    <button
                      type="button"
                      disabled={disabled || !assetId}
                      onClick={() => { void scheduleUpload(item, assetId); }}
                      className="mt-1 text-xs font-semibold text-blue-700 underline disabled:opacity-50 dark:text-blue-300"
                    >
                      Retry
                    </button>
                  </>
                ) : (
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {item.status === 'queued' ? 'Waiting to upload' : 'Ready to upload after asset registration'}
                  </p>
                )}
                {item.isPrimary && (
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">Primary photo</p>
                )}
                {(item.status === 'waiting' || item.status === 'error') && !item.isPrimary && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setQueuedPrimary(item)}
                    className="mt-1 text-xs font-semibold text-blue-700 underline disabled:opacity-50 dark:text-blue-300"
                  >
                    Set as primary
                  </button>
                )}
                {(item.status === 'waiting' || item.status === 'error') && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => removeQueued(item)}
                    className="ml-3 text-xs font-semibold text-red-700 underline disabled:opacity-50 dark:text-red-300"
                  >
                    Remove
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {announcement && (
        <p className="text-sm text-slate-700 dark:text-slate-300" role="status" aria-live="polite">
          {announcement}
        </p>
      )}
    </div>
  );
});

export default PhotoUploader;
