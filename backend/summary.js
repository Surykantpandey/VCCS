// TextRank over transcript sentences. Keep the source event with every quote.
module.exports = function summarize(events) {
  const sentences = events
    .filter((e) => e.file_verified && e.transcript_text)
    .flatMap((e) =>
      e.transcript_text.split(/(?<=[.!?])\s+/u).map((text) => ({
        text: "#" + e.event_id + " " + text,
        words: new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu)),
      })),
    )
    .slice(0, 300);
  const graph = sentences.map((s, i) => {
    const weights = sentences.map((t, j) =>
      i === j
        ? 0
        : [...s.words].filter((w) => t.words.has(w)).length /
          Math.sqrt(1 + s.words.size * t.words.size),
    );
    const total = weights.reduce((a, b) => a + b, 0);
    return weights.map((w) => (total ? w / total : 1 / sentences.length));
  });
  let scores = sentences.map(() => 1);
  for (let n = 0; n < 15; n++) {
    scores = scores.map(
      (_, i) =>
        0.15 +
        0.85 * graph.reduce((sum, row, j) => sum + row[i] * scores[j], 0),
    );
  }
  return sentences
    .map((s, i) => i)
    .sort((a, b) => scores[b] - scores[a])
    .slice(0, 5)
    .sort((a, b) => a - b)
    .map((i) => sentences[i].text)
    .join("\n");
};
