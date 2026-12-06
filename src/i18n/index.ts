import { createI18n } from "vue-i18n";
import en from "../locales/en.json";
import de from "../locales/de.json";

export const DEFAULT_EDITOR_LANGUAGE = "en";

const messages = {
    en,
    de
};

export type EditorMessages = typeof en;

const i18n = createI18n({
    legacy: false,
    locale: DEFAULT_EDITOR_LANGUAGE,
    fallbackLocale: DEFAULT_EDITOR_LANGUAGE,
    messages,
    // help texts contain intentional HTML markup
    warnHtmlMessage: false,
});

export const availableEditorLanguages: string[] = Object.keys(messages);

export function applyEditorLanguage(code: string | undefined | null): string {
    const resolved = code && availableEditorLanguages.includes(code) ? code : DEFAULT_EDITOR_LANGUAGE;
    i18n.global.locale.value = resolved as typeof i18n.global.locale.value;
    document.documentElement.lang = resolved;
    return resolved;
}

export const t = i18n.global.t;

export default i18n;
