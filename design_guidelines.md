# Design Guidelines: Offline POS/Accounting System

## Design Approach

**Selected System**: Hybrid approach combining **Linear's** clean minimalism with **accounting software** patterns (QuickBooks, Xero)

**Rationale**: This is a utility-focused, information-dense business application requiring efficiency, data clarity, and long-term stability. The design must prioritize usability over visual flair while maintaining professional credibility.

---

## Core Design Elements

### A. Typography

**Font Family**: 
- Primary: Inter (Google Fonts) - for UI elements, tables, forms
- Monospace: JetBrains Mono - for invoice numbers, SKUs, monetary values

**Hierarchy**:
- Page Titles: text-2xl font-semibold
- Section Headers: text-lg font-medium
- Card Titles: text-base font-medium
- Body Text: text-sm font-normal
- Table Data: text-sm font-normal
- Monetary Values: text-sm font-mono font-medium
- Labels: text-xs font-medium uppercase tracking-wide

---

### B. Layout System

**Spacing Units**: Tailwind units of 2, 4, 6, and 8
- Component padding: p-4 or p-6
- Section margins: mb-6 or mb-8
- Form field gaps: gap-4
- Card spacing: space-y-4

**Grid Structure**:
- Main container: max-w-7xl mx-auto px-4
- Dashboard cards: grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6
- Forms: Single column max-w-2xl for focus
- Tables: Full-width with horizontal scroll on mobile

---

### C. Component Library

**1. Navigation**
- Sidebar (Desktop): Fixed left sidebar, w-64, with logo, user info at top, navigation links with icons
- Top Bar (Mobile): Hamburger menu, company logo center, user avatar right
- Active state: Subtle left border accent on sidebar items

**2. Dashboard Cards**
- Revenue/Sales metrics: Large number display with trend indicators
- Recent activity: Compact list with timestamps
- Quick actions: Icon buttons with labels
- Stats: Grid of 4 KPI cards (Total Sales, Pending Invoices, Low Stock Alerts, Today's Revenue)

**3. Data Tables**
- Sticky header row
- Alternating row backgrounds for readability
- Action column (right-aligned): View, Edit, Delete icons
- Sortable columns with arrow indicators
- Pagination footer
- Search and filter bar above table
- Empty state: Centered icon and message

**4. Forms**
- Single-column layout for simplicity
- Labels above inputs
- Input fields: Consistent height (h-10), border on all sides
- Dropdown selects: Chevron icon right
- Date pickers: Calendar icon left
- Required field indicator: Red asterisk
- Error messages: Below field in red text
- Submit buttons: Full-width on mobile, auto-width on desktop (right-aligned)

**5. Invoice Creation (POS Screen)**
- Two-column layout (Desktop):
  - Left: Product search/list with quick-add buttons
  - Right: Current invoice items, totals, payment method
- Product grid: Cards with image, name, price, stock level, Add button
- Cart summary: Line items table, subtotal, discount, tax, total (large and bold)
- Payment section: Radio buttons for Cash/Cheque/Credit, conditional fields

**6. Modal Dialogs**
- Centered overlay with backdrop blur
- max-w-lg for forms, max-w-4xl for data views
- Header with title and X close button
- Content area with consistent padding
- Footer with Cancel (secondary) and Confirm (primary) buttons

**7. Reports Interface**
- Date range picker at top (From/To inputs)
- Filter dropdowns (Customer, Product Category, etc.)
- Export buttons: PDF, Excel icons with labels
- Report content: Tables with subtotals, grand totals in bold
- Profit/Loss statement: Hierarchical layout with indentation

**8. Toast Notifications**
- Top-right position
- Success: Green accent
- Error: Red accent
- Info: Blue accent
- 4-second auto-dismiss

**9. Buttons**
- Primary: Solid background, medium font-weight
- Secondary: Border with transparent background
- Danger: Red accent for delete actions
- Icon buttons: Square, minimal padding
- Sizes: Small (h-8 px-3), Medium (h-10 px-4), Large (h-12 px-6)

**10. Status Badges**
- Pill shape (rounded-full)
- Small text (text-xs)
- Semantic: Paid (green), Unpaid (red), Partial (yellow), Open/Active (blue)

---

### D. Page-Specific Layouts

**Login Page**: Centered card on plain background, logo top, form fields, single sign-in button

**Dashboard**: Grid of metric cards (4 columns), followed by Recent Invoices table and Low Stock Alerts list

**Product List**: Search bar, Add Product button (top right), filterable table, pagination

**Invoice Creation**: Split layout with product browser (left 60%) and cart (right 40% sticky)

**Reports**: Filter controls card at top, report table/chart below, export actions top-right

**Settings/Backup**: Tabbed interface (General, Backup, Users, System), form content in each tab

---

### E. Animations

**Minimal Motion**:
- Page transitions: None (instant load for speed)
- Hover states: Slight opacity change (hover:opacity-80)
- Modal appear: Quick fade-in (200ms)
- Toast slide-in: From right (300ms)
- **No skeleton loaders** - use simple loading spinners for data fetches

---

## Critical Functional Notes

- All monetary values right-aligned in tables
- Invoice numbers formatted as monospace
- Stock levels color-coded (Green: >50, Yellow: 10-50, Red: <10)
- Print layouts: Separate print-optimized CSS for invoices
- Responsive breakpoints: Mobile (<768px), Tablet (768-1024px), Desktop (>1024px)
- Error states: Red borders on invalid form fields
- Disabled states: Reduced opacity (opacity-50), no pointer events

---

## Images

**No hero images needed** - this is a business application focused on productivity, not marketing. All screens should prioritize data display and form efficiency.

**Product images**: Small thumbnails (48x48px) in product selection grids and invoice line items. Placeholder icons for products without images.

---

**Design Philosophy**: Clean, fast, reliable. Every pixel serves function. Users should feel confident and efficient, not distracted or delighted.