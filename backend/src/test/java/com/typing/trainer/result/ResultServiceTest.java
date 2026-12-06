package com.typing.trainer.result;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class ResultServiceTest {

    @TempDir
    Path tempDir;

    @Test
    void appendsFormattedLineAndCreatesDirectory() throws Exception {
        Path file = tempDir.resolve("nested/typing-results.txt");
        ResultService service = new ResultService(file.toString());

        service.save(new TypingResult(72.44, 96.81, 48.23, 290, 9, 7), LocalDateTime.of(2026, 12, 6, 14, 3, 11));

        List<String> lines = Files.readAllLines(file, StandardCharsets.UTF_8);
        assertThat(lines).containsExactly(
                "2026-12-06T14:03:11 | WPM: 72.4 | Accuracy: 96.8% | Time: 48.2s | Chars: 290 | Errors: 9 | Passage: 7");
    }

    @Test
    void readsResultsBackNewestFirst() {
        ResultService service = new ResultService(tempDir.resolve("r.txt").toString());
        service.save(new TypingResult(50, 90, 30, 100, 10, 1), LocalDateTime.of(2026, 1, 1, 10, 0, 0));
        service.save(new TypingResult(80, 99, 20, 120, 1, 2), LocalDateTime.of(2026, 1, 1, 11, 0, 0));

        List<SavedResult> all = service.findAll();

        assertThat(all).hasSize(2);
        assertThat(all.get(0).wpm()).isEqualTo(80.0);
        assertThat(all.get(0).timestamp()).isEqualTo("2026-01-01T11:00:00");
        assertThat(all.get(1).passageId()).isEqualTo(1);
    }

    @Test
    void returnsEmptyListWhenFileMissing() {
        ResultService service = new ResultService(tempDir.resolve("missing.txt").toString());
        assertThat(service.findAll()).isEmpty();
    }
}
