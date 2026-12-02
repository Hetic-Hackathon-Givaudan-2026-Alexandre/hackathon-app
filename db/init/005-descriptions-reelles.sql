-- Descriptions des 7 tendances réelles : elles décrivent le produit, sans
-- affirmer qu'il monte ou retombe. C'est le score de l'équipe Data, lu en
-- direct, qui le dit (sinon la fiche se contredit quand les données changent).
-- Sur Neon : à jouer une fois dans le SQL Editor.
UPDATE trends SET description = 'Agrume japonais acidulé et floral, utilisé dans les sodas, les bières et la pâtisserie.' WHERE id = 'yuzu';
UPDATE trends SET description = 'Soin anti-âge à base de peptides, en sérum.' WHERE id = 'serum-peptides';
UPDATE trends SET description = 'Thé vert japonais en poudre, du latte au dessert.' WHERE id = 'matcha';
UPDATE trends SET description = 'Notes pistache et amande grillée, en pâtisserie comme en parfum gourmand.' WHERE id = 'pistache-gourmande';
UPDATE trends SET description = 'Thé fermenté et pétillant, vendu en grande surface.' WHERE id = 'kombucha';
UPDATE trends SET description = 'Chocolat fourré à la pistache et au kadayif, parti d''une vidéo TikTok.' WHERE id = 'dubai-chocolate';
UPDATE trends SET description = 'Igname violette des Philippines, en latte et en dessert.' WHERE id = 'ube';
