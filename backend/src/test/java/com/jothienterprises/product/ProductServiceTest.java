package com.jothienterprises.product;

import com.jothienterprises.common.PageResponse;
import com.jothienterprises.inventory.entity.Inventory;
import com.jothienterprises.inventory.repository.InventoryRepository;
import com.jothienterprises.product.dto.ProductSummaryResponse;
import com.jothienterprises.product.entity.Product;
import com.jothienterprises.product.entity.ProductImage;
import com.jothienterprises.product.entity.ProductVariant;
import com.jothienterprises.product.repository.ProductRepository;
import com.jothienterprises.product.service.ProductService;
import com.jothienterprises.review.repository.ReviewRepository;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock private ProductRepository productRepository;
    @Mock private InventoryRepository inventoryRepository;
    @Mock private ReviewRepository reviewRepository;

    @InjectMocks private ProductService productService;

    @Test
    void searchMapsPriceStockAndFlags() {
        Product product = new Product(
                "Ashwagandha Root Powder", "ashwagandha-root-powder", "Root powder",
                "Full description", new BigDecimal("349.00"), true, false);
        product.setDisplayPrice(new BigDecimal("349.00"));
        product.addImage(new ProductImage("/brand/products/ashwagandha-powder.svg", "Ashwagandha", 0, true));
        ProductVariant variant = new ProductVariant(
                "JE-ASH-100", "Standard", new BigDecimal("349.00"), new BigDecimal("449.00"));
        product.addVariant(variant);

        Inventory inventory = new Inventory(25);
        inventory.setVariant(variant);

        when(productRepository.findAll(any(Specification.class), any(PageRequest.class)))
                .thenReturn(new PageImpl<>(List.of(product), PageRequest.of(0, 12), 1));
        when(reviewRepository.findByProductIdInAndApprovedTrue(anyList())).thenReturn(List.of());
        when(inventoryRepository.findAllByVariantProductIdIn(anyList())).thenReturn(List.of(inventory));

        PageResponse<ProductSummaryResponse> result =
                productService.search(null, null, null, null, 0, 12, "price-asc");

        assertThat(result.content()).hasSize(1);
        ProductSummaryResponse summary = result.content().getFirst();
        assertThat(summary.slug()).isEqualTo("ashwagandha-root-powder");
        assertThat(summary.price()).isEqualByComparingTo("349.00");
        assertThat(summary.compareAtPrice()).isEqualByComparingTo("449.00");
        assertThat(summary.featured()).isTrue();
        assertThat(summary.newArrival()).isFalse();
        assertThat(summary.inStock()).isTrue();
        assertThat(summary.rating()).isEqualTo(0.0);
    }
}
