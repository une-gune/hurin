export interface Sticker {
  id: string;
  emoji: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

export interface FurinState {
  theme: 'day' | 'fireworks' | 'fireflies';
  bellColor: string;
  stickers: Sticker[];
  tanzakuText: string;
  windSpeed: 'none' | 'gentle' | 'medium' | 'strong';
}

/**
 * Serializes the wind chime configuration state into a URL-safe Base64 string.
 * Safely handles Unicode characters (such as Korean text or emojis) using
 * encodeURIComponent and unescape before converting to Base64.
 * 
 * @param state The current FurinState to serialize.
 * @returns A URL-safe Base64 string representing the state.
 */
export function serializeState(state: FurinState): string {
  try {
    const jsonString = JSON.stringify(state);
    // Encode unicode characters safely for btoa
    const utf8Encoded = unescape(encodeURIComponent(jsonString));
    const base64 = btoa(utf8Encoded);
    
    // Replace characters to make the Base64 URL-safe and trim trailing padding '='
    return base64
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  } catch (error) {
    console.error('Failed to serialize FurinState:', error);
    return '';
  }
}

/**
 * Deserializes a URL-safe Base64 string back into a FurinState object.
 * Performs deep verification of the parsed JSON structure to ensure type safety.
 * Returns null if the string is empty, malformed, or fails structure validation.
 * 
 * @param serialized The URL-safe Base64 string to deserialize.
 * @returns The deserialized FurinState object, or null if validation/decoding fails.
 */
export function deserializeState(serialized: string): FurinState | null {
  if (!serialized) return null;

  try {
    // Restore standard Base64 characters
    let base64 = serialized.replace(/-/g, '+').replace(/_/g, '/');
    
    // Restore trailing padding '=' if necessary
    while (base64.length % 4 !== 0) {
      base64 += '=';
    }

    // Decode Base64 and decode URI/UTF-8 component safely
    const utf8Decoded = atob(base64);
    const jsonString = decodeURIComponent(escape(utf8Decoded));
    const parsed = JSON.parse(jsonString);

    // Structural validation check
    if (!parsed || typeof parsed !== 'object') return null;

    // Validate: theme
    if (parsed.theme !== 'day' && parsed.theme !== 'fireworks' && parsed.theme !== 'fireflies') {
      return null;
    }

    // Validate: bellColor
    if (typeof parsed.bellColor !== 'string') {
      return null;
    }

    // Validate: stickers
    if (!Array.isArray(parsed.stickers)) {
      return null;
    }
    for (const sticker of parsed.stickers) {
      if (
        !sticker ||
        typeof sticker !== 'object' ||
        typeof sticker.id !== 'string' ||
        typeof sticker.emoji !== 'string' ||
        typeof sticker.x !== 'number' ||
        typeof sticker.y !== 'number' ||
        typeof sticker.scale !== 'number' ||
        typeof sticker.rotation !== 'number'
      ) {
        return null;
      }
    }

    // Validate: tanzakuText
    if (typeof parsed.tanzakuText !== 'string') {
      return null;
    }

    // Validate: windSpeed
    if (
      parsed.windSpeed !== 'none' &&
      parsed.windSpeed !== 'gentle' &&
      parsed.windSpeed !== 'medium' &&
      parsed.windSpeed !== 'strong'
    ) {
      return null;
    }

    return parsed as FurinState;
  } catch (error) {
    console.error('Failed to deserialize FurinState:', error);
    return null;
  }
}

/**
 * Generates the full shareable URL containing the serialized FurinState as a query parameter.
 * 
 * @param state The FurinState to share.
 * @returns The full share URL.
 */
export function generateShareUrl(state: FurinState): string {
  if (typeof window === 'undefined') return '';
  const serialized = serializeState(state);
  const url = new URL(window.location.href);
  url.searchParams.set('state', serialized);
  return url.toString();
}
