# LuminaLearn Mobile-First Responsive Design Guide

Comprehensive guide for responsive design patterns, breakpoints, and mobile layout specifications for LuminaLearn.

---

## 1. Responsive Design Philosophy

LuminaLearn follows **mobile-first design principles**:

1. **Design for mobile first** — Start with the smallest screen (320px)
2. **Progressive enhancement** — Add complexity at larger breakpoints
3. **Touch-first interactions** — Design for touch, enhance for mouse
4. **Performance aware** — Optimize for mobile networks and devices
5. **Accessibility first** — Ensure keyboard and screen reader support at all sizes

### Mobile-First CSS Pattern

```css
/* Mobile styles (320px and up) */
.component {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem;
}

/* Tablet styles (768px and up) */
@media (min-width: 768px) {
  .component {
    flex-direction: row;
    gap: 1.5rem;
    padding: 1.5rem;
  }
}

/* Desktop styles (1024px and up) */
@media (min-width: 1024px) {
  .component {
    gap: 2rem;
    padding: 2rem;
  }
}
```

---

## 2. Breakpoint System

LuminaLearn uses a 4-tier breakpoint system:

```typescript
const BREAKPOINTS = {
  mobile:  320,   // sm:  Small phones (iPhone SE, etc.)
  tablet:  768,   // md:  Tablets, large phones (iPad, Samsung Galaxy)
  desktop: 1024,  // lg:  Desktop computers
  large:   1440,  // xl:  Large monitors, wide displays
};
```

### Tailwind Configuration

```javascript
// tailwind.config.ts
export default {
  theme: {
    screens: {
      sm: '320px',   // Mobile (small)
      md: '768px',   // Tablet
      lg: '1024px',  // Desktop
      xl: '1440px',  // Large desktop
    },
  },
};
```

### Breakpoint Usage

| Breakpoint | Device | Use Case |
|-----------|--------|----------|
| **320px** | Small phones (iPhone 12 mini, SE) | Base mobile styles |
| **768px** | Tablets, large phones (iPad, Galaxy S21) | Tablet optimizations |
| **1024px** | Desktop computers, laptops | Full desktop layout |
| **1440px** | Large monitors, ultrawide displays | Maximum content width |

---

## 3. Mobile Layout Specifications

### 3.1 Notes List (Mobile)

**Screen Size**: 320–768px

**Layout**:
- Full-width vertical list
- Card-based design
- Touch-optimized spacing
- Swipe actions for context menu

**Component Structure**:
```
┌─────────────────────┐
│  [☰] LuminaLearn    │  Header (44px)
├─────────────────────┤
│ [🔍 Search...]      │  Search bar (44px)
├─────────────────────┤
│ ┌─────────────────┐ │
│ │ 📝 Note Title   │ │  Card (88px)
│ │ Algebra Basics  │ │
│ │ Created: 2d ago │ │
│ └─────────────────┘ │
│ ┌─────────────────┐ │
│ │ 📝 Another Note │ │  Card (88px)
│ │ Calculus        │ │
│ │ Created: 5d ago │ │
│ └─────────────────┘ │
│ ┌─────────────────┐ │
│ │ 📝 Physics Tips │ │  Card (88px)
│ │ Mechanics       │ │
│ │ Created: 1w ago │ │
│ └─────────────────┘ │
├─────────────────────┤
│ [◀] 1 2 3 [▶]      │  Pagination (44px)
└─────────────────────┘
```

**Specifications**:

| Element | Size | Notes |
|---------|------|-------|
| Header | 44px | Hamburger menu + logo |
| Search bar | 44px | Icon-only on mobile, label on tablet+ |
| Card | 88px height | Title + 1 line preview + metadata |
| Card padding | 12px | Compact spacing |
| Gap between cards | 8px | Minimal visual separation |
| Bottom padding | 16px | Safe area for home indicator |
| Touch target | 44px | Entire card is tappable |

**Code Example**:
```tsx
export function NotesList() {
  return (
    <div className="flex flex-col gap-2 p-4 pb-6 md:gap-3 md:p-6 lg:gap-4">
      {notes.map((note) => (
        <NoteCard
          key={note.id}
          note={note}
          className="h-22 md:h-24 lg:h-28"
        />
      ))}
      <Pagination />
    </div>
  );
}
```

---

### 3.2 Drawing Canvas (Mobile)

**Screen Size**: 320–768px

**Layout**:
- Full-screen canvas with toolbar at bottom
- Collapsible toolbar
- Pinch-to-zoom support
- Touch drawing with pressure sensitivity

**Component Structure**:
```
┌─────────────────────┐
│  [☰] Drawing        │  Header (44px)
├─────────────────────┤
│                     │
│  Excalidraw Canvas  │  Full-width, scrollable
│  Pinch to zoom      │
│  Touch draw         │
│                     │
├─────────────────────┤
│ [🖌] [✏️] [🗑] [↩️]  │  Toolbar (56px)
│ [+] [-] [⚙️] [💾]  │  Secondary toolbar
└─────────────────────┘
```

**Specifications**:

| Element | Size | Notes |
|---------|------|-------|
| Header | 44px | Menu + title |
| Canvas | Remaining | Full width, scrollable |
| Toolbar | 56px | 4 primary buttons |
| Button | 44×44px | Touch-optimized |
| Icon size | 24px | Visible at any zoom |
| Safe area | 20px | Bottom margin |

**Touch Interactions**:
- **1 finger drag**: Draw/move objects
- **2 finger pinch**: Zoom in/out
- **2 finger pan**: Pan canvas
- **Long press**: Context menu
- **Tap outside**: Deselect

**Code Example**:
```tsx
export function DrawingCanvas() {
  return (
    <div className="flex flex-col h-screen">
      <Header />
      <div className="flex-1 overflow-hidden">
        <Excalidraw
          onChange={(elements) => handleChange(elements)}
          renderAction={(elements) => renderMobileToolbar(elements)}
        />
      </div>
      <MobileDrawingToolbar />
    </div>
  );
}
```

---

### 3.3 Subject Browser (Mobile)

**Screen Size**: 320–768px

**Layout**:
- Vertical card grid (single column on mobile)
- Bottom navigation bar
- Pull-to-refresh
- Lazy loading

**Component Structure**:
```
┌─────────────────────┐
│  [☰] Learning       │  Header (44px)
├─────────────────────┤
│ [🔍 Search...]      │  Search (44px)
├─────────────────────┤
│ ┌─────────────────┐ │
│ │ 📚 Mathematics  │ │  Card (120px)
│ │ 8 Topics        │ │
│ │ 45% Complete    │ │
│ └─────────────────┘ │
│ ┌─────────────────┐ │
│ │ 🧪 Science      │ │  Card (120px)
│ │ 12 Topics       │ │
│ │ 60% Complete    │ │
│ └─────────────────┘ │
│ ┌─────────────────┐ │
│ │ 📖 History      │ │  Card (120px)
│ │ 6 Topics        │ │
│ │ 30% Complete    │ │
│ └─────────────────┘ │
├─────────────────────┤
│ [🏠] [📚] [⭐]       │  Bottom Nav (56px)
└─────────────────────┘
```

**Specifications**:

| Element | Size | Notes |
|---------|------|-------|
| Header | 44px | Hamburger menu + title |
| Search | 44px | Expandable search bar |
| Card | 120px height | Image + title + metadata |
| Card padding | 16px | Generous touch area |
| Gap between cards | 12px | Visual breathing room |
| Bottom nav | 56px | 3-5 icon buttons |
| Nav icon | 24px | Centered in 56px button |
| Safe area | 20px | Above bottom nav |

**Code Example**:
```tsx
export function SubjectBrowser() {
  return (
    <div className="flex flex-col h-screen">
      <Header />
      <SearchBar />
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 lg:gap-6">
          {subjects.map((subject) => (
            <SubjectCard key={subject.id} subject={subject} />
          ))}
        </div>
      </div>
      <BottomNavigation />
    </div>
  );
}
```

---

### 3.4 Settings (Mobile)

**Screen Size**: 320–768px

**Layout**:
- Vertical stack of form groups
- Full-width inputs and toggles
- Grouped sections
- Persistent actions (Save/Cancel)

**Component Structure**:
```
┌─────────────────────┐
│  [◀] Settings       │  Header (44px)
├─────────────────────┤
│ Account             │  Section title (12px text)
│ [━━━━━━━━━━━━━━━━]  │
│ Email               │  Form group
│ [you@example.com ▼] │
│                     │
│ Password            │  Form group
│ [••••••••••••••••  ]│  With icon
│                     │
│ Notifications       │  Section title
│ [━━━━━━━━━━━━━━━━]  │
│ Email notifs     [⊚]│  Toggle (44px height)
│ Push notifs      [⊕]│  Toggle (44px height)
│ Sound            [⊕]│  Toggle (44px height)
│                     │
│ [Cancel] [Save]     │  Action buttons (44px)
└─────────────────────┘
```

**Specifications**:

| Element | Size | Notes |
|---------|------|-------|
| Header | 44px | Back button + title |
| Section title | 12px text | Uppercase, muted color |
| Form group | 48px height | Input + label |
| Input field | 44px height | Full width, comfortable |
| Toggle/switch | 44px height | Large touch target |
| Gap between groups | 16px | Visual separation |
| Button group | 44px height | Stack vertically on mobile |
| Button width | Full | Full-width buttons |
| Safe area | 20px | Bottom margin |

**Code Example**:
```tsx
export function SettingsPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Settings" />
      <div className="flex-1 overflow-y-auto p-4 space-y-6 md:p-6 md:space-y-8 md:max-w-2xl md:mx-auto">
        <FormGroup label="Email">
          <Input type="email" value={email} onChange={handleEmailChange} />
        </FormGroup>
        <FormGroup label="Notifications">
          <Toggle label="Email notifications" />
          <Toggle label="Push notifications" />
        </FormGroup>
      </div>
      <div className="flex gap-2 p-4 md:p-6">
        <Button variant="secondary" fullWidth>Cancel</Button>
        <Button variant="primary" fullWidth>Save</Button>
      </div>
    </div>
  );
}
```

---

## 4. Touch-Optimized Interactions

### Touch Target Sizes

Minimum touch targets must be **44×44px** (11.6mm × 11.6mm) for all interactive elements:

```typescript
const TOUCH_TARGETS = {
  button: 44,           // 44×44px minimum
  link: 44,             // 44×44px minimum
  input: 44,            // 44px height
  checkbox: 44,         // 44×44px minimum
  radio: 44,            // 44×44px minimum
  scrollable_area: 50,  // 50px for comfortable scrolling
};
```

**Code Pattern**:
```tsx
// Good: 44px height input
<Input className="h-11 px-3 py-2" />

// Good: 44px button
<Button className="h-11 px-4" />

// Bad: Too small for touch
<input className="h-6" />
```

### Touch Interactions

#### Swipe Actions
Used for quick actions on list items:

```tsx
export function NoteCardWithSwipe() {
  const [swiped, setSwiped] = useState(false);

  return (
    <div
      className="relative h-24 bg-white rounded-xl overflow-hidden transition-all"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Card content */}
      <div className="p-3">
        <h3>Note Title</h3>
      </div>
      
      {/* Swipe actions (revealed on swipe left) */}
      {swiped && (
        <div className="absolute right-0 top-0 h-full flex gap-1">
          <button className="w-12 bg-blue-500 flex items-center justify-center">
            <Share size={20} />
          </button>
          <button className="w-12 bg-red-500 flex items-center justify-center">
            <Trash size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
```

#### Long Press (Context Menu)
For additional actions:

```tsx
export function LongPressExample() {
  const [menuOpen, setMenuOpen] = useState(false);
  const longPressTimer = useRef(null);

  const handleTouchStart = () => {
    longPressTimer.current = setTimeout(() => {
      setMenuOpen(true);
    }, 500);
  };

  const handleTouchEnd = () => {
    clearTimeout(longPressTimer.current);
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="p-4 rounded-lg bg-white"
    >
      Item content
      {menuOpen && <ContextMenu />}
    </div>
  );
}
```

#### Pinch-to-Zoom
Built into Excalidraw, but can be enhanced:

```tsx
export function PinchZoom() {
  const [scale, setScale] = useState(1);
  const [distance, setDistance] = useState(0);

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const newDistance = Math.hypot(
        touch1.clientX - touch2.clientX,
        touch1.clientY - touch2.clientY
      );
      
      if (distance > 0) {
        const scaleFactor = newDistance / distance;
        setScale(scale * scaleFactor);
      }
      setDistance(newDistance);
    }
  };

  return (
    <div
      style={{ transform: `scale(${scale})` }}
      onTouchMove={handleTouchMove}
      className="transition-transform"
    >
      Zoomable content
    </div>
  );
}
```

---

## 5. Safe Areas (Notches & Home Indicators)

Handle device safe areas for notched phones and home indicators:

```css
/* Global safe area support */
body {
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
  padding-bottom: env(safe-area-inset-bottom);
  padding-top: env(safe-area-inset-top);
}

/* Fixed header with safe area */
.sticky-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  padding-top: env(safe-area-inset-top);
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
  z-index: 10;
}

/* Fixed bottom navigation with safe area */
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding-bottom: env(safe-area-inset-bottom);
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
  z-index: 10;
}
```

**React Component Example**:
```tsx
export function SafeAreaLayout() {
  return (
    <div className="flex flex-col min-h-screen"
      style={{
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {/* Header */}
      <header
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
        className="h-14 bg-white border-b"
      >
        {/* Header content */}
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {/* Content */}
      </main>

      {/* Bottom navigation */}
      <nav
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        className="h-14 bg-white border-t flex items-center"
      >
        {/* Nav items */}
      </nav>
    </div>
  );
}
```

---

## 6. Responsive Component Examples

### 6.1 Responsive Grid

```tsx
export function ResponsiveGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
      {items.map((item) => (
        <Card key={item.id}>{item.name}</Card>
      ))}
    </div>
  );
}

/* Mobile:  1 column */
/* Tablet:  2 columns */
/* Desktop: 3 columns */
```

### 6.2 Responsive Navigation

```tsx
export function ResponsiveNav() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      {/* Mobile hamburger */}
      <div className="md:hidden">
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          <Menu size={24} />
        </button>
      </div>

      {/* Mobile menu (overlay) */}
      {mobileMenuOpen && (
        <nav className="fixed inset-0 bg-white z-40 md:hidden p-4">
          {/* Mobile nav items */}
        </nav>
      )}

      {/* Desktop navigation */}
      <nav className="hidden md:flex gap-6">
        {/* Desktop nav items */}
      </nav>
    </>
  );
}
```

### 6.3 Responsive Form

```tsx
export function ResponsiveForm() {
  return (
    <form className="max-w-2xl mx-auto p-4 md:p-8 space-y-4 md:space-y-6">
      {/* Full width on mobile, 2-column on desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <FormGroup label="First Name">
          <Input />
        </FormGroup>
        <FormGroup label="Last Name">
          <Input />
        </FormGroup>
      </div>

      {/* Full width */}
      <FormGroup label="Email">
        <Input type="email" />
      </FormGroup>

      {/* Buttons stack on mobile */}
      <div className="flex flex-col md:flex-row gap-2 md:gap-4 md:justify-end">
        <Button variant="secondary" fullWidth className="md:w-auto">
          Cancel
        </Button>
        <Button variant="primary" fullWidth className="md:w-auto">
          Submit
        </Button>
      </div>
    </form>
  );
}
```

---

## 7. Performance Considerations

### Mobile Performance

1. **Lazy Loading Images**
```tsx
<img
  src="image.jpg"
  alt="Description"
  loading="lazy"
  className="w-full h-auto"
/>
```

2. **Virtualized Lists** (for large datasets)
```tsx
import { FixedSizeList } from 'react-window';

export function VirtualizedNotesList() {
  return (
    <FixedSizeList
      height={600}
      itemCount={notes.length}
      itemSize={88}
      width="100%"
    >
      {({ index, style }) => (
        <div style={style}>
          <NoteCard note={notes[index]} />
        </div>
      )}
    </FixedSizeList>
  );
}
```

3. **Responsive Images**
```tsx
<picture>
  <source media="(min-width: 1024px)" srcSet="large.jpg" />
  <source media="(min-width: 768px)" srcSet="medium.jpg" />
  <img src="small.jpg" alt="Description" className="w-full h-auto" />
</picture>
```

### Network Optimization

- Compress images for mobile
- Use WebP format with fallbacks
- Lazy load non-critical resources
- Implement service worker for offline
- Use skeleton screens for perceived performance

---

## 8. Testing Mobile Layouts

### Device Sizes to Test

```javascript
const TEST_DEVICES = [
  { name: 'iPhone SE', width: 320, height: 568 },
  { name: 'iPhone 12', width: 390, height: 844 },
  { name: 'iPhone 14 Pro Max', width: 430, height: 932 },
  { name: 'Samsung Galaxy S21', width: 360, height: 800 },
  { name: 'iPad (10th gen)', width: 768, height: 1024 },
  { name: 'iPad Pro 12.9"', width: 1024, height: 1366 },
  { name: 'Desktop 1080p', width: 1920, height: 1080 },
];
```

### Browser DevTools

Chrome DevTools mobile emulation:
- Press `F12` → Click device toggle icon
- Select device from list or enter custom dimensions
- Test touch interactions
- Check performance (throttle network)

### Testing Checklist

- [ ] All text readable without zooming
- [ ] Touch targets minimum 44×44px
- [ ] No horizontal scrolling needed
- [ ] Buttons reachable with one hand
- [ ] Images scale properly
- [ ] Forms work with mobile keyboard
- [ ] Navigation accessible
- [ ] Loading states visible
- [ ] Performs well on 3G/4G
- [ ] Safe areas respected (notches)

---

## 9. Accessibility on Mobile

### Mobile-Specific Accessibility

1. **Touch Keyboard Aware**
```tsx
<input
  type="email"
  inputMode="email"
  autoComplete="email"
  placeholder="user@example.com"
  className="h-11 px-3"
/>
```

2. **Focus Management**
```tsx
const inputRef = useRef<HTMLInputElement>(null);

const handleTap = () => {
  inputRef.current?.focus();
  // Keyboard will appear on mobile
};

return <input ref={inputRef} />;
```

3. **Screen Reader Labels**
```tsx
<button
  aria-label="Open navigation menu"
  className="h-11 w-11 md:hidden"
>
  <Menu size={24} />
</button>
```

### Mobile Testing

- Test with device keyboard
- Test with screen readers (iOS VoiceOver, Android TalkBack)
- Test with high contrast mode
- Test zoom functionality (up to 200%)
- Test with one hand operation

---

## 10. Dark Mode on Mobile

Ensure proper contrast and readability in dark mode on small screens:

```tsx
export function DarkModeAwareMobileComponent() {
  return (
    <div className="
      bg-white dark:bg-[#13151b]
      text-zinc-900 dark:text-zinc-100
      border border-zinc-200 dark:border-zinc-800
    ">
      {/* Content */}
    </div>
  );
}
```

### Dark Mode Colors by Breakpoint

- **Mobile**: Higher contrast needed due to bright outdoor use
- **Desktop**: Can use more subtle gradations

---

This mobile-first responsive design guide ensures LuminaLearn is accessible, performant, and usable across all devices from the smallest phones to large desktop monitors.
