import ResponsiveImage from './ResponsiveImage.jsx';

/**
 * Dark, image-backed hero used at the top of every inner page.
 * The site header sits transparently on top of it.
 */
export default function PageHero({ eyebrow, title, description, image }) {
  return (
    <section className="on-dark relative isolate flex min-h-[26rem] items-end overflow-hidden bg-ink text-ivory sm:min-h-[32rem] lg:min-h-[36rem]">
      {image && (
        <ResponsiveImage
          image={image}
          priority
          sizes="100vw"
          className="absolute inset-0 -z-10 bg-ink"
          imgClassName="animate-hero-zoom opacity-55"
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/50 to-ink/30" />

      <div className="container-site pt-36 pb-14 sm:pb-20">
        <div className="animate-fade-up max-w-3xl">
          {eyebrow && <p className="eyebrow eyebrow-light">{eyebrow}</p>}
          <h1 className="heading-xl mt-5">{title}</h1>
          {description && <p className="mt-6 max-w-2xl text-base leading-relaxed text-ivory/75 sm:text-lg">{description}</p>}
        </div>
      </div>
    </section>
  );
}
