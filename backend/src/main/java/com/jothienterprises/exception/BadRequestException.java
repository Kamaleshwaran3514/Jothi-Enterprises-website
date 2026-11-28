package com.jothienterprises.exception;

/** Raised when client input is semantically invalid. */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
