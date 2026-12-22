# LuminaLearn Storybook Setup & Component Documentation

Complete guide for setting up Storybook, documenting components, and creating interactive stories for LuminaLearn UI components.

---

## 1. Storybook Installation & Setup

### 1.1 Install Storybook

```bash
npm install --save-dev storybook @storybook/react @storybook/addon-essentials @storybook/addon-a11y @storybook/addon-interactions @storybook/addon-links @storybook/addon-viewport
```

### 1.2 Project Structure

```
src/
├── components/
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── button.stories.tsx          ← Story file
│   │   ├── input.tsx
│   │   ├── input.stories.tsx
│   │   └── ...
│   ├── layout/
│   │   ├── header.tsx
│   │   ├── header.stories.tsx
│   │   └── ...
│   └── ...
└── ...
.storybook/
├── main.ts                             ← Main config
├── preview.ts                          ← Global config
├── theme.ts                            ← Custom theme
└── ...
```

### 1.3 Storybook Configuration

**`.storybook/main.ts`**:
```typescript
import type { StorybookConfig } from "@storybook/react-webpack5";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
  addons: [
    "@storybook/addon-essentials",
    "@storybook/addon-a11y",
    "@storybook/addon-interactions",
    "@storybook/addon-links",
    "@storybook/addon-viewport",
  ],
  framework: {
    name: "@storybook/react-webpack5",
    options: {},
  },
  docs: {
    autodocs: "tag",
  },
  staticDirs: ["../public"],
};
export default config;
```

**`.storybook/preview.ts`**:
```typescript
import type { Preview } from "@storybook/react";
import { INITIAL_VIEWPORTS } from "@storybook/addon-viewport";
import "../src/app/globals.css";

const preview: Preview = {
  parameters: {
    actions: { argTypesRegex: "^on[A-Z].*" },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    viewport: {
      viewports: {
        ...INITIAL_VIEWPORTS,
        mobile: {
          name: "Mobile (320px)",
          styles: { width: "320px", height: "568px" },
          type: "mobile",
        },
        tablet: {
          name: "Tablet (768px)",
          styles: { width: "768px", height: "1024px" },
          type: "tablet",
        },
        desktop: {
          name: "Desktop (1024px)",
          styles: { width: "1024px", height: "768px" },
          type: "desktop",
        },
      },
    },
    docs: {
      theme: undefined, // Use default theme or custom
    },
  },
  decorators: [
    (Story) => (
      <div className="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-900 p-4">
        <Story />
      </div>
    ),
  ],
};

export default preview;
```

### 1.4 Package.json Scripts

```json
{
  "scripts": {
    "storybook": "storybook dev -p 6006",
    "build-storybook": "storybook build",
    "test:storybook": "test-storybook"
  }
}
```

---

## 2. Story File Structure

### 2.1 Basic Story Template

```typescript
// src/components/ui/button.stories.tsx
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./button";

const meta = {
  title: "Components/UI/Button",
  component: Button,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component: "Primary action button with multiple variants and sizes.",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: { type: "select" },
      options: ["primary", "secondary", "outline", "ghost", "danger"],
      description: "Button style variant",
    },
    size: {
      control: { type: "select" },
      options: ["sm", "md", "lg", "icon"],
      description: "Button size",
    },
    disabled: {
      control: { type: "boolean" },
      description: "Disable the button",
    },
    loading: {
      control: { type: "boolean" },
      description: "Show loading state",
    },
    children: {
      control: { type: "text" },
      description: "Button text content",
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default story
export const Primary: Story = {
  args: {
    children: "Click me",
    variant: "primary",
    size: "md",
  },
};

export const Secondary: Story = {
  args: {
    children: "Click me",
    variant: "secondary",
    size: "md",
  },
};

export const Outline: Story = {
  args: {
    children: "Click me",
    variant: "outline",
    size: "md",
  },
};

export const Ghost: Story = {
  args: {
    children: "Click me",
    variant: "ghost",
    size: "md",
  },
};

export const Danger: Story = {
  args: {
    children: "Delete",
    variant: "danger",
    size: "md",
  },
};

export const Loading: Story = {
  args: {
    children: "Saving...",
    variant: "primary",
    loading: true,
  },
};

export const Disabled: Story = {
  args: {
    children: "Disabled",
    disabled: true,
  },
};

export const Small: Story = {
  args: {
    children: "Small button",
    size: "sm",
  },
};

export const Large: Story = {
  args: {
    children: "Large button",
    size: "lg",
  },
};

export const IconButton: Story = {
  args: {
    children: "🔍",
    size: "icon",
  },
};
```

---

## 3. Component Story Examples

### 3.1 Input Component Story

```typescript
// src/components/ui/input.stories.tsx
import type { Meta, StoryObj } from "@storybook/react";
import { Input } from "./input";

const meta = {
  title: "Components/UI/Input",
  component: Input,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
  argTypes: {
    type: {
      control: { type: "select" },
      options: ["text", "email", "password", "number", "date"],
    },
    placeholder: {
      control: { type: "text" },
    },
    disabled: {
      control: { type: "boolean" },
    },
    required: {
      control: { type: "boolean" },
    },
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    placeholder: "Enter text...",
  },
};

export const WithLabel: Story = {
  render: (args) => (
    <div className="space-y-2">
      <label className="text-sm font-medium">Email Address</label>
      <Input {...args} />
    </div>
  ),
  args: {
    type: "email",
    placeholder: "user@example.com",
  },
};

export const Email: Story = {
  args: {
    type: "email",
    placeholder: "user@example.com",
  },
};

export const Password: Story = {
  args: {
    type: "password",
    placeholder: "••••••••",
  },
};

export const Disabled: Story = {
  args: {
    placeholder: "Disabled input",
    disabled: true,
  },
};

export const Required: Story = {
  args: {
    placeholder: "Required field",
    required: true,
  },
};

export const WithError: Story = {
  render: (args) => (
    <div className="space-y-1">
      <Input {...args} className="border-red-500" />
      <p className="text-xs text-red-500">Please enter a valid email</p>
    </div>
  ),
  args: {
    type: "email",
    placeholder: "user@example.com",
    defaultValue: "invalid-email",
  },
};
```

### 3.2 Card Component Story

```typescript
// src/components/ui/card.stories.tsx
import type { Meta, StoryObj } from "@storybook/react";
import { Card } from "./card";
import { Badge } from "./badge";

const meta = {
  title: "Components/UI/Card",
  component: Card,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <Card {...args} className="max-w-sm">
      <div className="p-4">
        <h3 className="text-lg font-semibold mb-2">Card Title</h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          This is a card component with some content.
        </p>
      </div>
    </Card>
  ),
};

export const WithImage: Story = {
  render: (args) => (
    <Card {...args} className="max-w-sm overflow-hidden">
      <div className="w-full h-40 bg-gradient-to-r from-indigo-500 to-purple-500" />
      <div className="p-4">
        <h3 className="text-lg font-semibold mb-2">Featured Note</h3>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3">
          Mathematics - Calculus Basics
        </p>
        <Badge variant="indigo">Advanced</Badge>
      </div>
    </Card>
  ),
};

export const WithFooter: Story = {
  render: (args) => (
    <Card {...args} className="max-w-sm">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-800">
        <h3 className="text-lg font-semibold">Card Title</h3>
      </div>
      <div className="p-4">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Card content</p>
      </div>
      <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 flex gap-2">
        <button className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
          Action 1
        </button>
        <button className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
          Action 2
        </button>
      </div>
    </Card>
  ),
};

export const Multiple: Story = {
  render: (args) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <Card key={i} {...args}>
          <div className="p-4">
            <h3 className="text-lg font-semibold mb-2">Card {i}</h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Content for card {i}
            </p>
          </div>
        </Card>
      ))}
    </div>
  ),
};
```

### 3.3 Badge Component Story

```typescript
// src/components/ui/badge.stories.tsx
import type { Meta, StoryObj } from "@storybook/react";
import { Badge } from "./badge";

const meta = {
  title: "Components/UI/Badge",
  component: Badge,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: { type: "select" },
      options: ["default", "indigo", "emerald", "amber", "rose"],
    },
    children: {
      control: { type: "text" },
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: "Badge",
    variant: "default",
  },
};

export const Indigo: Story = {
  args: {
    children: "Primary",
    variant: "indigo",
  },
};

export const Emerald: Story = {
  args: {
    children: "Success",
    variant: "emerald",
  },
};

export const Amber: Story = {
  args: {
    children: "Warning",
    variant: "amber",
  },
};

export const Rose: Story = {
  args: {
    children: "Error",
    variant: "rose",
  },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Badge variant="default">Default</Badge>
      <Badge variant="indigo">Indigo</Badge>
      <Badge variant="emerald">Emerald</Badge>
      <Badge variant="amber">Amber</Badge>
      <Badge variant="rose">Rose</Badge>
    </div>
  ),
};
```

---

## 4. Responsive & Theme Stories

### 4.1 Responsive Viewport Story

```typescript
// src/components/layout/header.stories.tsx
import type { Meta, StoryObj } from "@storybook/react";
import { Header } from "./header";

const meta = {
  title: "Components/Layout/Header",
  component: Header,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  parameters: {
    viewport: {
      defaultViewport: "desktop",
    },
  },
};

export const Tablet: Story = {
  parameters: {
    viewport: {
      defaultViewport: "tablet",
    },
  },
};

export const Mobile: Story = {
  parameters: {
    viewport: {
      defaultViewport: "mobile",
    },
  },
};

export const LargeScreen: Story = {
  parameters: {
    viewport: {
      defaultViewport: "xl",
    },
  },
};
```

### 4.2 Dark Mode Story

```typescript
// In .storybook/preview.ts or individual stories
import { DARK_MODE_EVENT_NAME } from "@storybook/theming";

export const DarkMode: Story = {
  parameters: {
    viewport: {
      defaultViewport: "desktop",
    },
    backgrounds: {
      default: "dark",
    },
  },
  decorators: [
    (Story) => (
      <div className="dark">
        <div className="bg-zinc-900 text-zinc-100 min-h-screen p-4">
          <Story />
        </div>
      </div>
    ),
  ],
};

export const LightMode: Story = {
  parameters: {
    backgrounds: {
      default: "light",
    },
  },
};
```

---

## 5. Accessibility Stories

### 5.1 Accessibility Testing Story

```typescript
// src/components/ui/button.stories.tsx
import { within, userEvent } from "@storybook/test-utils";

export const AccessibilityTest: Story = {
  args: {
    children: "Click me",
    variant: "primary",
  },
  parameters: {
    a11y: {
      config: {
        rules: [
          {
            id: "color-contrast",
            enabled: true,
          },
          {
            id: "button-name",
            enabled: true,
          },
        ],
      },
    },
  },
};

export const KeyboardNavigation: Story = {
  args: {
    children: "Tab to focus",
    variant: "primary",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button");

    // Test keyboard focus
    button.focus();
    await userEvent.keyboard("{Enter}");
  },
};

export const ScreenReaderTest: Story = {
  args: {
    children: "Save Document",
    variant: "primary",
  },
  parameters: {
    a11y: {
      // Accessibility audit will run
      config: {
        rules: [
          {
            id: "aria-required-attr",
            enabled: true,
          },
        ],
      },
    },
  },
};
```

### 5.2 High Contrast Story

```typescript
export const HighContrast: Story = {
  args: {
    children: "High Contrast Button",
    variant: "primary",
  },
  decorators: [
    (Story) => (
      <div style={{ filter: "contrast(2)" }}>
        <Story />
      </div>
    ),
  ],
};
```

---

## 6. Interactive Stories

### 6.1 Form Story with Interactions

```typescript
// src/components/ui/input.stories.tsx
import { Meta, StoryObj } from "@storybook/react";
import { Input } from "./input";
import { userEvent, within } from "@storybook/test-utils";

export const InteractiveForm: StoryObj = {
  render: (args) => {
    const [value, setValue] = React.useState("");
    const [submitted, setSubmitted] = React.useState(false);

    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
        }}
        className="space-y-4 max-w-sm"
      >
        <div>
          <label className="text-sm font-medium">Email</label>
          <Input
            {...args}
            type="email"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </div>
        <button
          type="submit"
          className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500"
        >
          Submit
        </button>
        {submitted && <p className="text-green-600">Form submitted!</p>}
      </form>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox");
    const button = canvas.getByRole("button", { name: /submit/i });

    // Type in input
    await userEvent.type(input, "user@example.com");

    // Submit form
    await userEvent.click(button);
  },
};
```

### 6.2 Modal Story with Interactions

```typescript
// src/components/ui/modal.stories.tsx
import { Modal } from "./modal";

export const InteractiveModal: StoryObj = {
  render: (args) => {
    const [isOpen, setIsOpen] = React.useState(false);

    return (
      <>
        <button
          onClick={() => setIsOpen(true)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg"
        >
          Open Modal
        </button>

        <Modal
          {...args}
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          title="Confirm Action"
        >
          <p>Are you sure you want to proceed?</p>
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setIsOpen(false)}
              className="px-4 py-2 bg-gray-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg"
            >
              Confirm
            </button>
          </div>
        </Modal>
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const openButton = canvas.getByRole("button", { name: /open modal/i });

    // Open modal
    await userEvent.click(openButton);

    // Modal appears
    const modal = canvas.getByRole("dialog");
    expect(modal).toBeInTheDocument();
  },
};
```

---

## 7. Documentation & Metadata

### 7.1 Component Documentation

```typescript
// src/components/ui/button.stories.ts

export default {
  // ...
  parameters: {
    docs: {
      description: {
        component: `
# Button Component

The Button component is used to trigger actions or navigate.

## Usage

\`\`\`tsx
import { Button } from '@/components/ui/button';

export function MyComponent() {
  return (
    <Button variant="primary" size="md" onClick={() => alert('Clicked!')}>
      Click me
    </Button>
  );
}
\`\`\`

## Variants

- **primary**: Main call-to-action
- **secondary**: Secondary actions
- **outline**: Alternative actions
- **ghost**: Tertiary actions
- **danger**: Destructive actions

## Sizes

- **sm**: Small button (32px)
- **md**: Medium button (36px) - default
- **lg**: Large button (44px)
- **icon**: Icon button (36×36px)

## Accessibility

- Keyboard accessible (Enter, Space)
- Focus indicator visible
- ARIA labels for icon-only buttons
- Proper disabled state
        `,
      },
      argTypes: {
        variant: {
          description: "Visual style of the button",
        },
        size: {
          description: "Size of the button",
        },
        disabled: {
          description: "Disable the button and prevent interaction",
        },
        loading: {
          description: "Show loading spinner and disable interaction",
        },
      },
    },
  },
};
```

### 7.2 Story Organization

```typescript
// Use folders in title for organization
export default {
  title: "Components/Forms/Button",  // Creates folder structure
  // or
  title: "Components/UI/Button",
  // or
  title: "Components/Layout/Header",
};
```

---

## 8. Running Storybook

### 8.1 Development

```bash
npm run storybook
```

Opens at `http://localhost:6006`

### 8.2 Building Static Site

```bash
npm run build-storybook
```

Creates `storybook-static/` directory for deployment.

### 8.3 Testing Stories

```bash
npm run test:storybook
```

---

## 9. Component Stories Checklist

For each component, include these stories:

- [ ] **Default**: Base component with default props
- [ ] **All Variants**: Each variant/state combination
- [ ] **Sizes**: Each size option
- [ ] **Disabled**: Disabled state
- [ ] **Loading**: Loading state (if applicable)
- [ ] **Error**: Error state (if applicable)
- [ ] **Responsive**: Mobile, tablet, desktop
- [ ] **Accessibility**: Keyboard, screen reader
- [ ] **Dark Mode**: Dark theme variant
- [ ] **Interactive**: User interaction simulation

---

## 10. Top 15 Components to Document

Priority components for Storybook stories:

1. **Button** - Primary action component
2. **Input** - Text input field
3. **Textarea** - Multi-line text input
4. **Select** - Dropdown selection
5. **Checkbox** - Binary choice
6. **Radio** - Mutually exclusive selection
7. **Card** - Content container
8. **Badge** - Label/tag component
9. **Modal** - Dialog overlay
10. **Alert** - Notification message
11. **Toast** - Temporary notification
12. **Header** - Top navigation
13. **Sidebar** - Side navigation
14. **Table** - Data display
15. **Tabs** - Content switcher

---

## 11. Deployment

### 11.1 Deploy to Vercel

```bash
# In vercel.json
{
  "buildCommand": "npm run build-storybook",
  "outputDirectory": "storybook-static"
}
```

### 11.2 Deploy to GitHub Pages

```bash
npm run build-storybook
# Push storybook-static/ to gh-pages branch
```

### 11.3 Chromatic (Visual Testing)

```bash
npm install -D chromatic

# Link to Storybook Cloud
npx chromatic --project-token=YOUR_TOKEN
```

---

## 12. Best Practices

### 12.1 Story Naming

```typescript
// ✓ Good - descriptive names
export const PrimaryButton: Story = { ... };
export const SecondaryButton: Story = { ... };
export const ButtonWithIcon: Story = { ... };

// ✗ Bad - generic names
export const Story1: Story = { ... };
export const Test: Story = { ... };
```

### 12.2 Argypes

```typescript
// ✓ Good - descriptive control types
argTypes: {
  variant: {
    control: { type: "select" },
    options: ["primary", "secondary"],
    description: "Button visual style",
  },
}

// ✗ Bad - missing descriptions
argTypes: {
  variant: { control: "select" },
}
```

### 12.3 Documentation

```typescript
// ✓ Good - comprehensive docs
parameters: {
  docs: {
    description: {
      component: "...",
      variant: "...",
    },
  },
}

// ✗ Bad - no documentation
// (defaults)
```

### 12.4 Accessibility

```typescript
// ✓ Good - accessibility testing
export const AccessibleButton: Story = {
  parameters: {
    a11y: {
      config: {
        rules: [{ id: "color-contrast", enabled: true }],
      },
    },
  },
};

// ✗ Bad - no accessibility consideration
```

---

This Storybook setup ensures comprehensive component documentation, interactive testing, and accessibility validation for LuminaLearn's UI library.
