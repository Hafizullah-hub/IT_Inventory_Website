import Image from 'next/image';
import { AssetService } from '../../services/api';

export default function PhotoGrid({
  photos = [],
  variant = 'grid',
  altPrefix = 'Asset photo',
  legacyImageId,
  documentId,
  onSetPrimary,
  onDelete,
  onDeleteLegacy,
  busy = false,
}) {
  if (!photos.length) {
    if (!legacyImageId || !documentId) return null;
    if (variant === 'list') {
      return (
        <Image
          src={AssetService.getAssetImageUrl(documentId)}
          alt={`${altPrefix} thumbnail`}
          width={48}
          height={48}
          unoptimized
          loading="lazy"
          className="h-12 w-12 rounded-md border border-slate-300 bg-slate-50 object-cover dark:border-slate-600 dark:bg-slate-900"
        />
      );
    }
    return (
      <figure className="max-w-sm overflow-hidden rounded-lg border border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-900">
        <Image
          src={AssetService.getAssetImageUrl(documentId)}
          alt={`${altPrefix}, existing asset photo`}
          width={1200}
          height={900}
          unoptimized
          loading="lazy"
          className="max-h-96 w-full object-contain"
        />
        {onDeleteLegacy && (
          <figcaption className="p-2 text-right">
            <button
              type="button"
              disabled={busy}
              onClick={onDeleteLegacy}
              className="text-xs font-semibold text-red-700 underline disabled:opacity-50 dark:text-red-300"
            >
              Remove existing photo
            </button>
          </figcaption>
        )}
      </figure>
    );
  }

  if (variant === 'list') {
    const cover = photos.find((photo) => photo.isPrimary) || photos[0];
    return (
      <Image
        src={AssetService.getPhotoUrl(cover.thumbFileId)}
        alt={`${altPrefix} thumbnail`}
        width={48}
        height={48}
        unoptimized
        loading="lazy"
        className="h-12 w-12 rounded-md border border-slate-300 bg-slate-50 object-cover dark:border-slate-600 dark:bg-slate-900"
      />
    );
  }

  return (
    <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${variant === 'detail' ? 'lg:grid-cols-4' : ''}`}>
      {photos.map((photo, index) => (
        <figure
          key={String(photo.fileId)}
          className="overflow-hidden rounded-lg border border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-900"
        >
          <Image
            src={AssetService.getPhotoUrl(variant === 'detail' ? photo.fileId : photo.thumbFileId)}
            alt={`${altPrefix}${photo.isPrimary ? ', primary photo' : ` ${index + 1}`}`}
            width={variant === 'detail' ? 1200 : 300}
            height={variant === 'detail' ? 900 : 300}
            unoptimized
            loading="lazy"
            className={`w-full object-contain ${variant === 'detail' ? 'max-h-96' : 'h-36'}`}
          />
          <figcaption className="flex flex-wrap items-center justify-between gap-2 p-2 text-xs">
            {photo.isPrimary ? (
              <span className="font-semibold text-blue-700 dark:text-blue-300">Primary</span>
            ) : <span className="text-slate-500">Photo {index + 1}</span>}
            {(onSetPrimary || onDelete) && (
              <span className="flex gap-2">
                {onSetPrimary && !photo.isPrimary && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onSetPrimary(photo)}
                    className="font-semibold text-blue-700 underline disabled:opacity-50 dark:text-blue-300"
                  >
                    Set primary
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDelete(photo)}
                    className="font-semibold text-red-700 underline disabled:opacity-50 dark:text-red-300"
                  >
                    Remove
                  </button>
                )}
              </span>
            )}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
