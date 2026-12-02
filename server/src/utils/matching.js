const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'near',
  'from',
  'that',
  'this',
  'have',
  'was',
  'were',
  'lost',
  'found',
  'item',
  'campus',
]);

export function tokenize(text) {
  if (!text) return [];
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
}

function uniqueTokens(text) {
  return [...new Set(tokenize(text))];
}

/**
 * Compute potential matches for a target item against opposite-type candidates.
 * Uses only public fields (category, itemName, description, location).
 */
export function findPotentialMatches(targetItem, candidates, limit = 5) {
  const targetKeywords = new Set([
    ...uniqueTokens(targetItem.itemName),
    ...uniqueTokens(targetItem.description),
  ]);
  const targetLocationLower = String(targetItem.location || '').trim().toLowerCase();
  const targetLocationTokens = new Set(uniqueTokens(targetItem.location));

  const scored = [];

  for (const candidate of candidates) {
    if (String(candidate._id) === String(targetItem._id)) continue;
    if (candidate.type === targetItem.type) continue;

    let score = 0;
    const reasons = [];

    if (candidate.category === targetItem.category) {
      score += 40;
      reasons.push(`Same category (${candidate.category})`);
    }

    const candidateKeywords = new Set([
      ...uniqueTokens(candidate.itemName),
      ...uniqueTokens(candidate.description),
    ]);
    const sharedKeywords = [...targetKeywords].filter((kw) => candidateKeywords.has(kw));
    if (sharedKeywords.length > 0) {
      score += Math.min(45, sharedKeywords.length * 15);
      reasons.push(`Matching keywords: ${sharedKeywords.slice(0, 4).join(', ')}`);
    }

    const candidateLocationLower = String(candidate.location || '').trim().toLowerCase();
    const candidateLocationTokens = uniqueTokens(candidate.location);
    const sharedLocTokens = candidateLocationTokens.filter((t) => targetLocationTokens.has(t));

    if (targetLocationLower && candidateLocationLower === targetLocationLower) {
      score += 25;
      reasons.push(`Same location (${candidate.location})`);
    } else if (sharedLocTokens.length > 0) {
      score += 15;
      reasons.push(`Similar location (${candidate.location})`);
    }

    if (score >= 40) {
      scored.push({
        item: candidate,
        score: Math.min(100, score),
        reasons,
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || new Date(b.item.createdAt) - new Date(a.item.createdAt))
    .slice(0, limit);
}
