"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type Language = 'en' | 'hi' | 'bn' | 'gu';

export const LANGUAGES = {
    en: { code: 'en', name: 'English', nativeName: 'English' },
    hi: { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
    bn: { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
    gu: { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
} as const;

interface TranslationContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    translate: (text: string) => Promise<string>;
    t: (text: string) => string;
    isTranslating: boolean;
}

const TranslationContext = createContext<TranslationContextType | undefined>(undefined);

// In-memory translation cache
const translationCache = new Map<string, string>();

// localStorage key for translations
const TRANSLATIONS_STORAGE_KEY = 'tatva-translations';

// Load translations from localStorage
function loadTranslationsFromStorage(): Map<string, string> {
    try {
        const stored = localStorage.getItem(TRANSLATIONS_STORAGE_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            return new Map(Object.entries(parsed));
        }
    } catch (error) {
        console.error('Error loading translations from localStorage:', error);
    }
    return new Map();
}

// Save translations to localStorage
function saveTranslationsToStorage(translations: Map<string, string>) {
    try {
        const obj = Object.fromEntries(translations);
        localStorage.setItem(TRANSLATIONS_STORAGE_KEY, JSON.stringify(obj));
    } catch (error) {
        console.error('Error saving translations to localStorage:', error);
    }
}

export function TranslationProvider({ children }: { children: React.ReactNode }) {
    const [language, setLanguageState] = useState<Language>('en');
    const [isTranslating, setIsTranslating] = useState(false);
    const [translations, setTranslations] = useState<Map<string, string>>(new Map());
    const [isInitialized, setIsInitialized] = useState(false);

    // Load language and translations from localStorage on mount
    useEffect(() => {
        const savedLanguage = localStorage.getItem('tatva-language') as Language;
        if (savedLanguage && Object.keys(LANGUAGES).includes(savedLanguage)) {
            setLanguageState(savedLanguage);
        }

        // Load cached translations from localStorage
        const storedTranslations = loadTranslationsFromStorage();
        if (storedTranslations.size > 0) {
            setTranslations(storedTranslations);
            // Also populate in-memory cache
            storedTranslations.forEach((value, key) => {
                translationCache.set(key, value);
            });
        }

        setIsInitialized(true);
    }, []);

    const setLanguage = useCallback((lang: Language) => {
        setLanguageState(lang);
        localStorage.setItem('tatva-language', lang);
        // Clear translations when language changes
        setTranslations(new Map());
    }, []);

    const translate = useCallback(async (text: string): Promise<string> => {
        // If English or empty text, return as is
        if (language === 'en' || !text.trim()) {
            return text;
        }

        // Check cache first
        const cacheKey = `${language}:${text}`;
        if (translationCache.has(cacheKey)) {
            return translationCache.get(cacheKey)!;
        }

        // Check local state
        if (translations.has(cacheKey)) {
            return translations.get(cacheKey)!;
        }

        try {
            setIsTranslating(true);
            const response = await fetch('/api/translate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, target: language }),
            });

            if (!response.ok) {
                console.error('Translation failed:', await response.text());
                return text;
            }

            const data = await response.json();
            const translatedText = data.translatedText || text;

            // Cache the translation in memory
            translationCache.set(cacheKey, translatedText);

            // Update state and save to localStorage
            setTranslations(prev => {
                const newTranslations = new Map(prev).set(cacheKey, translatedText);
                saveTranslationsToStorage(newTranslations);
                return newTranslations;
            });

            return translatedText;
        } catch (error) {
            console.error('Translation error:', error);
            return text;
        } finally {
            setIsTranslating(false);
        }
    }, [language, translations]);

    // Synchronous translation function (returns from cache or original text)
    const t = useCallback((text: string): string => {
        if (language === 'en' || !text.trim()) {
            return text;
        }

        const cacheKey = `${language}:${text}`;
        return translationCache.get(cacheKey) || translations.get(cacheKey) || text;
    }, [language, translations]);

    return (
        <TranslationContext.Provider value={{ language, setLanguage, translate, t, isTranslating }}>
            {children}
        </TranslationContext.Provider>
    );
}

export function useTranslation() {
    const context = useContext(TranslationContext);
    if (context === undefined) {
        throw new Error('useTranslation must be used within a TranslationProvider');
    }
    return context;
}
