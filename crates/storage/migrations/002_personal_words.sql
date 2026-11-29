ALTER TABLE cards ADD COLUMN custom_word TEXT CHECK (custom_word IS NULL OR json_valid(custom_word));
