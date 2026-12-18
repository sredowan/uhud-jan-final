import { Project, SiteSettings, UnitConfig } from '../types';

/** wa.me needs the full international number, so a local 01XXX number gets Bangladesh's 880 prefix. */
export const whatsappLink = (settings: SiteSettings, message?: string): string | null => {
  let digits = (settings.contact.whatsapp || settings.contact.phone || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = `88${digits}`;
  else if (digits.length === 10 && digits.startsWith('1')) digits = `880${digits}`;
  if (!digits) return null;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
};

export const telLink = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

export const mapsLink = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

export const formatSize = (size?: string) => {
  const value = (size || '').trim();
  if (!value) return 'Size on request';
  return /^[\d,.]+$/.test(value) ? `${Number(value.replace(/,/g, '')).toLocaleString('en-US')} sq ft` : value;
};

export const sortUnits = (units: UnitConfig[] = []) =>
  [...units].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));

const range = (values: number[], unit: string) => {
  const nums = values.filter(n => n > 0);
  if (!nums.length) return '';
  const min = Math.min(...nums), max = Math.max(...nums);
  const f = (n: number) => n.toLocaleString('en-US');
  return `${min === max ? f(min) : `${f(min)} to ${f(max)}`} ${unit}`;
};

export const sizeRange = (p: Project) =>
  range((p.units || []).map(u => parseFloat((u.size || '').replace(/,/g, ''))).filter(n => !Number.isNaN(n)), 'sq ft');

export const bedroomRange = (p: Project) =>
  range((p.units || []).map(u => Number(u.bedrooms)), 'bedrooms');

export interface DescriptionSection {
  heading?: string;
  paragraphs: string[];
  items: { label?: string; text: string }[];
}

/**
 * Descriptions are typed into one plain text box in Admin. This reads the pattern already in use:
 * "Heading:" lines start a section and indented "Label: text" lines become its list.
 */
export const parseDescription = (text: string): DescriptionSection[] => {
  const sections: DescriptionSection[] = [{ paragraphs: [], items: [] }];
  const current = () => sections[sections.length - 1];

  for (const line of (text || '').split(/\r?\n/)) {
    const value = line.trim();
    if (!value) continue;
    const labelled = value.match(/^([^:.]{2,60}):\s*(.*)$/);

    if (/^\s{2,}/.test(line)) {
      current().items.push(labelled?.[2] ? { label: labelled[1], text: labelled[2] } : { text: value });
    } else if (value.endsWith(':') && labelled) {
      const intro = labelled[2].replace(/:$/, '.');
      sections.push({ heading: labelled[1], paragraphs: intro ? [intro] : [], items: [] });
    } else if (labelled?.[2] && labelled[1].length <= 30) {
      current().items.push({ label: labelled[1], text: labelled[2] });
    } else {
      current().paragraphs.push(value);
    }
  }
  return sections.filter(s => s.heading || s.paragraphs.length || s.items.length);
};
