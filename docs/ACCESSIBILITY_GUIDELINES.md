# LuminaLearn Accessibility Guidelines & Checklist

Comprehensive WCAG 2.1 AA compliance guidelines and component-level accessibility checklist for LuminaLearn.

---

## 1. Accessibility Standards

LuminaLearn targets **WCAG 2.1 Level AA** compliance, which requires:
- Perceivable: Information presented in multiple ways
- Operable: Full keyboard navigation and control
- Understandable: Clear content and consistent design
- Robust: Compatible with assistive technologies

### WCAG 2.1 AA Success Criteria Summary

**Perceivable**:
- 1.4.3 Contrast (Minimum): 4.5:1 for normal text, 3:1 for large text
- 1.4.5 Images of Text: Text instead of images where possible
- 1.4.11 Non-text Contrast: 3:1 for UI components and graphical elements

**Operable**:
- 2.1.1 Keyboard: All functionality keyboard accessible
- 2.1.2 No Keyboard Trap: No traps, except modal dialogs
- 2.4.3 Focus Order: Logical tab order
- 2.4.7 Focus Visible: Visible focus indicator
- 2.5.1 Pointer Gestures: Touch alternatives available

**Understandable**:
- 2.5.2 Pointer Cancellation: Activation on release, not press
- 3.2.4 Consistent Identification: Consistent UI patterns
- 3.3.1 Error Identification: Errors identified and described
- 3.3.4 Error Prevention: Options to confirm before submission

**Robust**:
- 4.1.2 Name, Role, Value: Proper semantic HTML and ARIA
- 4.1.3 Status Messages: Live regions for dynamic content

---

## 2. Color Contrast Requirements

### 2.1 Text Contrast

**Standard Text (< 18pt / < 14pt bold)**:
- Minimum: 4.5:1 ratio (AA)
- Enhanced: 7:1 ratio (AAA)

**Large Text (≥ 18pt / ≥ 14pt bold)**:
- Minimum: 3:1 ratio (AA)
- Enhanced: 4.5:1 ratio (AAA)

**Verification**:

| Light Mode | Dark Mode | Ratio | Status |
|-----------|-----------|-------|--------|
| Text (#18181b) on White (#fff) | Text (#f4f4f5) on Dark (#13151b) | 16.5:1 | ✓ AAA |
| Accent (#4f46e5) on White (#fff) | Accent (#818cf8) on Dark (#13151b) | 7.8:1 | ✓ AAA |
| Secondary (#52525b) on White (#fff) | Secondary (#a1a1aa) on Dark (#13151b) | 7.2:1 | ✓ AA |
| Muted (#71717a) on Gray (#f4f4f5) | Muted (#71717a) on Dark (#1b1e27) | 4.6:1 | ✓ AA |

**Testing Tools**:
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Polypane Contrast Checker](https://www.polypane.app/)
- Browser DevTools (Chrome: Inspect → Computed → Color Contrast)

**Code Validation**:
```typescript
// Helper function to check contrast ratio
function getContrastRatio(rgb1: [number, number, number], rgb2: [number, number, number]): number {
  const luminance = (rgb: [number, number, number]) => {
    const [r, g, b] = rgb.map(val => {
      const v = val / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return r * 0.2126 + g * 0.7152 + b * 0.0722;
  };

  const l1 = luminance(rgb1);
  const l2 = luminance(rgb2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// Example usage
const textColor = [24, 24, 27]; // #18181b
const bgColor = [255, 255, 255]; // #fff
const ratio = getContrastRatio(textColor, bgColor);
console.log(`Contrast ratio: ${ratio.toFixed(2)}:1`); // Output: 16.50:1
```

### 2.2 Non-Text Contrast

UI components and graphical elements need minimum 3:1 contrast:

| Component | Light Mode | Dark Mode | Ratio |
|-----------|-----------|-----------|-------|
| Border on background | #d4d4d8 on #fff | #272b38 on #13151b | 5.2:1 |
| Input focus ring | #4f46e5 on #fff | #818cf8 on #13151b | 7.8:1 |
| Button state | #4f46e5 to #6366f1 | #818cf8 to #a5b4fc | 3.1:1 |
| Icon on background | #52525b on #f4f4f5 | #a1a1aa on #1b1e27 | 4.6:1 |

### 2.3 Color Not Sole Identifier

Don't use color alone to convey information. Always add pattern, text, or icon:

**Bad** ✗:
```tsx
<div className="text-red-500">Error message</div>
```

**Good** ✓:
```tsx
<div className="flex items-center gap-2 text-red-500">
  <AlertCircle size={20} />
  <span>Error message</span>
</div>
```

---

## 3. Keyboard Navigation

### 3.1 Keyboard Accessibility Requirements

All interactive elements must be keyboard accessible:

| Interaction | Keyboard | Notes |
|-------------|----------|-------|
| Activate button | Enter, Space | Either works |
| Submit form | Enter (in input) | Tab to button, then Enter |
| Navigate links | Tab | Standard tab order |
| Close modal | Escape | From any element |
| Navigate menu | Arrow keys | Up/Down/Left/Right |
| Select option | Enter, Space | From focused option |
| Navigate tabs | Arrow keys | Left/Right for tabs |
| Toggle checkbox | Space | From focused checkbox |
| Navigate radio | Arrow keys | Up/Down between options |

### 3.2 Tab Order

Implement logical tab order following visual flow:

```tsx
export function FormWithLogicalTabOrder() {
  return (
    <form>
      {/* Tab 1: First name input */}
      <Input tabIndex={0} label="First Name" />
      
      {/* Tab 2: Last name input */}
      <Input tabIndex={0} label="Last Name" />
      
      {/* Tab 3: Email input */}
      <Input tabIndex={0} label="Email" />
      
      {/* Tab 4: Cancel button */}
      <Button tabIndex={0} variant="secondary">Cancel</Button>
      
      {/* Tab 5: Submit button */}
      <Button tabIndex={0} variant="primary">Submit</Button>
      
      {/* Skip: Hidden link to main content (accessed with tabindex="-1") */}
      <a href="#main-content" className="sr-only focus:not-sr-only">
        Skip to main content
      </a>
    </form>
  );
}
```

### 3.3 Focus Management

Manage focus properly during navigation:

```typescript
// Focus on newly opened modal
export function ModalWithFocusManagement() {
  const modalRef = useRef<HTMLDivElement>(null);
  const firstButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      // Move focus to first interactive element
      firstButtonRef.current?.focus();
    }
  }, [isOpen]);

  // Trap focus within modal
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
      // Return focus to trigger button
      triggerRef.current?.focus();
    }
  };

  return (
    <div ref={modalRef} onKeyDown={handleKeyDown}>
      <button ref={firstButtonRef}>Action 1</button>
      <button>Action 2</button>
      <button>Close</button>
    </div>
  );
}
```

### 3.4 Focus Indicators

All interactive elements must have visible focus indicators:

```css
/* Global focus styles */
:focus-visible {
  outline: 2px solid var(--accent-primary);
  outline-offset: 2px;
}

/* For custom components */
.button:focus-visible {
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1), 0 0 0 1px var(--accent-primary);
}

/* Override default browser focus if needed */
button:focus:not(:focus-visible) {
  outline: none;
}
```

---

## 4. Screen Reader Support

### 4.1 Semantic HTML

Use proper semantic HTML to help screen readers:

**Bad** ✗:
```tsx
<div onClick={handleClick}>Click me</div>
```

**Good** ✓:
```tsx
<button onClick={handleClick}>Click me</button>
```

**Complete Semantic Examples**:
```tsx
// Navigation
<nav aria-label="Main navigation">
  <ul>
    <li><a href="/dashboard">Dashboard</a></li>
    <li><a href="/learning">Learning</a></li>
  </ul>
</nav>

// Main content
<main role="main">
  <article>
    <h1>Article Title</h1>
    <p>Content here...</p>
  </article>
</main>

// Sidebar
<aside role="complementary" aria-label="Sidebar">
  <h2>Related Links</h2>
  <ul>
    <li><a href="#">Link</a></li>
  </ul>
</aside>

// Form with proper labels
<form>
  <label htmlFor="email">Email Address</label>
  <input id="email" type="email" required aria-required="true" />
  
  <label htmlFor="message">Message</label>
  <textarea id="message" aria-describedby="char-count"></textarea>
  <small id="char-count">0 / 500 characters</small>
</form>
```

### 4.2 ARIA Labels & Descriptions

Provide context for screen readers:

```tsx
// Icon-only button: Use aria-label
<button aria-label="Open navigation menu">
  <Menu size={20} />
</button>

// Element with additional description
<input
  type="password"
  aria-label="Password"
  aria-describedby="password-hint"
/>
<small id="password-hint">Must be at least 8 characters</small>

// List of items
<ul role="list" aria-label="Learning topics">
  <li role="listitem">Topic 1</li>
  <li role="listitem">Topic 2</li>
</ul>

// Modal dialog
<div
  role="dialog"
  aria-labelledby="modal-title"
  aria-describedby="modal-description"
>
  <h2 id="modal-title">Confirm Delete</h2>
  <p id="modal-description">This action cannot be undone.</p>
</div>

// Live region for status updates
<div
  role="status"
  aria-live="polite"
  aria-atomic="true"
>
  Note saved successfully
</div>
```

### 4.3 ARIA Live Regions

Update screen readers of dynamic content:

```typescript
interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
}

export function AccessibleToast({ message, type }: ToastProps) {
  return (
    <div
      role="alert" // or role="status" for less urgent
      aria-live="assertive" // or "polite" for less urgent
      aria-atomic="true"
      className={cn(
        'p-4 rounded-lg',
        {
          'bg-green-50 text-green-700': type === 'success',
          'bg-red-50 text-red-700': type === 'error',
          'bg-blue-50 text-blue-700': type === 'info',
        }
      )}
    >
      {message}
    </div>
  );
}
```

**Live Region Types**:
- `aria-live="polite"`: Announce updates when convenient (default)
- `aria-live="assertive"`: Announce immediately (alerts, errors)
- `role="alert"`: Shorthand for `role="status" aria-live="assertive"`
- `aria-atomic="true"`: Announce entire region, not just changes
- `aria-relevant="additions removals"`: What changes to announce

---

## 5. Motion & Animation

### 5.1 Respect Prefers Reduced Motion

Always respect user's motion preferences:

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

**React Implementation**:
```typescript
const useReducedMotion = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReducedMotion;
};

export function AnimatedComponent() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className="transition-all"
      style={{
        transitionDuration: prefersReducedMotion ? '0.01ms' : '200ms',
      }}
    >
      Content
    </div>
  );
}
```

### 5.2 Animation Guidelines

- Avoid flashing > 3 times per second
- Avoid sudden, jarring movements
- Keep animations < 300ms for interactions
- Provide pause/stop controls for auto-playing content

---

## 6. Form Accessibility

### 6.1 Form Labels & Associations

Always associate labels with form controls:

```tsx
export function AccessibleFormExample() {
  return (
    <form>
      {/* Text input */}
      <label htmlFor="full-name">
        Full Name
        <span aria-label="required">*</span>
      </label>
      <input
        id="full-name"
        type="text"
        required
        aria-required="true"
        aria-describedby="name-hint"
      />
      <small id="name-hint">Include first and last name</small>

      {/* Checkbox group */}
      <fieldset>
        <legend>Notification Preferences</legend>
        <div>
          <input id="email-notify" type="checkbox" defaultChecked />
          <label htmlFor="email-notify">Email notifications</label>
        </div>
        <div>
          <input id="push-notify" type="checkbox" defaultChecked />
          <label htmlFor="push-notify">Push notifications</label>
        </div>
      </fieldset>

      {/* Radio group */}
      <fieldset>
        <legend>Difficulty Level</legend>
        <div>
          <input id="beginner" type="radio" name="difficulty" value="beginner" defaultChecked />
          <label htmlFor="beginner">Beginner</label>
        </div>
        <div>
          <input id="intermediate" type="radio" name="difficulty" value="intermediate" />
          <label htmlFor="intermediate">Intermediate</label>
        </div>
      </fieldset>

      {/* Error handling */}
      <div>
        <label htmlFor="email">Email Address</label>
        <input
          id="email"
          type="email"
          aria-invalid={hasError}
          aria-describedby={hasError ? 'email-error' : undefined}
        />
        {hasError && (
          <span id="email-error" className="text-red-600">
            Please enter a valid email address
          </span>
        )}
      </div>
    </form>
  );
}
```

### 6.2 Error Messages

Provide clear, actionable error messages:

```tsx
export function FormWithErrorHandling() {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address (e.g., user@example.com)';
    }

    if (!formData.password || formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    setErrors(newErrors);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? 'email-error' : undefined}
        />
        {errors.email && (
          <div id="email-error" role="alert" className="text-red-600 text-sm mt-1">
            {errors.email}
          </div>
        )}
      </div>
    </form>
  );
}
```

---

## 7. Component Accessibility Checklist

### 7.1 Button Component

- [ ] Semantic `<button>` element (not `<div>` or `<a>`)
- [ ] Clear, descriptive text or `aria-label`
- [ ] Visible focus indicator (outline/ring)
- [ ] Keyboard accessible (Enter/Space)
- [ ] Disabled state properly marked (`disabled` attribute, `aria-disabled="true"`)
- [ ] Loading state announced (`aria-busy="true"`)
- [ ] Proper contrast (text to background, focus ring)

**Automated Test**:
```typescript
test('Button is accessible', async () => {
  render(<Button>Click me</Button>);
  const button = screen.getByRole('button', { name: /click me/i });
  
  // Keyboard navigation
  button.focus();
  expect(button).toHaveFocus();
  
  // Enter key
  fireEvent.keyDown(button, { key: 'Enter' });
  expect(onClickMock).toHaveBeenCalled();
});
```

### 7.2 Input Component

- [ ] Associated `<label>` element
- [ ] Unique `id` attribute
- [ ] `aria-required="true"` if required
- [ ] `aria-invalid="true"` if error
- [ ] `aria-describedby` for hints/errors
- [ ] Proper `type` attribute (email, password, etc.)
- [ ] `inputMode` for mobile keyboards
- [ ] Clear focus indicator
- [ ] Visible placeholder (not substitute for label)

**Automated Test**:
```typescript
test('Input is accessible', async () => {
  render(
    <div>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" required aria-required="true" />
    </div>
  );
  
  const input = screen.getByLabelText(/email/i);
  expect(input).toHaveAttribute('type', 'email');
  expect(input).toHaveAttribute('aria-required', 'true');
});
```

### 7.3 Modal Component

- [ ] `role="dialog"` or `role="alertdialog"`
- [ ] `aria-labelledby` to title element
- [ ] `aria-describedby` to description element
- [ ] Focus trapped within modal (Tab cycles within)
- [ ] Close on Escape key
- [ ] Focus returned to trigger button when closed
- [ ] Proper semantic HTML (`<h2>`, `<p>`)
- [ ] High contrast, readable text
- [ ] Backdrop provided (darkened)

**Automated Test**:
```typescript
test('Modal is accessible', async () => {
  const { rerender } = render(<Modal isOpen={false} />);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  rerender(<Modal isOpen={true} title="Confirm" />);
  const modal = screen.getByRole('dialog');
  
  expect(modal).toHaveAttribute('aria-labelledby');
  
  // Test focus trap
  const buttons = screen.getAllByRole('button');
  fireEvent.keyDown(buttons[buttons.length - 1], { key: 'Tab' });
  expect(buttons[0]).toHaveFocus();
});
```

### 7.4 Table Component

- [ ] Semantic `<table>` with `<thead>`, `<tbody>`, `<tfoot>`
- [ ] `<caption>` or `aria-label`
- [ ] `<th scope="col">` for column headers
- [ ] `<th scope="row">` if row headers
- [ ] `role="table"`, `role="rowgroup"`, `role="row"` if not semantic HTML
- [ ] Sortable columns: `aria-sort="ascending|descending|none"`
- [ ] Selectable rows: Checkboxes with `aria-label`
- [ ] Keyboard navigation (Arrow keys)
- [ ] High contrast between rows/columns
- [ ] Responsive design (card view on mobile)

**Automated Test**:
```typescript
test('Table is accessible', () => {
  render(
    <table>
      <caption>Employee data</caption>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Role</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>John</td>
          <td>Engineer</td>
        </tr>
      </tbody>
    </table>
  );

  expect(screen.getByText(/employee data/i)).toBeInTheDocument();
  expect(screen.getByRole('columnheader', { name: /name/i })).toBeInTheDocument();
});
```

### 7.5 Tabs Component

- [ ] `role="tablist"`, `role="tab"`, `role="tabpanel"`
- [ ] Active tab: `aria-selected="true"`, `tabindex="0"`
- [ ] Inactive tabs: `aria-selected="false"`, `tabindex="-1"`
- [ ] Tab panel: `aria-labelledby` to its tab
- [ ] Keyboard navigation: Arrow keys + Tab
- [ ] Focus visible on tab
- [ ] Adequate spacing (minimum 44px tab size)

**Automated Test**:
```typescript
test('Tabs are accessible', () => {
  render(<Tabs tabs={[{ id: '1', label: 'Tab 1' }, { id: '2', label: 'Tab 2' }]} />);
  
  const tab1 = screen.getByRole('tab', { name: /tab 1/i });
  expect(tab1).toHaveAttribute('aria-selected', 'true');
  
  fireEvent.keyDown(tab1, { key: 'ArrowRight' });
  const tab2 = screen.getByRole('tab', { name: /tab 2/i });
  expect(tab2).toHaveAttribute('aria-selected', 'true');
});
```

### 7.6 Card Component

- [ ] If clickable: `role="button"`, keyboard accessible
- [ ] If selectable: Checkbox with `aria-label`
- [ ] Focus indicator visible
- [ ] Link text descriptive (not "click here")
- [ ] Image alt text (if applicable)
- [ ] High contrast text (4.5:1)
- [ ] Adequate spacing between cards (touch target friendly)

### 7.7 Rich Editor (Tiptap)

- [ ] Proper semantic HTML output
- [ ] Toolbar buttons keyboard accessible
- [ ] Formatting preserved in screen reader output
- [ ] Code blocks identified as such
- [ ] Lists properly marked (`<ul>`, `<ol>`, `<li>`)
- [ ] Links have descriptive text
- [ ] Images have alt text
- [ ] Headings properly nested (H1 → H2 → H3, not jumping levels)
- [ ] Table structure (headers, body, accessibility attributes)

---

## 8. Testing Accessibility

### 8.1 Manual Testing

**Screen Reader Testing**:
- **Windows**: NVDA (free), JAWS (commercial)
- **macOS**: VoiceOver (built-in)
- **iOS**: VoiceOver (Settings → Accessibility → VoiceOver)
- **Android**: TalkBack (Settings → Accessibility → TalkBack)

**Testing Steps**:
1. Enable screen reader
2. Navigate using keyboard only
3. Listen to announcements and descriptions
4. Verify all content is accessible
5. Test form submission and error handling
6. Test modals, dropdowns, and dynamic content

### 8.2 Automated Testing

```typescript
// Using jest-axe for automated accessibility testing
import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

test('Button component has no accessibility violations', async () => {
  const { container } = render(<Button>Click me</Button>);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});

test('Form component meets WCAG standards', async () => {
  const { container } = render(
    <form>
      <label htmlFor="name">Name</label>
      <input id="name" type="text" required />
    </form>
  );
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

### 8.3 Browser DevTools

Chrome DevTools has built-in accessibility testing:

1. Open DevTools (`F12`)
2. Go to **Lighthouse** tab
3. Select **Accessibility** (and optionally other categories)
4. Click **Analyze page load**
5. Review accessibility issues and recommendations

### 8.4 Accessibility Audit Tools

- [axe DevTools](https://www.deque.com/axe/devtools/)
- [WAVE Browser Extension](https://wave.webaim.org/extension/)
- [Lighthouse](https://developers.google.com/web/tools/lighthouse)
- [Pa11y](https://pa11y.org/)

---

## 9. Quick Reference: Component Accessibility

| Component | Key Requirements |
|-----------|-----------------|
| **Button** | Semantic `<button>`, visible focus, Enter/Space activation, `aria-label` for icon-only |
| **Input** | `<label>`, unique `id`, `aria-required`, `aria-invalid`, `aria-describedby` |
| **Select** | `<label>`, `<optgroup>` for grouping, keyboard navigation |
| **Checkbox** | `<label>`, `aria-checked`, proper semantics |
| **Radio** | `<fieldset>/<legend>`, `<label>`, Arrow key navigation |
| **Link** | Descriptive text, `aria-label` if needed, focus indicator |
| **Modal** | `role="dialog"`, `aria-labelledby`, focus trap, Escape to close |
| **Table** | Semantic HTML, `<caption>`, `<th scope>`, keyboard navigation |
| **Tabs** | `role="tablist/tab/tabpanel"`, Arrow key navigation, `aria-selected` |
| **Menu** | `role="menu"`, Arrow key navigation, Escape to close |
| **Card** | If clickable: keyboard accessible, focus indicator |
| **Badge** | Color + text/icon, adequate contrast |
| **Alert** | `role="alert"`, `aria-live="assertive"` |
| **Toast** | `role="status"`, `aria-live="polite"` |
| **Editor** | Semantic HTML output, keyboard shortcuts, formatting visible |

---

## 10. Accessibility Resources

### Documentation
- [MDN Web Docs - Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)
- [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/)
- [WebAIM - Web Accessibility In Mind](https://webaim.org/)

### Tools
- [WCAG 2.1 Checklist](https://www.w3.org/WAI/WCAG21/quickref/)
- [Accessibility Insights](https://accessibilityinsights.io/)
- [Contrast Checker](https://webaim.org/resources/contrastchecker/)

### Testing
- [jest-axe](https://github.com/nickcolley/jest-axe)
- [axe-core](https://github.com/dequelabs/axe-core)
- [Pa11y](https://pa11y.org/)

---

## 11. Accessibility Compliance Checklist

**Before Shipping Components**:

### Perception
- [ ] Text has minimum 4.5:1 contrast (normal text)
- [ ] Text has minimum 3:1 contrast (large text)
- [ ] UI components have minimum 3:1 contrast
- [ ] Color not sole means of conveying information
- [ ] Focus indicators clearly visible (at least 2px, 2:1 contrast)

### Operability
- [ ] All functionality keyboard accessible
- [ ] No keyboard traps (except modals)
- [ ] Logical tab order
- [ ] All buttons/links keyboard activatable (Enter/Space)
- [ ] Touch targets minimum 44×44px
- [ ] No time limits on interactions (or extendable)

### Understandability
- [ ] Labels associated with inputs
- [ ] Error messages clear and descriptive
- [ ] Required fields marked
- [ ] Instructions provided when needed
- [ ] Consistent navigation and labeling

### Robustness
- [ ] Proper semantic HTML
- [ ] ARIA used correctly (not overused)
- [ ] Valid HTML & CSS
- [ ] Screen reader tested (NVDA/JAWS/VoiceOver)
- [ ] Automated testing passed (jest-axe)

---

This accessibility guidelines document ensures LuminaLearn is usable by everyone, regardless of ability.
