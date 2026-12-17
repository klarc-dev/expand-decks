/** Klarc's usual closing slide, shared by every seeded deck. */
export const closingSlide = {
  blockType: 'cta',
  eyebrow: 'Un premier échange',
  title: 'Parlons de votre situation',
  subtitle:
    'Nous vous offrons un premier échange de 30 minutes pour faire le point sur vos besoins.',
  primaryAction: 'Prendre rendez-vous · klarc.com/meeting',
  primaryActionUrl: '{org.bookingUrl}',
  // Placeholder within the schema limit; seeds replace it with `officesFooter()` after conversion.
  footerNote: 'Toulouse · Lyon',
};

/** Office footer of Klarc's general presentation, kept as rich text so each
 * phone number and address carries its own PDF link. */
export function officesFooter() {
  const text = (value: string, format = 0) => ({
    mode: 'normal',
    text: value,
    type: 'text',
    style: '',
    detail: 0,
    format,
    version: 1,
  });
  const link = (label: string, url: string) => ({
    type: 'link',
    fields: { url, newTab: false, linkType: 'custom' },
    format: '',
    indent: 0,
    version: 3,
    children: [text(label)],
    direction: null,
  });
  const office = (city: string, address: string, phone: string, tel: string, email: string) => ({
    type: 'paragraph',
    format: '',
    indent: 0,
    version: 1,
    children: [
      text(city, 1),
      text(` · ${address} · `),
      link(phone, `tel:${tel}`),
      text(' · '),
      link(email, `mailto:${email}`),
    ],
    direction: null,
    textStyle: '',
    textFormat: 1,
  });
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: null,
      children: [
        office(
          'Toulouse',
          '15 rue d’Alsace-Lorraine, 31000',
          '+33 (0)5 61 38 53 52',
          '+33561385352',
          'toulouse@klarc.com',
        ),
        office(
          'Lyon',
          '3 rue de Genève, 69006',
          '+33 (0)5 25 63 09 36',
          '+33525630936',
          'lyon@klarc.com',
        ),
      ],
    },
  };
}
