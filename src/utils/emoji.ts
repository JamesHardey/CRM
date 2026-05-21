export const getEmojiImageUri = (emoji: string): string | null => {
  if (!emoji) {
    return null;
  }

  const codePoints = Array.from(emoji)
    .map((character) => character.codePointAt(0))
    .filter((codePoint): codePoint is number => codePoint !== undefined);

  if (codePoints.length === 0) {
    return null;
  }

  const codePointPath = codePoints
    .map((codePoint) => codePoint.toString(16))
    .join("-");

  return `https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/72x72/${codePointPath}.png`;
};
