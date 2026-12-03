import type { Photo } from "@/lib/restaurantPhotos";

/** A restaurant's own pictures or menu pages. Tapping one opens it full size. */
export default function RestaurantGallery({ title, photos, tall = false }: { title: string; photos: Photo[]; tall?: boolean }) {
  if (photos.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((photo, i) => (
          <li key={photo.path}>
            <a
              href={photo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block overflow-hidden rounded-2xl border border-border bg-muted transition-transform hover:scale-[1.02]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- our own storage, already resized before upload */}
              <img
                src={photo.url}
                alt={`${title} ${i + 1}`}
                loading="lazy"
                className={`w-full object-cover object-top ${tall ? "aspect-[3/4]" : "aspect-square"}`}
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
