-- Provenance des données de l'équipe Data (ADR 0009).
-- Sur Neon : à jouer une fois dans le SQL Editor (db/init/ n'est joué qu'en local).
ALTER TABLE trends
  ADD COLUMN IF NOT EXISTS confiance TEXT CHECK (confiance IN ('basse', 'moyenne', 'élevée')),
  ADD COLUMN IF NOT EXISTS sources TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS maj_data DATE;

-- Dernières valeurs connues de l'API Data (collecte du 12/11) : elles servent de cache.
UPDATE trends
SET confiance = 'élevée',
    sources = ARRAY['Google Trends', 'Wikipedia', 'Google News'],
    maj_data = '2026-11-12'
WHERE id IN ('yuzu', 'matcha', 'pistache-gourmande', 'kombucha', 'dubai-chocolate', 'ube');

UPDATE trends
SET confiance = 'moyenne',
    sources = ARRAY['Google Trends', 'Google News'],
    maj_data = '2026-11-12'
WHERE id = 'serum-peptides';
