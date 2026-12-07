package com.typing.trainer.text;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

/**
 * Content checks for passages.txt, so practice stays varied: words aren't repeated too often,
 * and every key on the keyboard gets enough practice.
 */
class PassageQualityTest {

    /** A content word may appear at most this many times in one passage. */
    private static final int MAX_WORD_REPEATS_PER_PASSAGE = 3;
    /** No content word may make up more than this share of all content words. */
    private static final double MAX_WORD_SHARE = 0.025;
    /** No content word may appear in more than this share of passages. */
    private static final double MAX_PASSAGES_WITH_WORD = 0.5;

    /** Every letter a–z must appear at least this many times across all passages. */
    private static final int MIN_OCCURRENCES_PER_LETTER = 3;
    /** No single letter may make up more than this share of all letters ('e' is ~12–13% in English). */
    private static final double MAX_LETTER_SHARE = 0.15;
    /** Vowels make up roughly 38% of English letters; stay near that. */
    private static final double MIN_VOWEL_SHARE = 0.30;
    private static final double MAX_VOWEL_SHARE = 0.45;
    /** Each passage on its own should exercise most of the keyboard. */
    private static final int MIN_DISTINCT_LETTERS_PER_PASSAGE = 20;

    /** Short function words are naturally frequent, so the word checks ignore them. */
    private static final Set<String> STOP_WORDS = Set.of(
            "a", "an", "the", "and", "or", "but", "of", "to", "in", "on", "at", "for", "with", "by",
            "from", "is", "are", "was", "were", "be", "been", "it", "its", "this", "that", "as", "so",
            "if", "not", "no", "you", "your", "they", "their", "them", "he", "his", "she", "her",
            "we", "our", "i", "me", "my");

    private static final Pattern WORD = Pattern.compile("[a-z]+(?:'[a-z]+)?");

    private static List<TextService.Passage> passages;

    @BeforeAll
    static void loadPassages() throws Exception {
        passages = new TextService().all();
    }

    // ---- Words -------------------------------------------------------------------------------

    @Test
    void passagesAreUnique() {
        Set<String> seen = new HashSet<>();
        for (TextService.Passage p : passages) {
            assertThat(seen.add(p.content().toLowerCase(Locale.ROOT).strip()))
                    .as("passage %d is a duplicate", p.id())
                    .isTrue();
        }
    }

    @Test
    void noWordIsRepeatedTooOftenWithinAPassage() {
        for (TextService.Passage p : passages) {
            countWords(contentWords(p.content())).forEach((word, count) -> assertThat(count)
                    .as("passage %d repeats '%s'", p.id(), word)
                    .isLessThanOrEqualTo(MAX_WORD_REPEATS_PER_PASSAGE));
        }
    }

    @Test
    void noWordDominatesAcrossAllPassages() {
        List<String> words = passages.stream()
                .flatMap(p -> contentWords(p.content()).stream())
                .toList();
        countWords(words).forEach((word, count) -> assertThat((double) count / words.size())
                .as("'%s' makes up %d of %d content words", word, count, words.size())
                .isLessThanOrEqualTo(MAX_WORD_SHARE));
    }

    @Test
    void noWordAppearsInTooManyPassages() {
        Map<String, Long> passagesPerWord = passages.stream()
                .flatMap(p -> new HashSet<>(contentWords(p.content())).stream())
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
        passagesPerWord.forEach((word, count) -> assertThat((double) count / passages.size())
                .as("'%s' appears in %d of %d passages", word, count, passages.size())
                .isLessThanOrEqualTo(MAX_PASSAGES_WITH_WORD));
    }

    // ---- Letters -----------------------------------------------------------------------------

    @Test
    void everyLetterOfTheAlphabetIsPractised() {
        Map<Character, Integer> counts = letterCounts(allText());
        for (char c = 'a'; c <= 'z'; c++) {
            assertThat(counts.getOrDefault(c, 0))
                    .as("letter '%s' is under-represented", c)
                    .isGreaterThanOrEqualTo(MIN_OCCURRENCES_PER_LETTER);
        }
    }

    @Test
    void noLetterDominates() {
        Map<Character, Integer> counts = letterCounts(allText());
        int total = counts.values().stream().mapToInt(Integer::intValue).sum();
        counts.forEach((letter, count) -> assertThat((double) count / total)
                .as("letter '%s' share", letter)
                .isLessThanOrEqualTo(MAX_LETTER_SHARE));
    }

    @Test
    void vowelShareIsCloseToNaturalEnglish() {
        Map<Character, Integer> counts = letterCounts(allText());
        int total = counts.values().stream().mapToInt(Integer::intValue).sum();
        int vowels = "aeiou".chars().map(c -> counts.getOrDefault((char) c, 0)).sum();
        assertThat((double) vowels / total).isBetween(MIN_VOWEL_SHARE, MAX_VOWEL_SHARE);
    }

    @Test
    void eachPassageCoversMostOfTheAlphabet() {
        for (TextService.Passage p : passages) {
            assertThat(letterCounts(p.content()).size())
                    .as("distinct letters in passage %d", p.id())
                    .isGreaterThanOrEqualTo(MIN_DISTINCT_LETTERS_PER_PASSAGE);
        }
    }

    // ---- Helpers -----------------------------------------------------------------------------

    private static List<String> contentWords(String text) {
        Matcher m = WORD.matcher(text.toLowerCase(Locale.ROOT));
        List<String> words = new java.util.ArrayList<>();
        while (m.find()) {
            if (!STOP_WORDS.contains(m.group())) {
                words.add(m.group());
            }
        }
        return words;
    }

    private static Map<String, Integer> countWords(List<String> words) {
        Map<String, Integer> counts = new HashMap<>();
        words.forEach(w -> counts.merge(w, 1, Integer::sum));
        return counts;
    }

    private static Map<Character, Integer> letterCounts(String text) {
        Map<Character, Integer> counts = new HashMap<>();
        for (char c : text.toLowerCase(Locale.ROOT).toCharArray()) {
            if (c >= 'a' && c <= 'z') {
                counts.merge(c, 1, Integer::sum);
            }
        }
        return counts;
    }

    private static String allText() {
        return passages.stream().map(TextService.Passage::content).collect(Collectors.joining(" "));
    }
}
