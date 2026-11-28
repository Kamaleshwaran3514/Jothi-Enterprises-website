package com.jothienterprises.wishlist.service;

import com.jothienterprises.exception.ResourceNotFoundException;
import com.jothienterprises.inventory.entity.Inventory;
import com.jothienterprises.inventory.repository.InventoryRepository;
import com.jothienterprises.product.entity.Product;
import com.jothienterprises.product.entity.ProductImage;
import com.jothienterprises.product.repository.ProductRepository;
import com.jothienterprises.user.entity.User;
import com.jothienterprises.user.repository.UserRepository;
import com.jothienterprises.wishlist.dto.WishlistItemResponse;
import com.jothienterprises.wishlist.entity.Wishlist;
import com.jothienterprises.wishlist.repository.WishlistRepository;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class WishlistService {

    private final WishlistRepository wishlistRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;

    public WishlistService(WishlistRepository wishlistRepository,
                           UserRepository userRepository,
                           ProductRepository productRepository,
                           InventoryRepository inventoryRepository) {
        this.wishlistRepository = wishlistRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.inventoryRepository = inventoryRepository;
    }

    public List<WishlistItemResponse> list(String email) {
        User user = findUser(email);
        return wishlistRepository.findAllByUserIdOrderByIdDesc(user.getId()).stream()
                .map(entry -> toResponse(entry.getProduct()))
                .toList();
    }

    @Transactional
    public List<WishlistItemResponse> add(String email, Long productId) {
        User user = findUser(email);
        if (!wishlistRepository.existsByUserIdAndProductId(user.getId(), productId)) {
            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
            wishlistRepository.save(new Wishlist(user, product));
        }
        return list(email);
    }

    @Transactional
    public List<WishlistItemResponse> remove(String email, Long productId) {
        User user = findUser(email);
        Wishlist entry = wishlistRepository.findByUserIdAndProductId(user.getId(), productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product is not in your wishlist"));
        wishlistRepository.delete(entry);
        return list(email);
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found"));
    }

    private WishlistItemResponse toResponse(Product product) {
        String imageUrl = product.getImages().stream()
                .sorted(Comparator.comparingInt(ProductImage::getSortOrder))
                .map(ProductImage::getImageUrl)
                .findFirst()
                .orElse("");
        boolean inStock = inventoryRepository.findAllByVariantProductId(product.getId()).stream()
                .anyMatch(inventory -> inventory.getAvailableToPromise() > 0);
        return new WishlistItemResponse(
                product.getId(), product.getSlug(), product.getName(), product.getShortDescription(),
                imageUrl, product.getDisplayPrice(),
                product.getCategory() == null ? null : product.getCategory().getName(),
                inStock);
    }
}
