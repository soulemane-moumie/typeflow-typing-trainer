package com.typing.trainer.text;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

@Service
public class TextService {

    public record Passage(int id, String content) {}

    private final List<Passage> passages;

    public TextService() throws IOException {
        try (InputStream in = new ClassPathResource("passages.txt").getInputStream();
             BufferedReader reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            List<String> lines = reader.lines()
                    .map(String::strip)
                    .filter(line -> !line.isEmpty())
                    .toList();
            this.passages = java.util.stream.IntStream.range(0, lines.size())
                    .mapToObj(i -> new Passage(i + 1, lines.get(i)))
                    .toList();
        }
        if (passages.isEmpty()) {
            throw new IllegalStateException("passages.txt contains no passages");
        }
    }

    public Passage random() {
        return passages.get(ThreadLocalRandom.current().nextInt(passages.size()));
    }

    public int count() {
        return passages.size();
    }

    public List<Passage> all() {
        return passages;
    }
}
