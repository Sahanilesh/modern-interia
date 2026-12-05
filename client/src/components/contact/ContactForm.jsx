import { AlertCircle, CheckCircle2, ChevronDown, Clock, Mail, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { SITE } from '../../config/site.js';
import { getServiceBySlug, SERVICES } from '../../data/services.js';
import { getErrorMessage } from '../../services/api.js';
import { submitEnquiry } from '../../services/enquiryService.js';
import { formatEnquiryMessage, mailtoHref, whatsappHref } from '../../utils/contactLinks.js';

const OTHER_SERVICE = { value: 'other', label: 'Other / Not sure yet' };
const SERVICE_OPTIONS = [...SERVICES.map((s) => ({ value: s.slug, label: s.title })), OTHER_SERVICE];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Indian mobile (optionally +91 / 0 prefixed) or any international number with 8-15 digits.
const isValidPhone = (value) => {
  const compact = value.replace(/[\s\-().]/g, '');
  return /^(?:\+?91|0)?[6-9]\d{9}$/.test(compact) || /^\+\d{8,15}$/.test(compact);
};

const serviceLabel = (value) => getServiceBySlug(value)?.title ?? OTHER_SERVICE.label;

function Field({ id, label, optional, error, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between text-[0.7rem] font-medium tracking-[0.2em] text-ink uppercase">
        <span>{label}</span>
        {optional && <span className="tracking-normal text-stone normal-case">Optional</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-2 text-xs text-stone">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-red-700">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error.message}
        </p>
      )}
    </div>
  );
}

/**
 * Enquiry form with client-side validation.
 *
 * While SITE.enquiryApiEnabled is false (until Phase 4), submitting does NOT
 * send data anywhere. Instead it clearly says online submission is pending
 * and offers to send the same details via WhatsApp or email.
 */
export default function ContactForm({ defaultService = '' }) {
  const [outcome, setOutcome] = useState(null); // { type: 'pending' | 'sent' | 'error', values?, message? }
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: 'onTouched',
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      service: SERVICE_OPTIONS.some((o) => o.value === defaultService) ? defaultService : '',
      message: '',
    },
  });

  const describedBy = (id, hasHint) => (errors[id] ? `${id}-error` : hasHint ? `${id}-hint` : undefined);

  const onSubmit = async (values) => {
    const cleaned = { ...values, name: values.name.trim(), email: values.email.trim(), message: values.message.trim() };

    if (!SITE.enquiryApiEnabled) {
      setOutcome({ type: 'pending', values: cleaned });
      return;
    }

    try {
      await submitEnquiry(cleaned);
      setOutcome({ type: 'sent' });
      reset();
    } catch (error) {
      setOutcome({ type: 'error', values: cleaned, message: getErrorMessage(error) });
    }
  };

  const handoffMessage = outcome?.values
    ? formatEnquiryMessage({ ...outcome.values, serviceLabel: serviceLabel(outcome.values.service) })
    : '';

  return (
    <div className="border border-sand bg-white p-6 shadow-[0_30px_80px_-50px_rgba(28,26,23,0.45)] sm:p-10">
      <h2 className="font-display text-3xl sm:text-4xl">Send us your requirements</h2>

      {!SITE.enquiryApiEnabled && (
        <p className="mt-5 flex items-start gap-3 border-l-2 border-gold bg-paper px-4 py-3 text-sm leading-relaxed text-stone">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />
          <span>
            <strong className="font-medium text-ink">Online form submission is coming soon.</strong> You can fill in the form now
            and send your enquiry through WhatsApp or email in one tap.
          </span>
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 grid gap-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field id="name" label="Full name" error={errors.name}>
            <input
              id="name"
              type="text"
              autoComplete="name"
              className="input-field"
              aria-invalid={errors.name ? 'true' : 'false'}
              aria-describedby={describedBy('name')}
              {...register('name', {
                required: 'Please enter your name.',
                validate: (v) => v.trim().length >= 2 || 'Name must be at least 2 characters.',
                maxLength: { value: 80, message: 'Name must be 80 characters or fewer.' },
              })}
            />
          </Field>
        </div>

        <Field id="phone" label="Phone" error={errors.phone} hint="WhatsApp number preferred">
          <input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="98765 43210"
            className="input-field"
            aria-invalid={errors.phone ? 'true' : 'false'}
            aria-describedby={describedBy('phone', true)}
            {...register('phone', {
              required: 'Please enter your phone number.',
              validate: (v) => isValidPhone(v) || 'Enter a valid 10-digit mobile number (or include your country code).',
            })}
          />
        </Field>

        <Field id="email" label="Email" optional error={errors.email}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="input-field"
            aria-invalid={errors.email ? 'true' : 'false'}
            aria-describedby={describedBy('email')}
            {...register('email', {
              validate: (v) => !v.trim() || EMAIL_PATTERN.test(v.trim()) || 'Enter a valid email address.',
            })}
          />
        </Field>

        <div className="sm:col-span-2">
          <Field id="service" label="Service required" error={errors.service}>
            <div className="relative">
              <select
                id="service"
                className="input-field appearance-none pr-10"
                aria-invalid={errors.service ? 'true' : 'false'}
                aria-describedby={describedBy('service')}
                {...register('service', { required: 'Please choose a service.' })}
              >
                <option value="" disabled>
                  Select a service
                </option>
                {SERVICE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-stone" aria-hidden="true" />
            </div>
          </Field>
        </div>

        <div className="sm:col-span-2">
          <Field id="message" label="Message" error={errors.message} hint="Tell us about the space, its size, location and timeline.">
            <textarea
              id="message"
              rows={5}
              className="input-field resize-y"
              aria-invalid={errors.message ? 'true' : 'false'}
              aria-describedby={describedBy('message', true)}
              {...register('message', {
                required: 'Please tell us a little about your requirements.',
                validate: (v) => v.trim().length >= 10 || 'Please write at least 10 characters.',
                maxLength: { value: 1000, message: 'Message must be 1000 characters or fewer.' },
              })}
            />
          </Field>
        </div>

        <div className="sm:col-span-2">
          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={isSubmitting}>
            {isSubmitting ? 'Sending…' : SITE.enquiryApiEnabled ? 'Send Enquiry' : 'Prepare Enquiry'}
          </button>
        </div>
      </form>

      <div aria-live="polite">
        {outcome?.type === 'sent' && (
          <p className="mt-8 flex items-start gap-3 border-l-2 border-emerald-600 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Thank you. Your enquiry has been sent and we will get back to you soon.
          </p>
        )}

        {(outcome?.type === 'pending' || outcome?.type === 'error') && (
          <div className="mt-8 border border-gold/60 bg-paper p-5 sm:p-6">
            <p className="font-display text-2xl">
              {outcome.type === 'pending' ? 'Your enquiry is ready to send' : 'We couldn’t send your enquiry online'}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-stone">
              {outcome.type === 'pending'
                ? 'Online submission isn’t active yet, so your details have not been sent. Choose WhatsApp or email below: your message will be filled in for you.'
                : `${outcome.message} Your details have not been sent. Please send them via WhatsApp or email instead.`}
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <a href={whatsappHref(handoffMessage)} target="_blank" rel="noopener noreferrer" className="btn-primary">
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> Send via WhatsApp
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <a
                href={mailtoHref({ subject: `Enquiry: ${serviceLabel(outcome.values.service)}`, body: handoffMessage })}
                className="btn-outline"
              >
                <Mail className="h-4 w-4" aria-hidden="true" /> Send via Email
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
