package com.jothienterprises.exception;

/** Raised when authentication fails. */
public class UnauthorizedException extends RuntimeException {

    public UnauthorizedException(String message) {
        super(message);
    }
}
