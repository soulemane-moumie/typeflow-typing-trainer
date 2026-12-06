package com.typing.trainer.result;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/results")
public class ResultController {

    private final ResultService resultService;

    public ResultController(ResultService resultService) {
        this.resultService = resultService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SavedResult save(@Valid @RequestBody TypingResult result) {
        return resultService.save(result);
    }

    @GetMapping
    public List<SavedResult> findAll() {
        return resultService.findAll();
    }
}
