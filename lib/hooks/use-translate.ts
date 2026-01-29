"use client";

import { useState, useEffect } from 'react';
import { useTranslation } from '@/lib/contexts/translation-context';

/**
 * Hook to translate text and automatically update when language changes
 * @param text - The text to translate
 * @returns The translated text
 */
export function useTranslate(text: string): string {
    const { language, translate } = useTranslation();
    const [translatedText, setTranslatedText] = useState(text);

    useEffect(() => {
        if (language === 'en') {
            setTranslatedText(text);
            return;
        }

        let isCancelled = false;

        translate(text).then(result => {
            if (!isCancelled) {
                setTranslatedText(result);
            }
        });

        return () => {
            isCancelled = true;
        };
    }, [text, language, translate]);

    return translatedText;
}
