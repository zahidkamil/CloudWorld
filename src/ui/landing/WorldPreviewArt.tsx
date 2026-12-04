import { worldById, type WorldId } from '@/themes/worlds';

/** Every world card shows a capture of its real scene: public/worlds/<id>/preview.webp. */
export function WorldPreviewArt({ themeId }: { themeId: WorldId }) {
  return (
    <img
      className="world-preview-img"
      src={`${import.meta.env.BASE_URL}worlds/${themeId}/preview.webp`}
      alt={`${worldById(themeId)?.name ?? themeId.replaceAll('-', ' ')} preview`}
      loading="lazy"
    />
  );
}
