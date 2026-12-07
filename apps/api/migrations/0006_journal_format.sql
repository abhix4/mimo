ALTER TABLE thoughts ADD COLUMN content_format TEXT NOT NULL DEFAULT 'plain' CHECK(content_format IN ('plain', 'markdown'));
