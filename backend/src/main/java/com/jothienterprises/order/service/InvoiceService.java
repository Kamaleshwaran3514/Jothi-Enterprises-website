package com.jothienterprises.order.service;

import com.jothienterprises.exception.ResourceNotFoundException;
import com.jothienterprises.order.entity.Order;
import com.jothienterprises.order.entity.OrderItem;
import com.jothienterprises.order.repository.OrderRepository;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Generates a styled tax invoice for a Jothi Enterprises order. */
@Service
public class InvoiceService {

    private static final PDFont REGULAR = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
    private static final PDFont BOLD = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd MMM yyyy");

    private static final Color NAVY = new Color(23, 73, 53);          // Jothi forest
    private static final Color TABLE_BLUE = new Color(31, 58, 147);   // sample-style deep blue
    private static final Color LIGHT_BLUE = new Color(218, 229, 253);
    private static final Color LIGHT_GREY = new Color(240, 242, 245);
    private static final Color MUTED = new Color(110, 118, 129);
    private static final Color LINE = new Color(35, 35, 35);

    private static final float LEFT = 40f;
    private static final float RIGHT = 555f;
    private static final float WIDTH = RIGHT - LEFT;

    private final OrderRepository orderRepository;

    @Value("${invoice.seller.name:Jothi Enterprises}") private String sellerName;
    @Value("${invoice.seller.address:Jothi Enterprises|India}") private String sellerAddress;
    @Value("${invoice.seller.phone:}") private String sellerPhone;
    @Value("${invoice.seller.email:hello@jothienterprises.example}") private String sellerEmail;
    @Value("${invoice.seller.gstin:}") private String sellerGstin;
    @Value("${invoice.terms:Full payment is due upon receipt of this invoice. Late payments may incur additional charges or interest as per the applicable laws.}")
    private String terms;

    public InvoiceService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public byte[] generate(String email, String orderNumber) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (!order.getUser().getEmail().equalsIgnoreCase(email)) {
            throw new ResourceNotFoundException("Order not found");
        }

        try (PDDocument document = new PDDocument(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            document.addPage(page);
            try (PDPageContentStream c = new PDPageContentStream(document, page)) {
                // Outer frame
                rectangle(c, LEFT, 40, WIDTH, 762, false, LINE, LINE, 0.7f);

                drawHeader(c, document, order);
                float y = drawMeta(c, 670, order);
                y = drawParties(c, y - 14, order);
                y = drawItems(c, y - 16, order);
                drawTotals(c, Math.max(y - 14, 112f), order);
            }
            document.save(output);
            return output.toByteArray();
        } catch (IOException ex) {
            throw new IllegalStateException("Could not generate invoice", ex);
        }
    }

    private void drawHeader(PDPageContentStream c, PDDocument document, Order order) throws IOException {
        byte[] logoBytes = loadLogo();
        if (logoBytes != null) {
            PDImageXObject logo = PDImageXObject.createFromByteArray(document, logoBytes, "logo");
            c.drawImage(logo, LEFT + 14, 762, 170, 38);
        } else {
            write(c, sellerName, 18, LEFT + 14, 774, BOLD, NAVY);
        }
        String title = "INVOICE";
        write(c, title, 32, RIGHT - 16 - width(title, 32, BOLD), 772, BOLD, TABLE_BLUE);

        float y = 750;
        for (String line : sellerAddress.split("\\|")) {
            if (!line.isBlank()) { write(c, line.trim(), 9, LEFT + 14, y, REGULAR, MUTED); y -= 9; }
        }
        if (sellerPhone != null && !sellerPhone.isBlank()) { write(c, "Phone: " + sellerPhone, 9, LEFT + 14, y, REGULAR, MUTED); y -= 9; }
        write(c, sellerEmail, 9, LEFT + 14, y, REGULAR, MUTED); y -= 9;
        if (sellerGstin != null && !sellerGstin.isBlank()) { write(c, "GSTIN: " + sellerGstin, 9, LEFT + 14, y, REGULAR, MUTED); }
        line(c, LEFT + 10, 686, RIGHT - 10, 686, LINE, 0.7f);
    }

    private float drawMeta(PDPageContentStream c, float top, Order order) throws IOException {
        String date = order.getCreatedAt() == null ? "" : order.getCreatedAt().toLocalDate().format(DATE);
        String[][] rows = {
                {"Invoice #", invoiceNumber(order)},
                {"Invoice Date", date},
                {"Terms", "Due on Receipt"},
                {"Due Date", date},
        };
        float y = top;
        for (String[] row : rows) {
            write(c, row[0], 9, LEFT + 14, y, REGULAR, MUTED);
            write(c, row[1], 10, LEFT + 130, y, BOLD, LINE);
            y -= 17;
        }
        write(c, "Payment: " + order.getPaymentStatus(), 9, RIGHT - 150, top, REGULAR, MUTED);
        write(c, "Order: " + order.getOrderNumber(), 9, RIGHT - 150, top - 17, REGULAR, MUTED);
        return y;
    }

    private String invoiceNumber(Order order) {
        return order.getId() == null ? order.getOrderNumber()
                : String.format("INV-%06d", order.getId());
    }

    private float drawParties(PDPageContentStream c, float top, Order order) throws IOException {
        float half = WIDTH / 2;
        float headerHeight = 20;
        rectangle(c, LEFT + 8, top - headerHeight, half - 8, headerHeight, true, LIGHT_GREY, LINE, 0.6f);
        rectangle(c, LEFT + half, top - headerHeight, half - 8, headerHeight, true, LIGHT_GREY, LINE, 0.6f);
        write(c, "Bill To", 10, LEFT + 18, top - 14, BOLD, LINE);
        write(c, "Ship To", 10, LEFT + half + 10, top - 14, BOLD, LINE);

        String[] address = order.getAddressSnapshot() == null
                ? new String[0] : order.getAddressSnapshot().split("\\R");
        float y = top - headerHeight - 16;
        for (String line : address) {
            if (line.isBlank()) continue;
            write(c, line.trim(), 9, LEFT + 18, y, REGULAR, LINE);
            write(c, line.trim(), 9, LEFT + half + 10, y, REGULAR, MUTED);
            y -= 13;
        }
        return y;
    }

    private float drawItems(PDPageContentStream c, float top, Order order) throws IOException {
        float[] columns = {LEFT + 8, LEFT + 34, LEFT + 300, LEFT + 350, LEFT + 410, RIGHT - 8};
        float headerHeight = 22;
        rectangle(c, columns[0], top - headerHeight, columns[5] - columns[0], headerHeight,
                true, TABLE_BLUE, TABLE_BLUE, 0.6f);
        write(c, "#", 9, columns[0] + 8, top - 15, BOLD, Color.WHITE);
        write(c, "Item & Description", 9, columns[1] + 6, top - 15, BOLD, Color.WHITE);
        centered(c, "Qty", columns[2], columns[3], top - 15, 9, BOLD, Color.WHITE);
        centered(c, "Rate", columns[3], columns[4], top - 15, 9, BOLD, Color.WHITE);
        centered(c, "Amount", columns[4], columns[5], top - 15, 9, BOLD, Color.WHITE);

        float rowHeight = 38;
        float y = top - headerHeight;
        int index = 1;
        for (OrderItem item : order.getItems()) {
            rectangle(c, columns[0], y - rowHeight, columns[5] - columns[0], rowHeight,
                    false, LINE, LINE, 0.5f);
            for (int i = 1; i < columns.length - 1; i++) {
                line(c, columns[i], y, columns[i], y - rowHeight, LINE, 0.5f);
            }
            write(c, String.valueOf(index++), 9, columns[0] + 8, y - 16, REGULAR, LINE);
            write(c, trim(item.getProductName(), 42), 9, columns[1] + 6, y - 15, BOLD, LINE);
            String detail = item.getVariantName() == null ? item.getSku()
                    : item.getVariantName() + " · " + item.getSku();
            write(c, trim(detail, 48), 8, columns[1] + 6, y - 29, REGULAR, MUTED);
            centered(c, String.valueOf(item.getQuantity()), columns[2], columns[3], y - 16, 9, REGULAR, LINE);
            centered(c, money(item.getUnitPrice()), columns[3], columns[4], y - 16, 9, REGULAR, LINE);
            centered(c, money(item.getLineTotal()), columns[4], columns[5], y - 16, 9, BOLD, LINE);
            y -= rowHeight;
        }
        rectangle(c, columns[0], y - 24, columns[4] - columns[0], 24, true, LIGHT_GREY, LINE, 0.5f);
        rectangle(c, columns[4], y - 24, columns[5] - columns[4], 24, false, LINE, LINE, 0.5f);
        write(c, "Sub Total", 9, columns[3] - 40, y - 16, BOLD, LINE);
        centered(c, money(order.getSubtotal()), columns[4], columns[5], y - 16, 9, BOLD, LINE);
        return y - 24;
    }

    private void drawTotals(PDPageContentStream c, float top, Order order) throws IOException {
        write(c, "Thanks for shopping with us.", 10, LEFT + 18, 178, REGULAR, MUTED);
        write(c, "Terms & Conditions", 11, LEFT + 18, 150, BOLD, LINE);
        float y = 134;
        for (String line : terms.split("\\R")) {
            for (String wrapped : wrap(c, line, 8, 235)) {
                write(c, wrapped, 8, LEFT + 18, y, REGULAR, MUTED);
                y -= 12;
            }
        }

        float boxX = LEFT + WIDTH - 215;
        float boxWidth = 215;
        float boxHeight = 112;
        rectangle(c, boxX, top - boxHeight, boxWidth, boxHeight, true, LIGHT_BLUE, LINE, 0.6f);
        BigDecimal subtotal = order.getSubtotal() == null ? BigDecimal.ZERO : order.getSubtotal();
        BigDecimal rate = subtotal.compareTo(BigDecimal.ZERO) == 0 ? BigDecimal.ZERO
                : order.getTax().multiply(BigDecimal.valueOf(100)).divide(subtotal, 2, RoundingMode.HALF_UP);
        write(c, "Tax Rate", 10, boxX + 14, top - 22, BOLD, LINE);
        write(c, rate.stripTrailingZeros().toPlainString() + "%", 10, boxX + boxWidth - 14 - width(rate.stripTrailingZeros().toPlainString() + "%", 10, BOLD), top - 22, BOLD, LINE);
        write(c, "Total", 10, boxX + 14, top - 50, BOLD, LINE);
        write(c, money(order.getTotal()), 10, boxX + boxWidth - 14 - width(money(order.getTotal()), 10, BOLD), top - 50, BOLD, LINE);
        write(c, "Balance Due", 10, boxX + 14, top - 78, BOLD, LINE);
        write(c, money(order.getTotal()), 10, boxX + boxWidth - 14 - width(money(order.getTotal()), 10, BOLD), top - 78, BOLD, LINE);
    }

    private String money(BigDecimal value) {
        return "INR " + (value == null ? BigDecimal.ZERO : value).setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private java.util.List<String> wrap(PDPageContentStream c, String text, int size, float maxWidth)
            throws IOException {
        java.util.List<String> lines = new java.util.ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (String word : text.trim().split("\\s+")) {
            String candidate = current.length() == 0 ? word : current + " " + word;
            if (current.length() > 0 && width(candidate, size, REGULAR) > maxWidth) {
                lines.add(current.toString());
                current = new StringBuilder(word);
            } else {
                current = new StringBuilder(candidate);
            }
        }
        if (current.length() > 0) lines.add(current.toString());
        return lines;
    }

    private String trim(String value, int max) {
        if (value == null) return "";
        return value.length() <= max ? value : value.substring(0, max - 1) + "…";
    }

    private byte[] loadLogo() {
        try (InputStream in = getClass().getResourceAsStream("/invoice/logo.png")) {
            return in == null ? null : in.readAllBytes();
        } catch (IOException ex) {
            return null;
        }
    }

    private void write(PDPageContentStream c, String text, int size, float x, float y,
                       PDFont font, Color color) throws IOException {
        c.setNonStrokingColor(color);
        c.beginText();
        c.setFont(font, size);
        c.newLineAtOffset(x, y);
        c.showText(text);
        c.endText();
    }

    private void centered(PDPageContentStream c, String text, float from, float to, float y,
                          int size, PDFont font, Color color) throws IOException {
        write(c, text, size, (from + to - width(text, size, font)) / 2, y, font, color);
    }

    private float width(String text, int size, PDFont font) throws IOException {
        return font.getStringWidth(text) / 1000f * size;
    }

    private void line(PDPageContentStream c, float x1, float y1, float x2, float y2,
                      Color color, float lineWidth) throws IOException {
        c.setStrokingColor(color);
        c.setLineWidth(lineWidth);
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.stroke();
    }

    private void rectangle(PDPageContentStream c, float x, float y, float w, float h, boolean fill,
                           Color fillColor, Color strokeColor, float lineWidth) throws IOException {
        c.setStrokingColor(strokeColor);
        c.setLineWidth(lineWidth);
        c.addRect(x, y, w, h);
        if (fill) {
            c.setNonStrokingColor(fillColor);
            c.fillAndStroke();
        } else {
            c.stroke();
        }
    }
}
