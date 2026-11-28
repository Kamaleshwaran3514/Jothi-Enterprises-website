package com.jothienterprises.product.service;

import com.jothienterprises.common.PageResponse;
import com.jothienterprises.exception.ResourceNotFoundException;
import com.jothienterprises.inventory.entity.Inventory;
import com.jothienterprises.inventory.repository.InventoryRepository;
import com.jothienterprises.product.dto.ProductDetailResponse;
import com.jothienterprises.product.dto.ProductImageResponse;
import com.jothienterprises.product.dto.ProductSummaryResponse;
import com.jothienterprises.product.dto.ProductVariantResponse;
import com.jothienterprises.product.entity.Product;
import com.jothienterprises.product.entity.ProductImage;
import com.jothienterprises.product.entity.ProductVariant;
import com.jothienterprises.product.repository.ProductRepository;
import com.jothienterprises.review.entity.Review;
import com.jothienterprises.review.repository.ReviewRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ProductService {

    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final ReviewRepository reviewRepository;

    public ProductService(ProductRepository productRepository,
                          InventoryRepository inventoryRepository,
                          ReviewRepository reviewRepository) {
        this.productRepository = productRepository;
        this.inventoryRepository = inventoryRepository;
        this.reviewRepository = reviewRepository;
    }

    public PageResponse<ProductSummaryResponse> search(
            String categorySlug, String search, BigDecimal minPrice, BigDecimal maxPrice,
            int page, int size, String sortBy) {

        Specification<Product> specification = buildSpecification(categorySlug, search, minPrice, maxPrice);
        Page<Product> products = productRepository.findAll(
                specification, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 48), resolveSort(sortBy)));

        Set<Long> ids = products.getContent().stream().map(Product::getId).collect(Collectors.toSet());
        Map<Long, RatingStat> ratings = ratingStats(ids);
        Set<Long> inStockIds = inStockProductIds(ids);

        return PageResponse.from(products.map(product -> toSummary(
                product,
                ratings.getOrDefault(product.getId(), new RatingStat(0.0, 0)),
                inStockIds.contains(product.getId()))));
    }

    public List<ProductSummaryResponse> getFeatured() {
        List<Product> products = productRepository.findTop6ByActiveTrueAndFeaturedTrueOrderByCreatedAtDesc();
        return toSummaries(products);
    }

    public List<ProductSummaryResponse> getNewArrivals() {
        return toSummaries(productRepository.findTop6ByActiveTrueAndNewArrivalTrueOrderByCreatedAtDesc());
    }

    public List<ProductSummaryResponse> getBestSellers() {
        List<Product> products = new ArrayList<>(productRepository.findAll());
        products.removeIf(product -> !product.isActive());
        Map<Long, RatingStat> ratings = ratingStats(
                products.stream().map(Product::getId).collect(Collectors.toSet()));
        products.sort(Comparator.comparingLong((Product product) ->
                        ratings.getOrDefault(product.getId(), new RatingStat(0.0, 0)).count())
                .reversed()
                .thenComparing(Product::getName));
        Set<Long> inStock = inStockProductIds(
                products.stream().map(Product::getId).collect(Collectors.toSet()));
        return products.stream().limit(6)
                .map(product -> toSummary(product,
                        ratings.getOrDefault(product.getId(), new RatingStat(0.0, 0)),
                        inStock.contains(product.getId())))
                .toList();
    }

    public ProductDetailResponse getBySlug(String slug) {
        Product product = productRepository.findBySlug(slug)
                .filter(Product::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + slug));

        RatingStat rating = ratingStats(Set.of(product.getId()))
                .getOrDefault(product.getId(), new RatingStat(0.0, 0));
        boolean inStock = !inStockProductIds(Set.of(product.getId())).isEmpty();

        List<ProductImageResponse> images = product.getImages().stream()
                .sorted(Comparator.comparingInt(ProductImage::getSortOrder))
                .map(image -> new ProductImageResponse(
                        image.getImageUrl(), image.getAltText(), image.getSortOrder(), image.isPrimaryImage()))
                .toList();

        List<ProductVariantResponse> variants = product.getVariants().stream()
                .filter(ProductVariant::isActive)
                .map(variant -> new ProductVariantResponse(
                        variant.getId(),
                        variant.getSku(),
                        variant.getName(),
                        variant.getPrice(),
                        variant.getCompareAtPrice(),
                        inventoryRepository.findByVariantId(variant.getId())
                                .map(Inventory::getAvailableToPromise)
                                .orElse(0)))
                .toList();

        String primaryImage = images.stream()
                .filter(ProductImageResponse::primary)
                .map(ProductImageResponse::url)
                .findFirst()
                .orElse(images.isEmpty() ? "" : images.getFirst().url());

        return new ProductDetailResponse(
                product.getId(),
                product.getSlug(),
                product.getName(),
                product.getShortDescription(),
                product.getDescription(),
                product.getBrand(),
                product.getDisplayPrice(),
                product.getVariants().stream()
                        .map(ProductVariant::getCompareAtPrice)
                        .filter(java.util.Objects::nonNull)
                        .findFirst()
                        .orElse(null),
                primaryImage,
                product.getCategory() == null ? null : product.getCategory().getSlug(),
                product.getCategory() == null ? null : product.getCategory().getName(),
                rating.average(),
                rating.count(),
                inStock,
                product.isFeatured(),
                product.isNewArrival(),
                images.isEmpty() ? List.of(new ProductImageResponse(primaryImage, product.getName(), 0, true)) : images,
                variants);
    }

    private List<ProductSummaryResponse> toSummaries(List<Product> products) {
        Set<Long> ids = products.stream().map(Product::getId).collect(Collectors.toSet());
        Map<Long, RatingStat> ratings = ratingStats(ids);
        Set<Long> inStock = inStockProductIds(ids);
        return products.stream()
                .map(product -> toSummary(product,
                        ratings.getOrDefault(product.getId(), new RatingStat(0.0, 0)),
                        inStock.contains(product.getId())))
                .toList();
    }

    private ProductSummaryResponse toSummary(Product product, RatingStat rating, boolean inStock) {
        String imageUrl = product.getImages().stream()
                .sorted(Comparator.comparingInt(ProductImage::getSortOrder))
                .map(ProductImage::getImageUrl)
                .findFirst()
                .orElse("");
        return new ProductSummaryResponse(
                product.getId(),
                product.getSlug(),
                product.getName(),
                product.getShortDescription(),
                product.getDisplayPrice(),
                product.getVariants().stream()
                        .map(ProductVariant::getCompareAtPrice)
                        .filter(java.util.Objects::nonNull)
                        .findFirst()
                        .orElse(null),
                imageUrl,
                product.getCategory() == null ? null : product.getCategory().getSlug(),
                product.getCategory() == null ? null : product.getCategory().getName(),
                rating.average(),
                rating.count(),
                inStock,
                product.isFeatured(),
                product.isNewArrival());
    }

    private Specification<Product> buildSpecification(
            String categorySlug, String search, BigDecimal minPrice, BigDecimal maxPrice) {
        Specification<Product> spec = (root, query, cb) -> cb.equal(root.get("active"), true);

        if (categorySlug != null && !categorySlug.isBlank()) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("category").get("slug"), categorySlug.trim()));
        }
        if (search != null && !search.isBlank()) {
            String pattern = "%" + search.trim().toLowerCase() + "%";
            spec = spec.and((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.<String>get("name")), pattern),
                    cb.like(cb.lower(cb.coalesce(root.<String>get("shortDescription"), "")), pattern)));
        }
        if (minPrice != null) {
            spec = spec.and((root, query, cb) -> cb.ge(root.<BigDecimal>get("displayPrice"), minPrice));
        }
        if (maxPrice != null) {
            spec = spec.and((root, query, cb) -> cb.le(root.<BigDecimal>get("displayPrice"), maxPrice));
        }
        return spec;
    }

    private Sort resolveSort(String sortBy) {
        if (sortBy == null || sortBy.isBlank()) {
            sortBy = "newest";
        }
        return switch (sortBy) {
            case "price-asc" -> Sort.by(Sort.Direction.ASC, "displayPrice");
            case "price-desc" -> Sort.by(Sort.Direction.DESC, "displayPrice");
            case "name-asc" -> Sort.by(Sort.Direction.ASC, "name");
            case "name-desc" -> Sort.by(Sort.Direction.DESC, "name");
            default -> Sort.by(Sort.Direction.DESC, "createdAt");
        };
    }

    private Map<Long, RatingStat> ratingStats(Set<Long> productIds) {
        if (productIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, List<Integer>> grouped = reviewRepository.findByProductIdInAndApprovedTrue(new ArrayList<>(productIds))
                .stream()
                .collect(Collectors.groupingBy(
                        review -> review.getProduct().getId(),
                        Collectors.mapping(Review::getRating, Collectors.toList())));
        Map<Long, RatingStat> stats = new HashMap<>();
        grouped.forEach((id, values) -> {
            double average = values.stream().mapToInt(Integer::intValue).average().orElse(0.0);
            stats.put(id, new RatingStat(Math.round(average * 10) / 10.0, values.size()));
        });
        return stats;
    }

    private Set<Long> inStockProductIds(Set<Long> productIds) {
        if (productIds.isEmpty()) {
            return Set.of();
        }
        Set<Long> result = new LinkedHashSet<>();
        for (Inventory inventory : inventoryRepository.findAllByVariantProductIdIn(new ArrayList<>(productIds))) {
            if (inventory.getVariant() != null
                    && inventory.getVariant().getProduct() != null
                    && inventory.getAvailableToPromise() > 0) {
                result.add(inventory.getVariant().getProduct().getId());
            }
        }
        return result;
    }

    private record RatingStat(double average, long count) {
    }
}
