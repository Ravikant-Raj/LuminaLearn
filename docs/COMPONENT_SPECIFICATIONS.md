# LuminaLearn Component Specifications

Complete specification for all reusable UI components in LuminaLearn, including props, states, behavior, accessibility guidelines, and code examples.

---

## 1. Layout Components

### 1.1 AppShell

Main layout wrapper providing consistent structure across all pages.

**Purpose**: Root layout container with header, sidebar, main content area, and footer.

**Props**:
```typescript
interface AppShellProps {
  variant?: 'default' | 'fullwidth'; // default: sidebar + content, fullwidth: no sidebar
  children: React.ReactNode;
  headerProps?: HeaderProps;
  sidebarProps?: SidebarProps;
  footerProps?: FooterProps;
}
```

**States**:
- **Default**: Normal sidebar visible
- **Mobile**: Sidebar collapsed to hamburger menu, overlay on content
- **Fullwidth**: No sidebar, content spans full width

**Responsive Behavior**:
- **Mobile (320px)**: Hamburger menu, overlay sidebar
- **Tablet (768px)**: Collapsible sidebar, touch-friendly
- **Desktop (1024px)**: Persistent sidebar

**Accessibility**:
- Use `<main role="main">` for content area
- Keyboard shortcut to toggle sidebar: `Alt+Shift+S`
- Skip-to-main link: `role="complementary"` for sidebar
- Landmark regions: `<header>`, `<nav>`, `<main>`, `<footer>`

**Example**:
```tsx
export function AppShellExample() {
  return (
    <AppShell>
      <main className="flex-1">
        {/* Main content */}
      </main>
    </AppShell>
  );
}
```

---

### 1.2 Sidebar

Navigation sidebar with collapsible menu items.

**Purpose**: Primary navigation for LuminaLearn sections.

**Props**:
```typescript
interface SidebarProps {
  isOpen?: boolean;
  onToggle?: (open: boolean) => void;
  items: SidebarItem[];
  collapsible?: boolean;
  width?: 'narrow' | 'standard'; // narrow: 60px, standard: 240px
}

interface SidebarItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  children?: SidebarItem[];
  badge?: React.ReactNode; // e.g., notification count
  isActive?: boolean;
}
```

**States**:
- **Expanded**: Full width (240px), labels visible
- **Collapsed**: Icon-only (60px), labels hidden
- **Active**: Highlighted current section with accent color
- **Hover**: Subtle background change

**Responsive Behavior**:
- **Mobile**: Hidden by default, overlay on content (z-30)
- **Tablet (768px)**: Collapsible toggle
- **Desktop (1024px)**: Always visible

**Accessibility**:
- `role="navigation"`
- Active item: `aria-current="page"`
- Keyboard navigation: Arrow keys to navigate items
- `Tab` focuses items, `Enter` or `Space` activates
- Skip link: "Skip to main content"

**Example**:
```tsx
export function SidebarExample() {
  const items: SidebarItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard size={20} />,
      href: '/dashboard',
      isActive: true,
    },
    {
      id: 'learning',
      label: 'Learning',
      icon: <BookOpen size={20} />,
      href: '/learning',
      children: [
        { id: 'subjects', label: 'Subjects', href: '/learning' },
        { id: 'favorites', label: 'Favorites', href: '/favorites' },
      ],
    },
  ];

  return <Sidebar items={items} />;
}
```

---

### 1.3 Header

Top navigation bar with branding, search, and user menu.

**Purpose**: Main header with app logo, search field, theme toggle, and user menu.

**Props**:
```typescript
interface HeaderProps {
  logo?: React.ReactNode;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  actions?: HeaderAction[];
  userMenu?: {
    name: string;
    avatar?: string;
    email?: string;
    items: MenuItemProps[];
  };
}

interface HeaderAction {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  badge?: number;
}
```

**States**:
- **Normal**: Full header with all elements
- **Sticky**: Header remains at top on scroll
- **Search Active**: Search expands on focus

**Responsive Behavior**:
- **Mobile (320px)**: Compact, search as icon (expand on tap)
- **Tablet (768px)**: Search visible, reduced spacing
- **Desktop (1024px)**: Full search bar

**Accessibility**:
- Logo links to home: `aria-label="LuminaLearn Home"`
- Search input: `role="search"`, `aria-label="Search notes and topics"`
- User menu button: `aria-haspopup="menu"`, `aria-expanded={open}`
- Theme toggle: `aria-label="Toggle dark mode"`

**Example**:
```tsx
export function HeaderExample() {
  return (
    <Header
      logo={<Logo />}
      searchPlaceholder="Search notes, subjects..."
      actions={[
        { icon: <Bell size={20} />, label: 'Notifications', onClick: () => {} },
        { icon: <Settings size={20} />, label: 'Settings', onClick: () => {} },
      ]}
      userMenu={{
        name: 'Sarah',
        avatar: 'https://...',
        items: [
          { label: 'Profile', onClick: () => {} },
          { label: 'Preferences', onClick: () => {} },
          { type: 'divider' },
          { label: 'Sign Out', onClick: () => {} },
        ],
      }}
    />
  );
}
```

---

### 1.4 Footer

Application footer with links and metadata.

**Purpose**: Footer with copyright, links, and additional information.

**Props**:
```typescript
interface FooterProps {
  columns?: FooterColumn[];
  copyright?: string;
  socialLinks?: SocialLink[];
}

interface FooterColumn {
  title: string;
  items: { label: string; href?: string }[];
}
```

**States**:
- **Default**: Full footer visible
- **Compact**: Mobile footer with condensed layout

**Responsive Behavior**:
- **Mobile (320px)**: Single column, stacked links
- **Tablet (768px)**: 2-column layout
- **Desktop (1024px)**: Multi-column layout

**Accessibility**:
- Link destinations clear: `aria-label` for external links
- Footer links skip mechanism if needed

**Example**:
```tsx
export function FooterExample() {
  return (
    <Footer
      columns={[
        {
          title: 'Product',
          items: [
            { label: 'Features', href: '/features' },
            { label: 'Pricing', href: '/pricing' },
          ],
        },
      ]}
      copyright="© 2024 LuminaLearn. All rights reserved."
    />
  );
}
```

---

## 2. Form Components

### 2.1 Input

Text input field for single-line text entry.

**Purpose**: Primary text input for forms.

**Props**:
```typescript
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
  variant?: 'default' | 'filled' | 'underline';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  required?: boolean;
}
```

**States**:
- **Default**: Normal appearance
- **Focused**: Border and ring highlight (indigo-500/40)
- **Filled**: Value entered
- **Error**: Red border, error message below
- **Disabled**: Reduced opacity (50%), no interaction
- **Hover**: Subtle border change

**Styling**:
```
Height: 40px (10 * 0.25rem)
Padding: 0.875rem horizontal
Border: 1px solid --border-subtle
Border Radius: 12px
Font Size: 0.875rem
```

**Accessibility**:
- `<label>` with `for="input-id"` required when label provided
- `aria-label` when no visual label
- Error messages linked: `aria-describedby="error-message"`
- Required indicator: `aria-required="true"` and `*` symbol
- Hint text: `aria-describedby="hint-text"`

**Example**:
```tsx
export function InputExample() {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue(val);
    if (val.length < 3) {
      setError('Must be at least 3 characters');
    } else {
      setError('');
    }
  };

  return (
    <Input
      label="Subject Name"
      placeholder="e.g., Mathematics"
      value={value}
      onChange={handleChange}
      error={error}
      hint="Choose a descriptive name"
      icon={<BookOpen size={18} />}
      required
    />
  );
}
```

---

### 2.2 Textarea

Multi-line text input field.

**Purpose**: Longer text entry (descriptions, notes preview).

**Props**:
```typescript
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  maxLength?: number;
  showCharCount?: boolean;
  resizable?: boolean;
  rows?: number;
  variant?: 'default' | 'filled';
}
```

**States**:
- **Default**: Normal appearance
- **Focused**: Border highlight, ring
- **Filled**: Value entered
- **Error**: Red border, error message
- **Disabled**: Reduced opacity (50%)
- **Resizable**: Resize handle visible (default: false for mobile)

**Styling**:
```
Min Height: 100px (5rem)
Padding: 0.625rem
Border: 1px solid --border-subtle
Border Radius: 12px
Font Size: 0.875rem
Font Family: Monospace for editor contexts
```

**Accessibility**:
- `<label>` required when label provided
- Character count: `aria-live="polite"` for updates
- Error messages linked via `aria-describedby`

**Example**:
```tsx
export function TextareaExample() {
  const [value, setValue] = useState('');

  return (
    <Textarea
      label="Topic Description"
      placeholder="Describe what this topic covers..."
      value={value}
      onChange={(e) => setValue(e.target.value)}
      maxLength={500}
      showCharCount
      rows={4}
      hint="Helps others understand the topic"
    />
  );
}
```

---

### 2.3 Select

Dropdown select field.

**Purpose**: Choose from predefined options.

**Props**:
```typescript
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: SelectOption[];
  placeholder?: string;
  variant?: 'default' | 'filled';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
  group?: string;
}
```

**States**:
- **Default**: Shows placeholder or selected value
- **Focused**: Border highlight, ring
- **Open**: Dropdown visible
- **Error**: Red border, error message
- **Disabled**: Reduced opacity (50%), no interaction

**Styling**:
```
Height: 40px
Padding: 0.75rem
Border: 1px solid --border-subtle
Border Radius: 12px
Font Size: 0.875rem
```

**Accessibility**:
- `<label>` with `for="select-id"`
- `aria-invalid="true"` when error state
- `aria-describedby` for error/hint messages
- Options properly labeled
- `optgroup` for grouped options

**Example**:
```tsx
export function SelectExample() {
  const [subject, setSubject] = useState('');

  const subjects = [
    { value: 'math', label: 'Mathematics' },
    { value: 'science', label: 'Science' },
    { value: 'history', label: 'History' },
  ];

  return (
    <Select
      label="Subject"
      placeholder="Choose a subject"
      options={subjects}
      value={subject}
      onChange={(e) => setSubject(e.target.value)}
    />
  );
}
```

---

### 2.4 Checkbox

Binary choice input (checked/unchecked).

**Purpose**: Toggle single option on/off.

**Props**:
```typescript
interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  variant?: 'default' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  indeterminate?: boolean;
}
```

**States**:
- **Unchecked**: Empty box
- **Checked**: Box with checkmark (indigo)
- **Indeterminate**: Dash indicator (for mixed states)
- **Hover**: Subtle background
- **Disabled**: Grayed out, 50% opacity
- **Error**: Red border or indicator

**Styling**:
```
Size: 20px × 20px (1.25rem)
Border: 2px solid --border-strong
Border Radius: 6px
Accent Color: --accent-primary (indigo-500)
```

**Accessibility**:
- `<label>` associated with checkbox via `for="id"`
- `aria-checked="true|false|mixed"`
- `aria-invalid="true"` for error state
- Keyboard: `Space` to toggle
- Focus visible on checkbox

**Example**:
```tsx
export function CheckboxExample() {
  const [accepted, setAccepted] = useState(false);

  return (
    <label className="flex items-center gap-2">
      <Checkbox
        checked={accepted}
        onChange={(e) => setAccepted(e.target.checked)}
      />
      <span>I agree to the terms</span>
    </label>
  );
}
```

---

### 2.5 Radio

Mutually exclusive option selection.

**Purpose**: Choose one option from a set.

**Props**:
```typescript
interface RadioProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  value: string | number;
  name: string;
  error?: string;
  size?: 'sm' | 'md' | 'lg';
}

interface RadioGroupProps {
  label?: string;
  options: RadioOption[];
  value: string | number;
  onChange: (value: string | number) => void;
  error?: string;
  hint?: string;
}

interface RadioOption {
  value: string | number;
  label: string;
  disabled?: boolean;
  hint?: string;
}
```

**States**:
- **Unselected**: Empty circle
- **Selected**: Circle with filled center (indigo)
- **Hover**: Subtle background
- **Disabled**: Grayed out (50% opacity)
- **Error**: Red indicator

**Styling**:
```
Size: 20px × 20px (1.25rem)
Border: 2px solid --border-strong
Border Radius: 50%
Accent Color: --accent-primary
```

**Accessibility**:
- `role="radio"`, `aria-checked="true|false"`
- Grouped with `role="radiogroup"`
- Keyboard navigation: Arrow keys to switch selection
- `Space` or `Enter` to select
- Label associated with each option

**Example**:
```tsx
export function RadioGroupExample() {
  const [difficulty, setDifficulty] = useState('intermediate');

  return (
    <RadioGroup
      label="Difficulty Level"
      options={[
        { value: 'beginner', label: 'Beginner' },
        { value: 'intermediate', label: 'Intermediate' },
        { value: 'advanced', label: 'Advanced' },
      ]}
      value={difficulty}
      onChange={setDifficulty}
    />
  );
}
```

---

### 2.6 Button

Primary action trigger.

**Purpose**: User actions and form submission.

**Props**:
```typescript
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  children: React.ReactNode;
}
```

**Variants**:
- **Primary**: Indigo background, white text, shadow (main actions)
- **Secondary**: Gray background (secondary actions)
- **Outline**: Border only, transparent background (alternative actions)
- **Ghost**: Transparent, no border (tertiary actions)
- **Danger**: Red background (destructive actions)

**Sizes**:
```
sm:   Height 32px, padding 12px, text-xs, radius 8px
md:   Height 36px, padding 16px, text-sm, radius 12px (default)
lg:   Height 44px, padding 20px, text-sm, radius 12px
icon: Height 36px, width 36px, centered icon
```

**States**:
- **Default**: Normal appearance
- **Hover**: Enhanced shadow, slight color change
- **Active**: Pressed appearance
- **Focus**: Ring highlight (indigo-500/70, 2px)
- **Disabled**: 50% opacity, no interaction
- **Loading**: Spinner animation, disabled state

**Accessibility**:
- `aria-disabled="true"` for disabled state
- `aria-busy="true"` during loading
- `aria-label` for icon-only buttons
- Keyboard: `Enter` or `Space` to activate
- Focus visible outline

**Example**:
```tsx
export function ButtonExample() {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await submitForm();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex gap-2">
      <Button variant="primary" size="md" onClick={handleClick} loading={loading}>
        Save Changes
      </Button>
      <Button variant="secondary" size="md">
        Cancel
      </Button>
      <Button variant="danger" size="md">
        Delete
      </Button>
    </div>
  );
}
```

---

### 2.7 FormGroup

Wrapper for form fields with consistent spacing and labels.

**Purpose**: Organize form fields with consistent styling and spacing.

**Props**:
```typescript
interface FormGroupProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
  layout?: 'vertical' | 'horizontal';
}
```

**States**:
- **Normal**: Vertical label above input
- **Horizontal**: Label left of input (desktop only)
- **Error**: Red label/border, error message below
- **Required**: Asterisk indicator after label

**Spacing**:
```
Label to input: 8px
Input to hint: 4px
Hint to error: 0px (error replaces hint)
```

**Accessibility**:
- Label properly associated with input
- Error messages linked via `aria-describedby`
- Required indicator marked with `aria-required="true"`

**Example**:
```tsx
export function FormGroupExample() {
  return (
    <FormGroup
      label="Email Address"
      error={emailError}
      hint="We'll never share your email"
      required
    >
      <Input
        type="email"
        placeholder="you@example.com"
        onChange={handleEmailChange}
      />
    </FormGroup>
  );
}
```

---

## 3. Data Display Components

### 3.1 Table

Structured data display in rows and columns.

**Purpose**: Display tabular data (notes list, learning progress).

**Props**:
```typescript
interface TableProps {
  columns: Column[];
  rows: Row[];
  sortable?: boolean;
  filterable?: boolean;
  striped?: boolean;
  hoverable?: boolean;
  compact?: boolean;
  onRowClick?: (row: Row) => void;
  selectable?: boolean;
  selectedRows?: string[];
  onSelectionChange?: (ids: string[]) => void;
  pagination?: PaginationProps;
}

interface Column {
  id: string;
  header: string;
  width?: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  render?: (value: any, row: Row) => React.ReactNode;
}

interface Row {
  id: string;
  [key: string]: any;
}
```

**States**:
- **Default**: Rows displayed, alternating backgrounds (striped)
- **Hover**: Row background highlight on hover
- **Selected**: Checkbox checked, row highlighted
- **Sorted**: Sort indicator (arrow) in header
- **Empty**: Message displayed when no rows

**Responsive Behavior**:
- **Mobile (320px)**: Single column layout (card view)
- **Tablet (768px)**: 2-3 column abbreviated table
- **Desktop (1024px)**: Full table with all columns

**Accessibility**:
- Table has `<caption>` or `aria-label`
- Headers: `<th scope="col">`
- Row headers if applicable
- Sortable columns: `aria-sort="ascending|descending|none"`
- Selectable rows: Checkboxes with `aria-label`
- Keyboard: Arrow keys to navigate, `Space` to select

**Example**:
```tsx
export function TableExample() {
  const columns: Column[] = [
    { id: 'name', header: 'Note Title', sortable: true },
    { id: 'subject', header: 'Subject' },
    { id: 'created', header: 'Created', align: 'right' },
    {
      id: 'actions',
      header: 'Actions',
      render: (_, row) => (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost">Edit</Button>
          <Button size="sm" variant="ghost">Delete</Button>
        </div>
      ),
    },
  ];

  const rows: Row[] = [
    { id: '1', name: 'Algebra Basics', subject: 'Math', created: '2024-01-15' },
    { id: '2', name: 'Photosynthesis', subject: 'Biology', created: '2024-01-14' },
  ];

  return (
    <Table
      columns={columns}
      rows={rows}
      striped
      hoverable
      selectable
    />
  );
}
```

---

### 3.2 Card

Contained content container.

**Purpose**: Group related information (note preview, subject card, topic card).

**Props**:
```typescript
interface CardProps {
  title?: string;
  subtitle?: string;
  image?: string;
  footer?: React.ReactNode;
  hover?: 'lift' | 'shadow' | 'none';
  onClick?: () => void;
  selected?: boolean;
  className?: string;
  children: React.ReactNode;
}
```

**States**:
- **Default**: Static card with subtle shadow
- **Hover**: Enhanced shadow, slight lift (if hover prop set)
- **Selected**: Border highlight, checkmark indicator
- **Clickable**: Cursor pointer, hover effect
- **Disabled**: Reduced opacity (50%)

**Styling**:
```
Padding: 16px (1rem)
Border: 1px solid --border-subtle
Border Radius: 16px
Background: --bg-surface
Shadow: shadow-xs (default), shadow-md (hover)
```

**Responsive Behavior**:
- **Mobile (320px)**: Full width, stacked vertically
- **Tablet (768px)**: 2-column grid
- **Desktop (1024px)**: 3+ column grid

**Accessibility**:
- If clickable: `role="button"`, `aria-pressed="true|false"`
- If selectable: Checkbox with proper labeling
- Keyboard: `Enter` or `Space` to activate
- Focus outline visible

**Example**:
```tsx
export function CardExample() {
  return (
    <Card
      title="Calculus Notes"
      subtitle="Integration Techniques"
      hover="lift"
      onClick={() => navigate('/notes/123')}
    >
      <p>Key concepts covered in this study session...</p>
      <div className="flex justify-between items-center mt-4">
        <Badge variant="indigo">Advanced</Badge>
        <span className="text-sm text-zinc-500">12 min read</span>
      </div>
    </Card>
  );
}
```

---

### 3.3 Badge

Small label or status indicator.

**Purpose**: Tag, status, or category indicator.

**Props**:
```typescript
interface BadgeProps {
  variant?: 'default' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'blue';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  children: React.ReactNode;
  removable?: boolean;
  onRemove?: () => void;
}
```

**Variants & Colors**:
- **default**: Zinc (neutral)
- **indigo**: Primary accent
- **emerald**: Success/positive
- **amber**: Warning
- **rose**: Error/danger
- **blue**: Info

**Sizes**:
```
sm: Height 20px, padding 4px 8px, text-xs
md: Height 24px, padding 6px 12px, text-sm (default)
lg: Height 28px, padding 8px 14px, text-sm
```

**States**:
- **Default**: Solid background with text
- **Hover** (if removable): Enhanced visibility, X button
- **Removed**: Fade out animation

**Styling**:
```
Border Radius: 9999px (pill shape)
Font Weight: 500
```

**Accessibility**:
- If removable: Button with `aria-label="Remove [badge text]"`
- Semantic meaning conveyed by color AND text, not just color
- Sufficient contrast between background and text

**Example**:
```tsx
export function BadgeExample() {
  const [tags, setTags] = useState(['mathematics', 'algebra']);

  return (
    <div className="flex gap-2 flex-wrap">
      {tags.map((tag) => (
        <Badge
          key={tag}
          variant="indigo"
          removable
          onRemove={() => setTags(tags.filter((t) => t !== tag))}
        >
          {tag}
        </Badge>
      ))}
    </div>
  );
}
```

---

### 3.4 Progress

Visual representation of progress (0-100%).

**Purpose**: Show completion status (learning progress, upload).

**Props**:
```typescript
interface ProgressProps {
  value: number; // 0-100
  variant?: 'default' | 'success' | 'warning' | 'error';
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  animated?: boolean;
  striped?: boolean;
}
```

**States**:
- **Default**: Gray background, indigo fill
- **Success**: Green fill (100% complete)
- **Warning**: Amber fill (75-99%)
- **Error**: Red fill (incomplete/failed)
- **Animated**: Fill animates during load
- **Striped**: Diagonal stripes pattern

**Styling**:
```
Height: 8px (sm), 12px (md), 16px (lg)
Border Radius: 9999px
Background: --bg-muted
Fill Color: --accent-primary
```

**Accessibility**:
- `role="progressbar"`
- `aria-valuenow`, `aria-valuemin`, `aria-valuemax`
- Label: `aria-label` or `aria-labelledby`
- For indeterminate progress: `aria-busy="true"`

**Example**:
```tsx
export function ProgressExample() {
  const [progress, setProgress] = useState(65);

  return (
    <div className="space-y-4">
      <Progress value={progress} showLabel variant="default" />
      <Progress value={100} variant="success" />
      <Progress value={45} variant="warning" />
      <div className="flex gap-2">
        <Progress value={progress} size="lg" animated />
        <span className="text-sm font-medium">{progress}%</span>
      </div>
    </div>
  );
}
```

---

### 3.5 List

Organized collection of items.

**Purpose**: Display sequential or grouped items (notes, resources).

**Props**:
```typescript
interface ListProps {
  items: ListItem[];
  variant?: 'ordered' | 'unordered' | 'unstyled';
  size?: 'compact' | 'normal' | 'loose';
  dividers?: boolean;
  onClick?: (item: ListItem) => void;
}

interface ListItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  children?: ListItem[];
  selected?: boolean;
}
```

**States**:
- **Default**: Items displayed in list
- **Selected**: Current item highlighted
- **Hover**: Subtle background highlight
- **Expanded** (nested): Child items visible
- **Collapsed** (nested): Child items hidden

**Styling**:
```
Padding between items: 8-16px (compact, normal, loose)
Icon size: 20px
Border bottom: Optional dividers
```

**Responsive Behavior**:
- **Mobile (320px)**: Full width, touch-friendly (44px+ height)
- **Desktop (1024px)**: Normal spacing

**Accessibility**:
- `role="list"` for unordered lists
- `role="listbox"` for selectable lists
- Items have `role="listitem"` or `role="option"`
- Keyboard: Arrow keys to navigate
- `Enter` or `Space` to select/activate

**Example**:
```tsx
export function ListExample() {
  const items: ListItem[] = [
    {
      id: '1',
      label: 'Linear Algebra',
      icon: <BookOpen size={20} />,
      badge: <Badge>5 topics</Badge>,
    },
    {
      id: '2',
      label: 'Calculus',
      icon: <BookOpen size={20} />,
      badge: <Badge>8 topics</Badge>,
      children: [
        { id: '2.1', label: 'Limits' },
        { id: '2.2', label: 'Derivatives' },
      ],
    },
  ];

  return <List items={items} dividers />;
}
```

---

### 3.6 Tree

Hierarchical data display with nested expansion.

**Purpose**: Complex topic hierarchies, file browser.

**Props**:
```typescript
interface TreeProps {
  items: TreeItem[];
  defaultExpanded?: string[];
  onExpand?: (id: string) => void;
  onSelect?: (id: string) => void;
  selectedId?: string;
  iconComponent?: React.ReactNode;
}

interface TreeItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  children?: TreeItem[];
  disabled?: boolean;
  badge?: React.ReactNode;
}
```

**States**:
- **Expanded**: Children visible, chevron pointing down
- **Collapsed**: Children hidden, chevron pointing right
- **Selected**: Item highlighted
- **Hover**: Subtle background
- **Disabled**: Grayed out, no interaction

**Styling**:
```
Indent per level: 16px or 24px
Item height: 32px (compact) or 40px (normal)
Icon size: 18px or 20px
```

**Keyboard Navigation**:
- `Arrow Right`: Expand collapsed item
- `Arrow Left`: Collapse expanded item
- `Arrow Down/Up`: Navigate items
- `Enter`: Select item
- `Space`: Toggle expansion

**Accessibility**:
- `role="tree"` or `role="treeitem"`
- `aria-expanded="true|false"`
- `aria-selected="true|false"`
- Proper nesting semantics

**Example**:
```tsx
export function TreeExample() {
  const items: TreeItem[] = [
    {
      id: 'math',
      label: 'Mathematics',
      icon: <FolderOpen size={18} />,
      children: [
        {
          id: 'algebra',
          label: 'Algebra',
          children: [
            { id: 'linear', label: 'Linear Equations' },
            { id: 'poly', label: 'Polynomials' },
          ],
        },
        { id: 'geometry', label: 'Geometry' },
      ],
    },
  ];

  return <Tree items={items} />;
}
```

---

## 4. Feedback Components

### 4.1 Modal

Overlay dialog for focused user interactions.

**Purpose**: Confirm actions, collect input, display information.

**Props**:
```typescript
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'default' | 'danger';
  closeButton?: boolean;
  backdrop?: 'dark' | 'light' | 'blur';
  onBackdropClick?: () => void;
}
```

**States**:
- **Hidden**: Not rendered
- **Open**: Modal displayed with overlay
- **Closed**: Animation out, then unmounted

**Sizes**:
```
sm:  Max width 384px (24rem)
md:  Max width 448px (28rem) — default
lg:  Max width 512px (32rem)
xl:  Max width 640px (40rem)
```

**Styling**:
```
Padding: 24px (1.5rem)
Border Radius: 16px
Background: --bg-surface
Shadow: shadow-2xl
Backdrop: Dark overlay with blur
```

**Responsive Behavior**:
- **Mobile (320px)**: Full screen height, full width with padding
- **Tablet (768px)**: Auto width, centered
- **Desktop (1024px)**: Auto width, centered

**Accessibility**:
- `role="dialog"`, `aria-labelledby`, `aria-describedby`
- Focus trap: Focus remains in modal
- `Escape` key closes modal
- Close button: `aria-label="Close"`
- Landmark: `role="alertdialog"` for confirmations

**Example**:
```tsx
export function ModalExample() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Open Modal</Button>
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Delete Note"
        description="This action cannot be undone."
        variant="danger"
        footer={
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => { /* delete */ setIsOpen(false); }}>
              Delete
            </Button>
          </div>
        }
      >
        <p>Are you sure you want to delete this note?</p>
      </Modal>
    </>
  );
}
```

---

### 4.2 Toast

Temporary notification message.

**Purpose**: Brief feedback messages (success, error, info).

**Props**:
```typescript
interface ToastProps {
  id: string;
  message: string;
  type?: 'success' | 'error' | 'info' | 'warning';
  duration?: number; // milliseconds, 0 = persistent
  action?: {
    label: string;
    onClick: () => void;
  };
  onClose: (id: string) => void;
}

interface ToastContainerProps {
  toasts: ToastProps[];
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  maxToasts?: number;
}
```

**States**:
- **Entering**: Slide in animation
- **Visible**: Static display
- **Exiting**: Slide out animation (auto-dismiss or manual)

**Styling**:
```
Padding: 12px 16px
Border Radius: 8px
Font Size: 0.875rem
Width: Auto (max 400px)
```

**Type Colors**:
- **success**: Emerald background, white text
- **error**: Rose background, white text
- **info**: Blue background, white text
- **warning**: Amber background, dark text

**Responsive Behavior**:
- **Mobile (320px)**: Bottom of screen, full width with margins
- **Desktop (1024px)**: Corner positioned, auto width

**Accessibility**:
- `role="alert"` or `role="status"`
- `aria-live="polite"` for non-interrupting toasts
- `aria-live="assertive"` for important alerts
- Dismissible: Escape key or close button
- Clear action buttons with labels

**Example**:
```tsx
export function ToastExample() {
  const [toasts, setToasts] = useState<ToastProps[]>([]);

  const addToast = (message: string, type: 'success' | 'error' | 'info') => {
    const id = Date.now().toString();
    setToasts([...toasts, { id, message, type, duration: 3000 }]);
    setTimeout(() => removeToast(id), 3000);
  };

  const removeToast = (id: string) => {
    setToasts(toasts.filter((t) => t.id !== id));
  };

  return (
    <>
      <Button onClick={() => addToast('Note saved!', 'success')}>
        Show Success Toast
      </Button>
      <ToastContainer
        toasts={toasts.map((t) => ({ ...t, onClose: removeToast }))}
        position="bottom-right"
      />
    </>
  );
}
```

---

### 4.3 Alert

Prominent message box for important information.

**Purpose**: Warnings, errors, or important notices that don't require action.

**Props**:
```typescript
interface AlertProps {
  type?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  message: string;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
  dismissible?: boolean;
  onDismiss?: () => void;
  className?: string;
}
```

**States**:
- **Visible**: Alert displayed
- **Dismissed**: Alert hidden
- **With Action**: Button visible next to message

**Styling**:
```
Padding: 16px
Border: 1px solid (type-specific)
Border Radius: 8px
Background: Light variant of type color
Text: Dark variant of type color
Icon: 20px
```

**Type Colors & Icons**:
- **info**: Blue border/background, Info icon
- **success**: Emerald border/background, Check icon
- **warning**: Amber border/background, AlertTriangle icon
- **error**: Rose border/background, AlertCircle icon

**Accessibility**:
- `role="alert"` for important alerts
- `role="status"` for informational alerts
- Icon has `aria-hidden="true"` (decorative)
- Title and message properly structured
- Action button keyboard accessible

**Example**:
```tsx
export function AlertExample() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <Alert
      type="warning"
      title="Autosave Disabled"
      message="Your changes are not being automatically saved. Click below to enable."
      icon={<AlertTriangle size={20} />}
      action={{
        label: 'Enable Autosave',
        onClick: () => { /* enable */ },
      }}
      dismissible
      onDismiss={() => setDismissed(true)}
    />
  );
}
```

---

### 4.4 Loading (Spinner)

Indeterminate loading indicator.

**Purpose**: Show ongoing async operations.

**Props**:
```typescript
interface LoadingProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'spinner' | 'dots' | 'bar';
  color?: 'primary' | 'secondary' | 'white';
  label?: string;
  fullScreen?: boolean;
}
```

**Variants**:
- **spinner**: Rotating circle (default, general loading)
- **dots**: Animated dots (small, inline)
- **bar**: Horizontal progress bar (page-level loading)

**Sizes**:
```
sm: 24px
md: 40px (default)
lg: 64px
```

**Styling** (Spinner):
```
Width/Height: Size-dependent
Border: 3px
Color: --accent-primary
Animation: 1s rotation, ease-in-out
```

**Accessibility**:
- `role="status"` or `aria-busy="true"` on parent
- `aria-label` describing what's loading
- If fullscreen: Focus moved to loading indicator
- `aria-live="polite"` for status updates

**Example**:
```tsx
export function LoadingExample() {
  return (
    <div className="space-y-6">
      <Loading size="md" label="Loading notes..." />
      <Loading size="lg" variant="dots" />
      <Loading size="sm" variant="bar" />
      <Loading size="lg" fullScreen label="Saving..." />
    </div>
  );
}
```

---

### 4.5 Skeleton

Content placeholder while data loads.

**Purpose**: Progressive enhancement, reduce perceived load time.

**Props**:
```typescript
interface SkeletonProps {
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string;
  height?: string;
  count?: number;
  animation?: 'pulse' | 'wave' | 'none';
}
```

**Variants**:
- **text**: Rounded rectangle (line of text)
- **circular**: Perfect circle (avatar)
- **rectangular**: Square/rectangle (images, cards)

**Styling**:
```
Background: --bg-muted
Animation: Fade in/out (pulse) or gradient wave (wave)
Duration: 1.5s
```

**Responsive Behavior**:
- Adapts to container width
- Mobile: Full-width skeletons
- Desktop: Sized appropriately

**Accessibility**:
- `role="status"`, `aria-label="Loading..."`
- `aria-busy="true"` during load
- Replaced with actual content when ready
- No alt text (decorative)

**Example**:
```tsx
export function SkeletonExample() {
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Note[]>([]);

  useEffect(() => {
    fetchNotes().then((data) => {
      setNotes(data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-4">
      {loading ? (
        <>
          <Skeleton variant="text" height="24px" />
          <Skeleton variant="rectangular" height="200px" />
          <Skeleton variant="text" height="20px" width="80%" />
        </>
      ) : (
        notes.map((note) => <NoteCard key={note.id} note={note} />)
      )}
    </div>
  );
}
```

---

## 5. Navigation Components

### 5.1 Breadcrumb

Navigation path indicator.

**Purpose**: Show current location in hierarchy.

**Props**:
```typescript
interface BreadcrumbProps {
  items: BreadcrumbItem[];
  separator?: React.ReactNode;
  truncate?: boolean;
}

interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: React.ReactNode;
}
```

**States**:
- **Normal**: All items visible
- **Hover**: Current item or link highlighted
- **Active**: Last item (current page) plain text
- **Truncated**: Middle items replaced with ellipsis (mobile)

**Styling**:
```
Separator: "/" or ">"
Font Size: 0.875rem
Color: --text-secondary
```

**Responsive Behavior**:
- **Mobile (320px)**: Show only last 2-3 items
- **Desktop (1024px)**: Show full path

**Accessibility**:
- `role="navigation"`, `aria-label="Breadcrumb"`
- Last item (current): `aria-current="page"`
- Links: Proper `href` or `onClick` handlers

**Example**:
```tsx
export function BreadcrumbExample() {
  return (
    <Breadcrumb
      items={[
        { label: 'Learning', href: '/learning' },
        { label: 'Mathematics', href: '/learning/math' },
        { label: 'Algebra', href: '/learning/math/algebra' },
        { label: 'Linear Equations' },
      ]}
    />
  );
}
```

---

### 5.2 Tabs

Switching between related content panels.

**Purpose**: Organize content into switchable panels.

**Props**:
```typescript
interface TabsProps {
  tabs: TabItem[];
  active?: string;
  onChange?: (id: string) => void;
  variant?: 'default' | 'minimal' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  badge?: React.ReactNode;
  content?: React.ReactNode;
}
```

**Variants**:
- **default**: Background fill on active tab
- **minimal**: Underline on active tab
- **outline**: Border around all tabs

**States**:
- **Active**: Highlighted, content visible
- **Inactive**: Normal appearance, content hidden
- **Hover**: Subtle highlight
- **Disabled**: Grayed out, no interaction

**Styling**:
```
Padding: 8px 16px
Gap between tabs: 8px (default), 0px (outline)
Border/underline: 2px
Transition: 200ms ease-out
```

**Keyboard Navigation**:
- `Arrow Right/Left`: Navigate tabs
- `Home/End`: First/last tab
- `Enter` or `Space`: Activate tab (if not auto-switching)

**Accessibility**:
- `role="tablist"`, `role="tab"`, `role="tabpanel"`
- Active tab: `aria-selected="true"`, `tabindex="0"`
- Inactive tabs: `aria-selected="false"`, `tabindex="-1"`
- Panel: `aria-labelledby` to its tab

**Example**:
```tsx
export function TabsExample() {
  const [active, setActive] = useState('notes');

  return (
    <Tabs
      tabs={[
        {
          id: 'notes',
          label: 'Notes',
          icon: <FileText size={18} />,
          content: <NotesPanel />,
        },
        {
          id: 'drawings',
          label: 'Drawings',
          icon: <Palette size={18} />,
          content: <DrawingsPanel />,
        },
        {
          id: 'resources',
          label: 'Resources',
          icon: <Link size={18} />,
          content: <ResourcesPanel />,
        },
      ]}
      active={active}
      onChange={setActive}
    />
  );
}
```

---

### 5.3 Pagination

Navigation for large datasets split across pages.

**Purpose**: Navigate large data sets (notes list, search results).

**Props**:
```typescript
interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
  variant?: 'default' | 'minimal';
  showFirstLast?: boolean;
  size?: 'sm' | 'md' | 'lg';
}
```

**States**:
- **Normal**: All buttons enabled
- **First Page**: Previous/First disabled
- **Last Page**: Next/Last disabled
- **Hover**: Button highlight
- **Active**: Current page number highlighted

**Styling**:
```
Button height: 36px (md)
Button width: 36px (numbers)
Border Radius: 8px
Gap: 4px
```

**Responsive Behavior**:
- **Mobile (320px)**: Show current page only, left/right arrows
- **Tablet (768px)**: Show page numbers around current
- **Desktop (1024px)**: Show all page numbers

**Accessibility**:
- `nav` with `aria-label="Pagination"`
- Buttons: `aria-label` describing destination
- Current page: `aria-current="page"`
- Disabled buttons: `aria-disabled="true"`

**Example**:
```tsx
export function PaginationExample() {
  const [page, setPage] = useState(1);
  const totalPages = 10;

  return (
    <div className="space-y-4">
      <NotesList page={page} />
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
        showFirstLast
      />
    </div>
  );
}
```

---

### 5.4 Menu

Dropdown or context menu for actions.

**Purpose**: Trigger multiple related actions.

**Props**:
```typescript
interface MenuProps {
  trigger: React.ReactNode;
  items: MenuItem[];
  variant?: 'dropdown' | 'context';
  align?: 'left' | 'center' | 'right';
  offset?: number;
  onClose?: () => void;
}

interface MenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  divider?: boolean;
  submenu?: MenuItem[];
  badge?: React.ReactNode;
}
```

**States**:
- **Closed**: Menu hidden, trigger visible
- **Open**: Menu displayed, items visible
- **Hover**: Item background highlight
- **Active/Selected**: Current action highlighted
- **Disabled**: Grayed out, no interaction

**Styling**:
```
Item height: 36px
Item padding: 8px 12px
Border Radius: 6px
Shadow: shadow-lg
Background: --bg-surface
Animation: Fade in (100ms)
```

**Keyboard Navigation**:
- `Arrow Down/Up`: Navigate items
- `Enter` or `Space`: Execute action
- `Escape`: Close menu
- `Right Arrow`: Open submenu (if exists)
- `Left Arrow`: Close submenu

**Accessibility**:
- `role="menu"`, `role="menuitem"`
- Disabled items: `aria-disabled="true"`
- Trigger button: `aria-haspopup="menu"`, `aria-expanded="true|false"`
- Focus management on open/close

**Example**:
```tsx
export function MenuExample() {
  return (
    <Menu
      trigger={<Button variant="ghost" icon={<MoreVertical size={20} />} />}
      items={[
        { id: 'edit', label: 'Edit', icon: <Edit size={18} />, onClick: () => {} },
        { id: 'duplicate', label: 'Duplicate', icon: <Copy size={18} />, onClick: () => {} },
        { id: 'divider', divider: true },
        { id: 'delete', label: 'Delete', icon: <Trash2 size={18} />, onClick: () => {} },
      ]}
    />
  );
}
```

---

## 6. Rich Editor & Collaboration Components

### 6.1 TiptapEditor

Rich text editor with Notion-style formatting.

**Purpose**: Create and edit formatted notes with advanced features.

**Props**:
```typescript
interface TiptapEditorProps {
  value: string; // JSON or HTML
  onChange: (value: string) => void;
  placeholder?: string;
  readOnly?: boolean;
  fullHeight?: boolean;
  toolbar?: ToolbarProps;
  onSave?: () => void;
  collaborators?: Collaborator[];
}

interface Collaborator {
  id: string;
  name: string;
  avatar?: string;
  color: string;
  isEditing?: boolean;
}
```

**Features**:
- Text formatting: Bold, italic, underline, strikethrough
- Headings: H1, H2, H3
- Lists: Bullet, ordered, task lists
- Code blocks with syntax highlighting
- Images with upload support
- Tables with cell editing
- Links with metadata
- Embeds (YouTube, Figma, etc.)
- Collaborative cursors (names + colors)

**States**:
- **Editable**: Full editor functionality
- **ReadOnly**: View only, no editing
- **Focused**: Toolbar visible, cursor blinking
- **Collaborators**: Other users' cursors visible
- **Saving**: Auto-save indicator

**Styling**:
```css
.tiptap-editor {
  outline: none;
  min-height: 420px;
  line-height: 1.7;
  font-size: 0.975rem;
}
```

**Keyboard Shortcuts**:
```
Ctrl+B: Bold
Ctrl+I: Italic
Ctrl+U: Underline
Ctrl+Alt+C: Code block
Ctrl+Shift+8: Bullet list
Ctrl+Shift+7: Ordered list
Ctrl+Shift+T: Task list
#: H1, ##: H2, ###: H3
**: Bold (markdown)
*: Italic (markdown)
---: Horizontal rule
```

**Accessibility**:
- Editor has `role="textbox"`, `contenteditable="true"`
- Toolbar buttons keyboard accessible
- Text formatting visible (not just color)
- Proper semantic HTML output
- Screen reader support for formatting

**Example**:
```tsx
export function TiptapEditorExample() {
  const [content, setContent] = useState('');

  return (
    <TiptapEditor
      value={content}
      onChange={setContent}
      placeholder="Start typing..."
      toolbar={{ enabled: true }}
    />
  );
}
```

---

### 6.2 Toolbar

Action bar for editor and tools.

**Purpose**: Quick access to formatting and actions.

**Props**:
```typescript
interface ToolbarProps {
  groups: ToolbarGroup[];
  variant?: 'default' | 'floating' | 'sticky';
  position?: 'top' | 'bottom' | 'inline';
  size?: 'sm' | 'md' | 'lg';
}

interface ToolbarGroup {
  id: string;
  items: ToolbarItem[];
  divider?: boolean;
}

interface ToolbarItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  dropdown?: DropdownOption[];
  shortcut?: string;
}
```

**States**:
- **Normal**: Static toolbar
- **Floating**: Appears on text selection
- **Sticky**: Remains at top on scroll
- **Collapsed**: Grouped in menu
- **Button Active**: Highlighting current state

**Responsive Behavior**:
- **Mobile (320px)**: Horizontal scroll, essential items only
- **Desktop (1024px)**: Full toolbar visible

**Accessibility**:
- `role="toolbar"`
- Buttons: `aria-pressed="true|false"` (toggles)
- Tooltip: `aria-label` or `title`
- Keyboard navigation: `Tab` between groups, Arrow keys within group
- Shortcuts displayed in tooltips

**Example**:
```tsx
export function ToolbarExample() {
  return (
    <Toolbar
      groups={[
        {
          id: 'text',
          items: [
            { id: 'bold', label: 'Bold', icon: <Bold size={18} />, onClick: () => {}, shortcut: 'Ctrl+B' },
            { id: 'italic', label: 'Italic', icon: <Italic size={18} />, onClick: () => {}, shortcut: 'Ctrl+I' },
            { id: 'underline', label: 'Underline', icon: <Underline size={18} />, onClick: () => {}, shortcut: 'Ctrl+U' },
          ],
        },
        {
          id: 'blocks',
          items: [
            { id: 'h1', label: 'Heading 1', icon: <Heading1 size={18} />, onClick: () => {} },
            { id: 'list', label: 'Bullet List', icon: <List size={18} />, onClick: () => {} },
          ],
        },
      ]}
    />
  );
}
```

---

### 6.3 CodeBlock

Syntax-highlighted code display/editor.

**Purpose**: Display and edit code with syntax highlighting.

**Props**:
```typescript
interface CodeBlockProps {
  code: string;
  language?: string;
  editable?: boolean;
  onChange?: (code: string) => void;
  showLineNumbers?: boolean;
  showCopyButton?: boolean;
  theme?: 'dark' | 'light';
  height?: string;
}
```

**Languages Supported**:
JavaScript, TypeScript, Python, Java, C++, SQL, HTML, CSS, JSON, YAML, Markdown, etc.

**States**:
- **Display**: Read-only, copy button visible
- **Edit**: Text editable, changes tracked
- **Hover**: Copy button highlighted

**Styling**:
```
Background: #141720 (dark theme)
Text color: #e4e4e7
Font family: Monospace
Font size: 0.86rem
Line height: 1.55
Padding: 1rem
Border Radius: 12px
```

**Features**:
- Syntax highlighting (via lowlight/highlight.js)
- Line numbers (optional)
- Copy-to-clipboard button
- Language selector/indicator
- Word wrap toggle
- Zoom controls

**Accessibility**:
- Code is actual text (not image)
- Proper semantic HTML (`<pre>`, `<code>`)
- Copy button: Clear label
- Language selector: Semantic `<select>`
- Screen reader: Announces language and line numbers

**Example**:
```tsx
export function CodeBlockExample() {
  const [code, setCode] = useState(`function hello() {\n  console.log('Hello, world!');\n}`);

  return (
    <CodeBlock
      code={code}
      language="javascript"
      editable
      onChange={setCode}
      showLineNumbers
      showCopyButton
    />
  );
}
```

---

### 6.4 CommentThread

Inline comments and discussion.

**Purpose**: Collaborative discussion within content.

**Props**:
```typescript
interface CommentThreadProps {
  comments: Comment[];
  onAddComment: (text: string, parentId?: string) => void;
  currentUser: User;
  readOnly?: boolean;
  onResolve?: (threadId: string) => void;
  resolved?: boolean;
}

interface Comment {
  id: string;
  author: User;
  text: string;
  timestamp: Date;
  replies?: Comment[];
  mentions?: string[];
}

interface User {
  id: string;
  name: string;
  avatar?: string;
  email: string;
}
```

**States**:
- **Active**: Comments visible, reply input visible
- **Collapsed**: Thread summary visible, expandable
- **Resolved**: Grayed out, collapsed by default
- **Unread**: Badge indicator on thread

**Styling**:
```
Avatar: 32px circle
Name & timestamp: Small text, secondary color
Comment text: Body text, 0.875rem
Padding: 12px
Border left: 2px accent color
Background: Subtle highlight
```

**Responsive Behavior**:
- **Mobile (320px)**: Full width, single column
- **Desktop (1024px)**: Side panel or inline

**Accessibility**:
- `role="region"`, `aria-label="Comments"`
- Timestamps: `<time>` element with `datetime`
- Mentions are links to user profiles
- Reply button: Clear label
- Focus management on new comment

**Example**:
```tsx
export function CommentThreadExample() {
  const [comments, setComments] = useState<Comment[]>([
    {
      id: '1',
      author: { id: 'u1', name: 'Sarah', email: 'sarah@example.com' },
      text: 'Great explanation of derivatives!',
      timestamp: new Date(),
    },
  ]);

  const handleAddComment = (text: string) => {
    setComments([...comments, {
      id: Date.now().toString(),
      author: currentUser,
      text,
      timestamp: new Date(),
    }]);
  };

  return (
    <CommentThread
      comments={comments}
      onAddComment={handleAddComment}
      currentUser={currentUser}
    />
  );
}
```

---

### 6.5 MentionPopover

Autocomplete for mentioning users.

**Purpose**: @mention users with autocomplete.

**Props**:
```typescript
interface MentionPopoverProps {
  users: User[];
  onSelect: (user: User) => void;
  trigger?: string; // '@' by default
  position?: 'below' | 'above';
  maxItems?: number;
}
```

**States**:
- **Hidden**: Not visible
- **Open**: List of users shown, filtered by input
- **Hover**: User item highlighted
- **Selected**: User mentioned, popover closes

**Styling**:
```
Width: 200px
Max height: 300px (scrollable)
Item height: 40px
Item padding: 8px 12px
Shadow: shadow-lg
```

**Keyboard Navigation**:
- `Arrow Up/Down`: Navigate users
- `Enter`: Select user
- `Escape`: Close popover
- Typing: Filter users

**Accessibility**:
- `role="listbox"`, `role="option"` for items
- `aria-selected` for highlighted item
- Mention text properly marked (e.g., `<span class="mention">@Sarah</span>`)
- Link to user profile from mention

**Example**:
```tsx
export function MentionPopoverExample() {
  const handleMention = (user: User) => {
    insertMention(user.name);
  };

  return (
    <MentionPopover
      users={collaborators}
      onSelect={handleMention}
      trigger="@"
      maxItems={8}
    />
  );
}
```

---

### 6.6 ActivityLog

Timeline of changes and activities.

**Purpose**: Show who did what and when (activity history).

**Props**:
```typescript
interface ActivityLogProps {
  activities: Activity[];
  variant?: 'timeline' | 'list';
  compact?: boolean;
  maxItems?: number;
  loadMore?: () => void;
  hasMore?: boolean;
}

interface Activity {
  id: string;
  user: User;
  action: 'created' | 'edited' | 'commented' | 'deleted' | 'shared';
  target: string; // What was changed
  timestamp: Date;
  metadata?: Record<string, any>;
  icon?: React.ReactNode;
}
```

**States**:
- **Normal**: Activity items displayed in order
- **Compact**: Abbreviated display
- **Expandable**: "Load more" button at bottom

**Styling**:
```
Timeline line: Vertical, 2px
Circle per item: 24px, colored by action
Avatar: 32px circle
Name & action: Small text
Timestamp: Muted text, relative time (e.g., "2 hours ago")
```

**Responsive Behavior**:
- **Mobile (320px)**: Single column, compact
- **Desktop (1024px)**: Normal spacing

**Accessibility**:
- `role="region"`, `aria-label="Activity Log"`
- Items: `role="listitem"` or semantic time markers
- Timestamps: `<time>` element with `datetime`
- Action types: Clear description (not just icon)
- Load more: Button with `aria-label`

**Example**:
```tsx
export function ActivityLogExample() {
  const activities: Activity[] = [
    {
      id: '1',
      user: { id: 'u1', name: 'Sarah', email: 'sarah@example.com' },
      action: 'edited',
      target: 'Linear Equations - Introduction',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
    },
    {
      id: '2',
      user: { id: 'u2', name: 'John', email: 'john@example.com' },
      action: 'commented',
      target: 'Linear Equations - Introduction',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
    },
  ];

  return <ActivityLog activities={activities} variant="timeline" />;
}
```

---

## 7. Responsive Behavior & Breakpoints

### Breakpoint System

```typescript
const breakpoints = {
  mobile: 320,    // Small phones
  tablet: 768,    // Portrait tablets, large phones
  desktop: 1024,  // Standard desktops
  large: 1440,    // Wide monitors
};
```

### Mobile-First Responsive Design

LuminaLearn follows mobile-first responsive design:

```typescript
// Mobile first
const styles = 'flex flex-col gap-4 p-4';

// Add tablet styles
const tabletStyles = 'md:flex-row md:gap-6 md:p-6';

// Add desktop styles
const desktopStyles = 'lg:flex-row-reverse lg:gap-8 lg:p-8';

export function ResponsiveComponent() {
  return <div className={`${styles} ${tabletStyles} ${desktopStyles}`} />;
}
```

### Touch Target Sizes

Minimum touch target size is 44×44px for all interactive elements:

```
Buttons:        44px (height)
Checkboxes:     44px (height + width)
Links in prose:  44px (height)
Form inputs:    40px (height)
```

### Safe Areas (Notches & Home Indicators)

```css
@supports (env(safe-area-inset-left)) {
  body {
    padding-left: env(safe-area-inset-left);
    padding-right: env(safe-area-inset-right);
  }
}
```

---

## 8. Accessibility Checklist

### WCAG 2.1 AA Compliance Checklist

#### Perceivable
- [ ] Color contrast: 4.5:1 for normal text, 3:1 for large text
- [ ] Color not sole indicator of information
- [ ] Text resizable up to 200% without loss
- [ ] No content flashing > 3 times/sec
- [ ] Proper semantic HTML structure

#### Operable
- [ ] Keyboard accessible (Tab, Enter, Arrow keys)
- [ ] Focus indicators visible (outline or ring)
- [ ] No keyboard traps
- [ ] Skip links for navigation
- [ ] Touch targets minimum 44×44px
- [ ] Form labels associated with inputs

#### Understandable
- [ ] Clear, simple language (8th grade reading level)
- [ ] Consistent navigation and terminology
- [ ] Form errors clearly indicated
- [ ] Required fields marked
- [ ] Error messages suggest corrections

#### Robust
- [ ] Valid HTML & CSS
- [ ] Proper ARIA usage
- [ ] Semantic HTML landmarks
- [ ] Screen reader tested
- [ ] Multiple browsers tested

---

## 9. Motion & Animation Guidelines

### Respecting Accessibility

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Standard Transitions

```
Fast:     150ms (button hover, focus states)
Standard: 200ms (page transitions, modal slides)
Slow:     300ms (complex animations, page load)
```

---

## Implementation Notes

### Component Usage Pattern

```tsx
import { Button, Card, Badge } from '@/components/ui';

export function MyFeature() {
  return (
    <Card>
      <h2>Feature Title</h2>
      <p>Description here</p>
      <div className="flex gap-2">
        <Badge variant="indigo">Tag</Badge>
        <Button variant="primary" size="md">
          Action
        </Button>
      </div>
    </Card>
  );
}
```

### Styling Best Practices

1. Use Tailwind CSS utility classes
2. Reference design tokens (CSS variables)
3. Follow mobile-first responsive approach
4. Use `cn()` utility for conditional classes
5. Avoid hardcoded colors (use tokens)

### Component Structure

Each component should include:
- Clear prop interface
- Multiple variants/sizes
- Accessibility attributes
- Responsive behavior
- Proper focus management
- Loading/error states

---

This specification serves as the source of truth for all UI component development in LuminaLearn.
