package com.jothienterprises.admin;

import com.jothienterprises.admin.dto.OrderStatusRequest;
import com.jothienterprises.admin.service.AdminService;
import com.jothienterprises.order.entity.Order;
import com.jothienterprises.order.repository.OrderRepository;
import com.jothienterprises.order.service.OrderService;
import com.jothienterprises.user.entity.User;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminOrderLookupTest {

    @Mock private OrderRepository orderRepository;
    @Mock private OrderService orderService;
    @InjectMocks private AdminService adminService;

    private Order order(String orderNumber) {
        return new Order(new User("Customer", "c@example.com", "hash"), orderNumber, "{}", null,
                BigDecimal.TEN, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.TEN);
    }

    @Test
    void acceptsAlphanumericOrderNumber() {
        Order order = order("JE4B376FF3E543");
        when(orderRepository.findByOrderNumber("JE4B376FF3E543")).thenReturn(Optional.of(order));
        when(orderRepository.save(order)).thenReturn(order);

        adminService.updateOrderStatus("JE4B376FF3E543", new OrderStatusRequest("SHIPPED"));

        verify(orderRepository).findByOrderNumber("JE4B376FF3E543");
        assertThat(order.getStatus()).isEqualTo("SHIPPED");
    }

    @Test
    void acceptsLegacyNumericId() {
        Order order = order("JE4B376FF3E543");
        when(orderRepository.findById(42L)).thenReturn(Optional.of(order));
        when(orderRepository.save(order)).thenReturn(order);

        adminService.updateOrderStatus("42", new OrderStatusRequest("SHIPPED"));

        verify(orderRepository).findById(42L);
        assertThat(order.getStatus()).isEqualTo("SHIPPED");
    }

    @Test
    void unknownOrderNumberIsRejected() {
        when(orderRepository.findByOrderNumber("NOPE")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> adminService.updateOrderStatus("NOPE", new OrderStatusRequest("SHIPPED")))
                .hasMessageContaining("Order not found");
    }
}
