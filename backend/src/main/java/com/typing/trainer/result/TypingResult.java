package com.typing.trainer.result;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;

/** A finished typing session, as sent by the frontend. */
public record TypingResult(
        @DecimalMin("0") @DecimalMax("1000") double wpm,
        @DecimalMin("0") @DecimalMax("100") double accuracy,
        @DecimalMin("0") double durationSeconds,
        @Min(0) int charsTyped,
        @Min(0) int errors,
        @Min(0) int passageId) {
}
