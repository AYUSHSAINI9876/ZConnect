const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // no 0/o/1/l — avoids visual ambiguity
const SEGMENT_LENGTHS = [3, 4, 3]; // e.g. "abc-defg-hij", matching Google Meet's readable format

/**
 * Generates a cryptographically random, dash-separated meeting code that's easy to read
 * and say aloud, with a large enough keyspace (33^10) to make collisions practically
 * impossible — replacing the previous Math.random().toString(36).substring(7) approach,
 * which was both weaker and collision-prone.
 *
 * @returns {string} e.g. "abc-defg-hij"
 */
export const generateMeetingCode = () => {
  const totalChars = SEGMENT_LENGTHS.reduce((a, b) => a + b, 0);
  const randomValues = new Uint32Array(totalChars);
  crypto.getRandomValues(randomValues);

  let cursor = 0;
  const segments = SEGMENT_LENGTHS.map((length) => {
    let segment = "";
    for (let i = 0; i < length; i++) {
      segment += ALPHABET[randomValues[cursor] % ALPHABET.length];
      cursor++;
    }
    return segment;
  });

  return segments.join("-");
};
