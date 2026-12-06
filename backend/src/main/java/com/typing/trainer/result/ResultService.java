package com.typing.trainer.result;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** Appends each finished session as one human-readable line to a text file. */
@Service
public class ResultService {

    private static final DateTimeFormatter TIMESTAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    private static final Pattern LINE = Pattern.compile(
            "^(\\S+) \\| WPM: ([\\d.]+) \\| Accuracy: ([\\d.]+)% \\| Time: ([\\d.]+)s"
                    + " \\| Chars: (\\d+) \\| Errors: (\\d+) \\| Passage: (\\d+)$");

    private final Path file;

    public ResultService(@Value("${typing.results.file:./results/typing-results.txt}") String file) {
        this.file = Path.of(file).toAbsolutePath();
    }

    public Path file() {
        return file;
    }

    public synchronized SavedResult save(TypingResult result) {
        return save(result, LocalDateTime.now());
    }

    synchronized SavedResult save(TypingResult result, LocalDateTime now) {
        String timestamp = now.format(TIMESTAMP);
        String line = format(timestamp, result);
        try {
            Path parent = file.getParent();
            if (parent != null) {
                Files.createDirectories(parent);
            }
            Files.writeString(file, line + System.lineSeparator(), StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException e) {
            throw new UncheckedIOException("Could not write results file " + file, e);
        }
        return new SavedResult(timestamp, round1(result.wpm()), round1(result.accuracy()),
                round1(result.durationSeconds()), result.charsTyped(), result.errors(), result.passageId());
    }

    /** Saved results, newest first. Lines that don't match the format are skipped. */
    public synchronized List<SavedResult> findAll() {
        if (!Files.exists(file)) {
            return List.of();
        }
        List<String> lines;
        try {
            lines = Files.readAllLines(file, StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read results file " + file, e);
        }
        List<SavedResult> results = new ArrayList<>();
        for (String line : lines) {
            Matcher m = LINE.matcher(line.strip());
            if (m.matches()) {
                results.add(new SavedResult(
                        m.group(1),
                        Double.parseDouble(m.group(2)),
                        Double.parseDouble(m.group(3)),
                        Double.parseDouble(m.group(4)),
                        Integer.parseInt(m.group(5)),
                        Integer.parseInt(m.group(6)),
                        Integer.parseInt(m.group(7))));
            }
        }
        Collections.reverse(results);
        return results;
    }

    static String format(String timestamp, TypingResult r) {
        return String.format(Locale.ROOT,
                "%s | WPM: %.1f | Accuracy: %.1f%% | Time: %.1fs | Chars: %d | Errors: %d | Passage: %d",
                timestamp, r.wpm(), r.accuracy(), r.durationSeconds(), r.charsTyped(), r.errors(), r.passageId());
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
