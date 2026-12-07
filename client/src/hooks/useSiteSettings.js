import { useContext, useMemo } from 'react';
import { SiteSettingsContext } from '../context/siteSettingsContextValue.js';
import { defaultEmailSubject, defaultWhatsAppMessage, formatAddress, mailtoHref, telHref, whatsappHref } from '../utils/contactLinks.js';

/** { settings, status, reload }: the website settings (see SiteSettingsContext.jsx). */
export const useSiteSettings = () => useContext(SiteSettingsContext);

/**
 * Business contact details and ready-made links, from the website settings:
 *   const { name, phone, telHref, mailto, whatsapp } = useBusinessContact();
 *   <a href={whatsapp('Hello, ...')}>
 */
export function useBusinessContact() {
  const { settings } = useSiteSettings();
  const business = settings.business;
  return useMemo(
    () => ({
      name: business.businessName,
      city: business.city,
      phone: business.primaryPhone,
      alternatePhone: business.alternatePhone,
      email: business.businessEmail,
      whatsappNumber: business.whatsappNumber,
      address: formatAddress(business),
      telHref: telHref(business.primaryPhone),
      alternateTelHref: business.alternatePhone ? telHref(business.alternatePhone) : null,
      mailto: ({ subject = defaultEmailSubject(business.businessName), body } = {}) => mailtoHref(business.businessEmail, { subject, body }),
      whatsapp: (message = defaultWhatsAppMessage(business.businessName)) => whatsappHref(business.whatsappNumber, message),
    }),
    [business],
  );
}
