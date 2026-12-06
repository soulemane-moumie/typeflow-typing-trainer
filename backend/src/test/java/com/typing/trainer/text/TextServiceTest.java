package com.typing.trainer.text;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TextServiceTest {

    @Test
    void loadsPassagesAndReturnsRandomOne() throws Exception {
        TextService service = new TextService();

        assertThat(service.count()).isGreaterThanOrEqualTo(20);
        TextService.Passage passage = service.random();
        assertThat(passage.content()).isNotBlank();
        assertThat(passage.id()).isBetween(1, service.count());
    }
}
