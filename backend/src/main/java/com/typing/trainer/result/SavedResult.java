package com.typing.trainer.result;

/** A result line read back from the results file. */
public record SavedResult(
        String timestamp,
        double wpm,
        double accuracy,
        double durationSeconds,
        int charsTyped,
        int errors,
        int passageId) {
}
