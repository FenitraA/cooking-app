CREATE TABLE ingredient_import (
    LIKE ingredient
);
CREATE TABLE shopping_import (
    LIKE shopping
);
CREATE TABLE item_category_import (
    LIKE item_category
);
CREATE TABLE shopping_item_import (
    LIKE shopping_item
);

-- Import the data into import tables first
-- Then continue this file's execution

INSERT INTO ingredient
SELECT *
FROM ingredient_import
ON CONFLICT (id) DO NOTHING;

INSERT INTO item_category
SELECT *
FROM item_category_import
ON CONFLICT (id) DO NOTHING;

INSERT INTO shopping
SELECT *
FROM shopping_import
ON CONFLICT (id) DO NOTHING;

INSERT INTO shopping_item
SELECT *
FROM shopping_item_import
ON CONFLICT (id) DO NOTHING;