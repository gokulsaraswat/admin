/** Languages: major world + Indian. Auto = browser language, else IP country
 *  suggestion from /api/locale (Vercel geo header, nothing stored). */
export const LANGUAGES = [
  ["auto","Auto (detect)"],["en","English"],["hi","हिन्दी Hindi"],["bn","বাংলা Bengali"],["ta","தமிழ் Tamil"],
  ["te","తెలుగు Telugu"],["mr","मराठी Marathi"],["gu","ગુજરાતી Gujarati"],["kn","ಕನ್ನಡ Kannada"],["ml","മലയാളം Malayalam"],
  ["pa","ਪੰਜਾਬੀ Punjabi"],["ur","اردو Urdu"],["or","ଓଡ଼ିଆ Odia"],["as","অসমীয়া Assamese"],
  ["es","Español"],["fr","Français"],["de","Deutsch"],["pt","Português"],["ja","日本語"],["zh","中文"],["ar","العربية"],["ru","Русский"],
] as const;
const COUNTRY_LANG: Record<string,string> = { IN:"hi", BD:"bn", PK:"ur", ES:"es", MX:"es", FR:"fr", DE:"de", BR:"pt", PT:"pt", JP:"ja", CN:"zh", TW:"zh", AE:"ar", SA:"ar", RU:"ru" };
export function languageForCountry(country: unknown): string {
  return typeof country === "string" ? COUNTRY_LANG[country.toUpperCase()] ?? "en" : "en";
}
export function detectLanguage(browserLang: unknown, country?: unknown): string {
  const code = typeof browserLang === "string" ? browserLang.slice(0,2).toLowerCase() : "";
  return LANGUAGES.some(([v]) => v === code) ? code : languageForCountry(country);
}
