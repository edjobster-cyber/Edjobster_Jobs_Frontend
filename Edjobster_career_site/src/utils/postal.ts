// Utilities for resolving country to validator.js postal code locale
import countries from 'i18n-iso-countries';
import en from 'i18n-iso-countries/langs/en.json';
countries.registerLocale(en as any);

// Basic name->ISO2 mapping for common countries + fallbacks
export const nameToCode = (name: string): string => {
  const n = (name || '').trim();
  if (!n) return '';
  const code = countries.getAlpha2Code(n, 'en');
  return (code || '').toUpperCase();
};

// Resolve country object/string to a validator.js locale code
export const getPostalLocale = (country: any): any => {
  if (!country) return 'any';

  // validator supported locales (subset; unknown -> 'any')
  const supported = new Set([
    'AD','AT','AU','AZ','BA','BE','BG','BR','BY','CA','CH','CN','CZ','DE','DK','DO','DZ','EE','ES','FI','FR','GB','GR','HR','HU','ID','IE','IL','IN','IR','IS','IT','JP','KE','KR','LI','LT','LU','LV','MT','MX','MY','NL','NO','NP','NZ','PH','PK','PL','PR','PT','RO','RU','SA','SE','SG','SI','SK','TH','TN','TR','UA','US','ZA','ZM'
  ]);

  // 1) If string: 2-letter code or name
  if (typeof country === 'string') {
    const c = country.trim();
    const maybeCode = c.length === 2 ? c.toUpperCase() : nameToCode(c);
    return supported.has(maybeCode) ? maybeCode : 'any';
    }

  // 2) If object: prefer common code fields, then name
  const code = (country.code || country.iso2 || country.alpha2 || '').toString().toUpperCase();
  if (code && supported.has(code)) return code;

  const name = (country.name || country.label || '').toString();
  const mapped = nameToCode(name);
  return supported.has(mapped) ? mapped : 'any';
};
