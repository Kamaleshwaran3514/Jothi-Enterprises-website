package com.jothienterprises.product.dto;

public record ProductImageResponse(String url, String altText, int sortOrder, boolean primary) {
}
