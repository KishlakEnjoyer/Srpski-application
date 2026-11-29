use unicode_normalization::UnicodeNormalization;

const LATIN: [&str; 30] = [
    "a", "b", "v", "g", "d", "đ", "e", "ž", "z", "i", "j", "k", "l", "lj", "m", "n", "nj", "o",
    "p", "r", "s", "t", "ć", "u", "f", "h", "c", "č", "dž", "š",
];
const CYRILLIC: [char; 30] = [
    'а', 'б', 'в', 'г', 'д', 'ђ', 'е', 'ж', 'з', 'и', 'ј', 'к', 'л', 'љ', 'м', 'н', 'њ', 'о', 'п',
    'р', 'с', 'т', 'ћ', 'у', 'ф', 'х', 'ц', 'ч', 'џ', 'ш',
];

fn title_case(letters: &str) -> String {
    let mut chars = letters.chars();
    chars
        .next()
        .into_iter()
        .flat_map(char::to_uppercase)
        .chain(chars)
        .collect()
}

pub fn latin(text: &str) -> String {
    let mut output = String::new();
    let mut word = String::new();
    let flush = |word: &mut String, output: &mut String| {
        let all_caps = word.chars().count() > 1 && word.chars().all(char::is_uppercase);
        for ch in word.drain(..) {
            let lower = ch.to_lowercase().next().unwrap_or(ch);
            if let Some(index) = CYRILLIC.iter().position(|&entry| entry == lower) {
                let letters = LATIN[index];
                if all_caps {
                    output.push_str(&letters.to_uppercase());
                } else if ch.is_uppercase() {
                    output.push_str(&title_case(letters));
                } else {
                    output.push_str(letters);
                }
            } else {
                output.push(ch);
            }
        }
    };
    for ch in text.nfc() {
        if ch.is_alphabetic() {
            word.push(ch);
        } else {
            flush(&mut word, &mut output);
            output.push(ch);
        }
    }
    flush(&mut word, &mut output);
    output
}

// Each prefix ends at an l+n or n+j/d+ž boundary. Ambiguous proper names and
// unlisted loanwords use the parallel forms supplied by the content author.
const N_J_BOUNDARIES: [(&str, usize); 5] = [
    ("injek", 1),
    ("konjug", 2),
    ("konjunk", 2),
    ("vanjezi", 2),
    ("tanjug", 2),
];
const D_Z_BOUNDARIES: [&str; 4] = ["nadživ", "nadžel", "podžanr", "odžali"];

fn cyrillic_word(word: &str, output: &mut String) {
    let chars: Vec<char> = word.chars().collect();
    let lowercase: String = word.to_lowercase();
    let mut cursor = 0;
    while cursor < chars.len() {
        let ch = chars[cursor];
        let lower = ch.to_lowercase().to_string();
        if let Some(next) = chars.get(cursor + 1) {
            let pair = format!("{lower}{}", next.to_lowercase());
            let boundary = match pair.as_str() {
                "nj" => N_J_BOUNDARIES
                    .iter()
                    .any(|(stem, index)| cursor == *index && lowercase.starts_with(stem)),
                "dž" => D_Z_BOUNDARIES.iter().any(|stem| {
                    cursor == stem.find('d').unwrap_or(0) && lowercase.starts_with(stem)
                }),
                _ => false,
            };
            if !boundary && let Some(index) = LATIN.iter().position(|&letters| letters == pair) {
                let letter = CYRILLIC[index];
                if ch.is_uppercase() || next.is_uppercase() {
                    output.extend(letter.to_uppercase());
                } else {
                    output.push(letter);
                }
                cursor += 2;
                continue;
            }
        }
        if let Some(index) = LATIN.iter().position(|&entry| entry == lower) {
            let letter = CYRILLIC[index];
            if ch.is_uppercase() {
                output.extend(letter.to_uppercase());
            } else {
                output.push(letter);
            }
        } else {
            output.push(ch);
        }
        cursor += 1;
    }
}

pub fn cyrillic(text: &str) -> String {
    let mut output = String::new();
    let mut word = String::new();
    for ch in text.nfc() {
        if ch.is_alphabetic() {
            word.push(ch);
        } else {
            cyrillic_word(&word, &mut output);
            word.clear();
            output.push(ch);
        }
    }
    cyrillic_word(&word, &mut output);
    output
}

/// Returns (Latin, Cyrillic, foreign letter present).
pub(crate) fn scripts(text: &str) -> (bool, bool, bool) {
    let mut seen = (false, false, false);
    for ch in text.chars().filter(|ch| ch.is_alphabetic()) {
        let lower = ch.to_lowercase().to_string();
        if LATIN.contains(&lower.as_str()) {
            seen.0 = true;
        } else if CYRILLIC.iter().any(|&letter| lower == letter.to_string()) {
            seen.1 = true;
        } else {
            seen.2 = true;
        }
    }
    seen
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn transcribes_all_letters_and_capital_digraphs() {
        for (lat, cyr) in LATIN.into_iter().zip(CYRILLIC) {
            assert_eq!(cyrillic(lat), cyr.to_string());
            assert_eq!(latin(&cyr.to_string()), lat);
            assert_eq!(cyrillic(&title_case(lat)), cyr.to_uppercase().to_string());
        }
        assert_eq!(latin("Љиља, Његош, ЏЕЗ."), "Ljilja, Njegoš, DŽEZ.");
        assert_eq!(cyrillic("LJILJA, NJEGOŠ, DŽEZ."), "ЉИЉА, ЊЕГОШ, ЏЕЗ.");
    }

    #[test]
    fn separates_prefixes_and_preserves_unmapped_characters() {
        assert_eq!(
            cyrillic("Injekcija, konjugacija, nadživeti"),
            "Инјекција, конјугација, надживети"
        );
        assert_eq!(cyrillic("Njiva, banja, odžak"), "Њива, бања, оџак");
        assert_eq!(cyrillic("c\u{30c}aša / 12 / Q & џ"), "чаша / 12 / Q & џ");
        assert_eq!(scripts("pаs"), (true, true, false));
        assert_eq!(scripts("John"), (true, false, false));
        assert_eq!(scripts("Quinn"), (true, false, true));
    }
}
