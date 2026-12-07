import { useEffect, useState } from 'react';
import { fetchTestimonials } from '../../services/testimonialService.js';
import Reveal from '../common/Reveal.jsx';
import SectionHeading from '../common/SectionHeading.jsx';
import TestimonialCard from '../testimonials/TestimonialCard.jsx';

const LIMIT = 6;

/**
 * Homepage testimonials, from the API only (published testimonials; the
 * server never returns drafts). There are deliberately NO sample reviews:
 * while loading, when nothing is published, or if the API cannot be reached,
 * the section is not rendered at all, so no invented review is ever shown.
 *
 * The first featured testimonial is shown large; other featured ones get a
 * gold border; every other published testimonial is still listed.
 */
export default function Testimonials() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetchTestimonials({ limit: LIMIT })
      .then((data) => !cancelled && setItems(data.items))
      .catch(() => !cancelled && setItems([]));
    return () => {
      cancelled = true;
    };
  }, []);

  if (items.length === 0) return null;

  // The API returns featured testimonials first.
  const [first, ...others] = items;
  const lead = first.featured ? first : null;
  const grid = lead ? others : items;

  return (
    <section className="section bg-paper" aria-labelledby="testimonials-title">
      <div className="container-site">
        <SectionHeading
          eyebrow="Client words"
          title={<span id="testimonials-title">What our clients say</span>}
          intro="Feedback shared by clients we have worked with, published with their permission."
        />

        {lead && (
          <Reveal className="mt-14">
            <TestimonialCard testimonial={lead} variant="featured" />
          </Reveal>
        )}

        {grid.length > 0 && (
          <ul className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${lead ? 'mt-6' : 'mt-14'}`}>
            {grid.map((testimonial, index) => (
              <Reveal as="li" key={testimonial.id} delay={(index % 3) * 80}>
                <TestimonialCard testimonial={testimonial} highlight={testimonial.featured} />
              </Reveal>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
