import { AlertCircle, CheckCircle2, ChevronDown, Mail, MessageCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ENQUIRY_LIMITS, ENQUIRY_SERVICE_OPTIONS, getEnquiryServiceLabel, normalizePhone } from '../../config/enquiry.js';
import { getErrorMessage } from '../../services/api.js';
import { submitEnquiry } from '../../services/enquiryService.js';
import { useBusinessContact } from '../../hooks/useSiteSettings.js';
import { formatEnquiryMessage } from '../../utils/contactLinks.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELD_ORDER = ['customerName', 'phone', 'email', 'service', 'location', 'message'];

const emptyValues = (service = '') => ({
  customerName: '',
  phone: '',
  email: '',
  service: ENQUIRY_SERVICE_OPTIONS.some((o) => o.value === service) ? service : '',
  location: '',
  message: '',
  website: '', // honeypot
});

function Field({ id, label, required, error, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between text-[0.7rem] font-medium tracking-[0.2em] text-ink uppercase">
        <span>
          {label}
          {required && (
            <>
              <span aria-hidden="true" className="ml-1 text-bronze">
                *
              </span>
              <span className="sr-only"> (required)</span>
            </>
          )}
        </span>
        {!required && <span className="tracking-normal text-stone normal-case">Optional</span>}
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
 * Website enquiry form, saved through POST /api/enquiries.
 *
 * - Success is shown only after the server confirms the enquiry was saved.
 * - On any failure the typed values are kept, and the visitor can send the
 *   same details via WhatsApp or email instead.
 * - Double submission is blocked while a request is in flight.
 * - "website" is a hidden honeypot field that only bots fill in.
 */
export default function ContactForm({ defaultService = '' }) {
  const contact = useBusinessContact();
  const [outcome, setOutcome] = useState(null); // { type: 'sent', message } | { type: 'error', values, message } | { type: 'invalid' }
  const inFlightRef = useRef(false);
  const successRef = useRef(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ mode: 'onTouched', defaultValues: emptyValues(defaultService) });

  const messageLength = watch('message')?.length ?? 0;
  const describedBy = (id, hasHint) => (errors[id] ? `${id}-error` : hasHint ? `${id}-hint` : undefined);

  useEffect(() => {
    if (outcome?.type === 'sent') successRef.current?.focus();
  }, [outcome]);

  const onSubmit = async (values) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setOutcome(null);
    const cleaned = {
      ...values,
      customerName: values.customerName.trim(),
      phone: values.phone.trim(),
      email: values.email.trim(),
      location: values.location.trim(),
      message: values.message.trim(),
    };

    try {
      const result = await submitEnquiry(cleaned);
      setOutcome({ type: 'sent', message: result.message });
      reset(emptyValues());
    } catch (error) {
      const details = error?.response?.status === 400 ? error.response.data?.details : null;
      const fieldErrors = details ? FIELD_ORDER.filter((field) => details[field]) : [];
      if (fieldErrors.length > 0) {
        fieldErrors.forEach((field) => setError(field, { type: 'server', message: details[field] }));
        setFocus(fieldErrors[0]);
        setOutcome({ type: 'invalid' });
      } else {
        setOutcome({ type: 'error', values: cleaned, message: getErrorMessage(error) });
      }
    } finally {
      inFlightRef.current = false;
    }
  };

  if (outcome?.type === 'sent') {
    return (
      <div className="border border-sand bg-white p-6 shadow-[0_30px_80px_-50px_rgba(28,26,23,0.45)] sm:p-10">
        <div ref={successRef} tabIndex={-1} role="status" className="outline-none">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-6 font-display text-3xl sm:text-4xl">Enquiry received</h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-stone">{outcome.message}</p>
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={() => setOutcome(null)} className="btn-outline">
            Send another enquiry
          </button>
          <a href={contact.whatsapp()} target="_blank" rel="noopener noreferrer" className="btn-primary">
            <MessageCircle className="h-4 w-4" aria-hidden="true" /> Chat on WhatsApp
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </div>
    );
  }

  const handoffMessage =
    outcome?.type === 'error'
      ? formatEnquiryMessage({ ...outcome.values, serviceLabel: getEnquiryServiceLabel(outcome.values.service) }, contact.name)
      : '';

  return (
    <div className="border border-sand bg-white p-6 shadow-[0_30px_80px_-50px_rgba(28,26,23,0.45)] sm:p-10">
      <h2 className="font-display text-3xl sm:text-4xl">Send us your requirements</h2>
      <p className="mt-3 text-sm text-stone">
        Fields marked <span aria-hidden="true" className="text-bronze">*</span>
        <span className="sr-only">with an asterisk</span> are required.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        aria-busy={isSubmitting}
        aria-label="Enquiry form"
        className="relative mt-8 grid gap-6 sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <Field id="customerName" label="Full name" required error={errors.customerName}>
            <input
              id="customerName"
              type="text"
              autoComplete="name"
              maxLength={ENQUIRY_LIMITS.customerName}
              className="input-field"
              aria-required="true"
              aria-invalid={errors.customerName ? 'true' : 'false'}
              aria-describedby={describedBy('customerName')}
              {...register('customerName', {
                validate: (v) => {
                  const value = v.trim();
                  if (!value) return 'Please enter your name.';
                  if (value.length < 2) return 'Name must be at least 2 characters.';
                  return value.length <= ENQUIRY_LIMITS.customerName || `Name must be ${ENQUIRY_LIMITS.customerName} characters or fewer.`;
                },
              })}
            />
          </Field>
        </div>

        <Field id="phone" label="Phone number" required error={errors.phone} hint="WhatsApp number preferred">
          <input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="98765 43210"
            maxLength={20}
            className="input-field"
            aria-required="true"
            aria-invalid={errors.phone ? 'true' : 'false'}
            aria-describedby={describedBy('phone', true)}
            {...register('phone', {
              validate: (v) => {
                if (!v.trim()) return 'Please enter your phone number.';
                return Boolean(normalizePhone(v)) || 'Enter a valid 10-digit mobile number, or include your country code.';
              },
            })}
          />
        </Field>

        <Field id="email" label="Email address" error={errors.email}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            maxLength={ENQUIRY_LIMITS.email}
            className="input-field"
            aria-invalid={errors.email ? 'true' : 'false'}
            aria-describedby={describedBy('email')}
            {...register('email', {
              validate: (v) => !v.trim() || EMAIL_PATTERN.test(v.trim()) || 'Enter a valid email address.',
            })}
          />
        </Field>

        <Field id="service" label="Service required" required error={errors.service}>
          <div className="relative">
            <select
              id="service"
              className="input-field appearance-none pr-10"
              aria-required="true"
              aria-invalid={errors.service ? 'true' : 'false'}
              aria-describedby={describedBy('service')}
              {...register('service', { required: 'Please choose a service.' })}
            >
              <option value="" disabled>
                Select a service
              </option>
              {ENQUIRY_SERVICE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-stone" aria-hidden="true" />
          </div>
        </Field>

        <Field id="location" label="Project location" required error={errors.location} hint="Area and city, e.g. Andheri West, Mumbai">
          <input
            id="location"
            type="text"
            autoComplete="address-level2"
            maxLength={ENQUIRY_LIMITS.location}
            className="input-field"
            aria-required="true"
            aria-invalid={errors.location ? 'true' : 'false'}
            aria-describedby={describedBy('location', true)}
            {...register('location', {
              validate: (v) => Boolean(v.trim()) || 'Please tell us where the project is.',
            })}
          />
        </Field>

        <div className="sm:col-span-2">
          <Field
            id="message"
            label="Message / project requirements"
            required
            error={errors.message}
            hint="Tell us about the space, its size and your timeline."
          >
            <textarea
              id="message"
              rows={5}
              maxLength={ENQUIRY_LIMITS.message}
              className="input-field resize-y"
              aria-required="true"
              aria-invalid={errors.message ? 'true' : 'false'}
              aria-describedby={describedBy('message', true)}
              {...register('message', {
                validate: (v) => {
                  const value = v.trim();
                  if (!value) return 'Please tell us a little about your requirements.';
                  if (value.length < ENQUIRY_LIMITS.messageMin) return `Please write at least ${ENQUIRY_LIMITS.messageMin} characters.`;
                  return value.length <= ENQUIRY_LIMITS.message || `Message must be ${ENQUIRY_LIMITS.message} characters or fewer.`;
                },
              })}
            />
          </Field>
          <p className="mt-1 text-right text-xs text-stone" aria-hidden="true">
            {messageLength} / {ENQUIRY_LIMITS.message}
          </p>
        </div>

        {/* Honeypot: hidden from people and assistive technology; bots that fill every field are filtered out. */}
        <div aria-hidden="true" className="absolute -left-[10000px] top-0 h-px w-px overflow-hidden">
          <label htmlFor="website">Leave this field empty</label>
          <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
        </div>

        <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={isSubmitting}>
            {isSubmitting ? 'Sending…' : 'Send Enquiry'}
          </button>
          <p className="text-sm text-stone">
            Prefer to chat?{' '}
            <a href={contact.whatsapp()} target="_blank" rel="noopener noreferrer" className="text-bronze underline-offset-4 hover:underline">
              Message us on WhatsApp
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </div>
      </form>

      <div aria-live="polite">
        {outcome?.type === 'invalid' && (
          <p role="alert" className="mt-6 flex items-start gap-3 border-l-2 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Please correct the highlighted fields and try again.
          </p>
        )}

        {outcome?.type === 'error' && (
          <div role="alert" className="mt-8 border border-red-200 bg-red-50/60 p-5 sm:p-6">
            <p className="font-display text-2xl">We couldn’t send your enquiry</p>
            <p className="mt-2 text-sm leading-relaxed text-stone">
              {outcome.message} Your enquiry has <strong className="font-medium text-ink">not</strong> been sent, but your details
              are still in the form. Try again, or send the same details via WhatsApp or email.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <a href={contact.whatsapp(handoffMessage)} target="_blank" rel="noopener noreferrer" className="btn-primary">
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> Send via WhatsApp
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <a
                href={contact.mailto({ subject: `Enquiry: ${getEnquiryServiceLabel(outcome.values.service)}`, body: handoffMessage })}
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
