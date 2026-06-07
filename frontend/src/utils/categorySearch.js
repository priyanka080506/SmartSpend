/** Case- and space-insensitive key for category matching */
export function normalizeCategoryKey(str) {
  return (str || '').toLowerCase().replace(/\s+/g, '');
}

export function filterCategories(categories, query) {
  if (!query?.trim()) return categories;
  const key = normalizeCategoryKey(query);
  return categories.filter((c) => normalizeCategoryKey(c.name).includes(key));
}

/** Best match: exact normalized name first, then first partial match */
export function findCategoryByInput(categories, input) {
  const key = normalizeCategoryKey(input);
  if (!key) return null;

  const exact = categories.find((c) => normalizeCategoryKey(c.name) === key);
  if (exact) return exact;

  const matches = categories.filter((c) => normalizeCategoryKey(c.name).includes(key));
  if (matches.length === 1) return matches[0];

  const startsWith = matches.find((c) => normalizeCategoryKey(c.name).startsWith(key));
  return startsWith || matches[0] || null;
}

export function getCategoryDisplayName(category) {
  return category?.name || '';
}
