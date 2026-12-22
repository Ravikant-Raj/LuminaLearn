# LuminaLearn Collaboration UI Specifications

Detailed specifications for real-time collaboration features including comments, mentions, activity tracking, and presence indicators.

---

## 1. Comment Thread UI

### 1.1 Comment Thread Container

**Purpose**: Display threaded discussion within content (notes, drawings, resources).

**Visual Structure**:
```
┌────────────────────────────────────────┐
│ Comments (3)                    [×]    │  Header
├────────────────────────────────────────┤
│ ┌──────────────────────────────────┐  │
│ │ [👤] Sarah Chen        2h ago    │  │  Comment
│ │ ◎ Editor                         │  │
│ │                                  │  │
│ │ Great explanation of derivatives!│  │
│ │ Really helped me understand...   │  │
│ │                                  │  │
│ │ [❤️ 2] [💬 Reply] [⋯ Menu]      │  │
│ └──────────────────────────────────┘  │
│                                        │
│ ┌──────────────────────────────────┐  │
│ │ [👤] John Smith        1h ago    │  │
│ │ ◎ Viewer                         │  │
│ │                                  │  │
│ │ @Sarah Could you elaborate on    │  │
│ │ the chain rule application?      │  │
│ │                                  │  │
│ │ [❤️ 0] [💬 Reply] [⋯ Menu]      │  │
│ │                                  │  │
│ │ ├─ [👤] Sarah Chen     45m ago   │  │  Reply
│ │ │ ◎ Editor                       │  │
│ │ │                                │  │
│ │ │ Of course! The chain rule...   │  │
│ │ │                                │  │
│ │ │ [❤️ 1] [💬 Reply] [⋯ Menu]    │  │
│ │ │                                │  │
│ │ └─ [👤] Maria Lopez    30m ago   │  │  Reply
│ │   ◎ Viewer                       │  │
│ │                                  │  │
│ │   This clarifies everything!     │  │
│ │                                  │  │
│ │   [❤️ 0] [💬 Reply] [⋯ Menu]    │  │
│ └──────────────────────────────────┘  │
│                                        │
│ ┌──────────────────────────────────┐  │
│ │ [👤] Alex Rodriguez    30m ago   │  │
│ │ ◎ Editor                         │  │
│ │                                  │  │
│ │ Should we add an example here?   │  │
│ │                                  │  │
│ │ [❤️ 0] [💬 Reply] [⋯ Menu]      │  │
│ └──────────────────────────────────┘  │
│                                        │
├────────────────────────────────────────┤
│ [👤] [Add a comment...        ]  [→]   │  Reply input
└────────────────────────────────────────┘
```

**Component Props**:
```typescript
interface CommentThreadProps {
  threadId: string;
  comments: Comment[];
  onAddComment: (text: string, parentId?: string) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  onEditComment: (commentId: string, text: string) => Promise<void>;
  onReaction: (commentId: string, type: 'like' | 'heart') => Promise<void>;
  currentUser: User;
  readOnly?: boolean;
  onResolve?: () => Promise<void>;
  resolved?: boolean;
  collapsible?: boolean;
  compact?: boolean;
}

interface Comment {
  id: string;
  author: User;
  text: string;
  timestamp: Date;
  edited?: Date;
  replies?: Comment[];
  reactions?: Reaction[];
  mentions?: Mention[];
  attachments?: Attachment[];
}

interface Reaction {
  userId: string;
  type: 'like' | 'heart' | 'thumbsUp';
  count: number;
  userReacted: boolean;
}

interface Mention {
  userId: string;
  username: string;
}

interface User {
  id: string;
  name: string;
  avatar?: string;
  email: string;
  role: 'viewer' | 'editor' | 'owner';
  color?: string;
}
```

### 1.2 Individual Comment

**Styling & Layout**:

| Element | Size | Notes |
|---------|------|-------|
| Avatar | 36px | Circle, initials if no image |
| Name + role | 14px | Bold name, small role badge |
| Timestamp | 12px | Muted color, relative time |
| Comment text | 14px | Line height 1.6 |
| Padding | 12px | Around entire comment |
| Border radius | 8px | Subtle background |
| Left border | 2px | Author color (collaboration) |

**States**:
- **Normal**: Static display
- **Hover**: Background highlight, action buttons visible
- **Edited**: "Edited" label shown after timestamp
- **Liked**: Heart/thumbs up count + user indicator
- **Deleted**: Grayed out or placeholder message

**Accessibility**:
- Comment container: `role="article"`
- Author name: Linked to profile
- Timestamp: `<time>` element with `datetime`
- Reactions: `aria-label="2 people liked this"`
- Reply button: `aria-label="Reply to Sarah's comment"`

**Code Example**:
```tsx
export function CommentItem({
  comment,
  currentUser,
  onReply,
  onReact,
  onDelete,
}: CommentItemProps) {
  return (
    <article className="p-3 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
      <div className="flex gap-3">
        {/* Avatar */}
        <img
          src={comment.author.avatar}
          alt={comment.author.name}
          className="w-9 h-9 rounded-full flex-shrink-0"
        />

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-sm">{comment.author.name}</span>
            <Badge variant="indigo" size="sm">
              {comment.author.role}
            </Badge>
            <span className="text-xs text-zinc-500">
              <time dateTime={comment.timestamp.toISOString()}>
                {formatRelativeTime(comment.timestamp)}
              </time>
            </span>
            {comment.edited && (
              <span className="text-xs text-zinc-400">(edited)</span>
            )}
          </div>

          {/* Text */}
          <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed break-words">
            {comment.text}
          </p>

          {/* Actions */}
          <div className="flex gap-3 mt-2 text-xs text-zinc-500">
            {comment.reactions?.map((reaction) => (
              <button
                key={reaction.type}
                className="flex items-center gap-1 hover:text-zinc-700 dark:hover:text-zinc-400"
                onClick={() => onReact(comment.id, reaction.type)}
                aria-label={`${reaction.count} people ${reaction.type}`}
              >
                <Heart size={14} />
                {reaction.count > 0 && <span>{reaction.count}</span>}
              </button>
            ))}
            <button
              onClick={() => onReply(comment.id)}
              aria-label="Reply to this comment"
              className="hover:text-zinc-700 dark:hover:text-zinc-400"
            >
              Reply
            </button>
            {currentUser.id === comment.author.id && (
              <button
                onClick={() => onDelete(comment.id)}
                aria-label="Delete comment"
                className="hover:text-zinc-700 dark:hover:text-zinc-400"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Replies */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="mt-3 ml-6 pl-3 border-l border-zinc-200 dark:border-zinc-700 space-y-2">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              currentUser={currentUser}
              onReply={onReply}
              onReact={onReact}
              onDelete={onDelete}
              isReply
            />
          ))}
        </div>
      )}
    </article>
  );
}
```

### 1.3 Comment Input

**Visual Structure**:
```
┌────────────────────────────────────────┐
│ [👤] [Add a comment...] [B I U @] [↑]  │
└────────────────────────────────────────┘
```

**Specifications**:

| Element | Size | Notes |
|---------|------|-------|
| Avatar | 32px | Current user's avatar |
| Input | Auto | Expandable textarea |
| Formatting toolbar | 32px | Optional, hidden by default |
| Send button | 32px | Submit or Ctrl+Enter |
| Character limit | - | 2000 characters suggested |

**States**:
- **Empty**: Placeholder visible
- **Focused**: Background highlight, toolbar shows
- **Filled**: Send button enabled
- **Submitting**: Loading spinner, disabled state

**Features**:
- Markdown formatting: `**bold**`, `_italic_`, `\`code\``
- @mentions with autocomplete
- File attachments (images, documents)
- Draft auto-save (5s debounce)
- Keyboard shortcuts: `Ctrl+Enter` to send

**Accessibility**:
- Input: `role="textbox"`, `aria-label="Add a comment"`
- Send button: `aria-label="Send comment"`
- Character count: `aria-live="polite"`, `aria-atomic="true"`
- Formatting buttons: `aria-pressed="true|false"`

**Code Example**:
```tsx
export function CommentInput({
  onSubmit,
  placeholder = "Add a comment...",
}: CommentInputProps) {
  const [text, setText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFormatting, setShowFormatting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setIsSubmitting(true);
    try {
      await onSubmit(text);
      setText('');
      setShowFormatting(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-3 border-t border-zinc-200 dark:border-zinc-800">
      <div className="flex gap-3">
        <img
          src={currentUser.avatar}
          alt={currentUser.name}
          className="w-8 h-8 rounded-full flex-shrink-0"
        />
        <div className="flex-1 space-y-2">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setShowFormatting(true)}
            placeholder={placeholder}
            aria-label="Comment text"
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            rows={text.includes('\n') ? 4 : 2}
          />
          
          {showFormatting && (
            <div className="flex gap-1 items-center">
              <Button size="sm" variant="ghost" icon={<Bold size={16} />} />
              <Button size="sm" variant="ghost" icon={<Italic size={16} />} />
              <Button size="sm" variant="ghost" icon={<Code size={16} />} />
              <span className="text-xs text-zinc-500 ml-auto">
                {text.length} / 2000
              </span>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => { setText(''); setShowFormatting(false); }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={handleSubmit}
              disabled={!text.trim() || isSubmitting}
              loading={isSubmitting}
            >
              Comment
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
```

---

## 2. Mention System (@username)

### 2.1 Mention Popover

**Purpose**: Autocomplete user mentions in comments and content.

**Visual Structure**:
```
User typing: "Great work @s..."
         ↓
┌──────────────────────────┐
│ @sarah          👤 Sarah │
│ @samantha       👤 Sam   │
│ @steve          👤 Steve │
└──────────────────────────┘
         ↓
User selects: "Great work @Sarah..."
```

**Specifications**:

| Element | Size | Notes |
|---------|------|-------|
| Popover width | 240px | Tooltip width |
| Item height | 40px | Avatar + text |
| Avatar | 32px | Circle |
| Name | 14px | Font weight 500 |
| Email | 12px | Muted color |
| Border radius | 8px | Subtle shadow |
| Max items | 8 | Scroll if more |

**Trigger**: Type `@` followed by 1+ characters

**Behavior**:
1. User types `@` → Popover opens
2. User types filter text → List filters by name/email
3. User highlights item → Keyboard or hover
4. User presses Enter/clicks → Mention inserted
5. Popover closes

**Filtering**:
- Case-insensitive search
- Match start of name or email
- Prioritize exact matches
- Show current user excluded (by default)

**States**:
- **Hidden**: Not visible
- **Empty**: "No users found"
- **Loading**: Spinner (fetching users)
- **Hover**: Item background highlight
- **Selected**: Item highlighted with accent color

**Accessibility**:
- `role="listbox"`, `role="option"`
- `aria-expanded="true|false"`
- Keyboard: Arrow keys navigate, Enter selects
- `aria-selected` for current item
- Mention user linked to profile

**Code Example**:
```tsx
export function MentionPopover({
  isOpen,
  items,
  onSelect,
  position,
}: MentionPopoverProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowUp':
        setSelectedIndex((prev) => Math.max(0, prev - 1));
        break;
      case 'ArrowDown':
        setSelectedIndex((prev) => Math.min(items.length - 1, prev + 1));
        break;
      case 'Enter':
        onSelect(items[selectedIndex]);
        break;
      case 'Escape':
        onClose?.();
        break;
    }
  };

  if (!isOpen || items.length === 0) return null;

  return (
    <div
      role="listbox"
      className="absolute z-20 bg-white dark:bg-zinc-800 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 w-60 max-h-80 overflow-y-auto"
      onKeyDown={handleKeyDown}
    >
      {items.map((user, index) => (
        <div
          key={user.id}
          role="option"
          aria-selected={index === selectedIndex}
          className={cn(
            'px-3 py-2 cursor-pointer flex items-center gap-3 transition-colors',
            index === selectedIndex
              ? 'bg-indigo-50 dark:bg-indigo-500/15'
              : 'hover:bg-zinc-50 dark:hover:bg-zinc-700/50'
          )}
          onClick={() => onSelect(user)}
        >
          <img
            src={user.avatar}
            alt={user.name}
            className="w-8 h-8 rounded-full"
          />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {user.name}
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {user.email}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
```

### 2.2 Mention Notifications

When mentioned, user receives:
1. **In-app notification**: Badge on notification icon, entry in notification panel
2. **Email notification**: (if enabled in preferences)

**Notification Format**:
```
👤 Sarah mentioned you in "Calculus Notes"
> "Great work @John, your explanation was clear!"

[View] [Mute] [×]
```

---

## 3. Activity Timeline / Log

### 3.1 Activity Timeline UI

**Purpose**: Show chronological history of note/drawing changes.

**Visual Structure**:
```
┌────────────────────────────────────────┐
│ Activity                        [×]    │
├────────────────────────────────────────┤
│                                        │
│ Today                                  │  Date header
│                                        │
│ 2:30 PM                                │
│ ◉ Sarah Chen edited "Introduction"    │
│ │ Changed paragraph 2 and added image │
│                                        │
│ 1:45 PM                                │  Timeline
│ ◉ John Smith added comment             │  with circles
│ │ "Could you clarify this part?"       │  and lines
│                                        │
│ Yesterday                              │
│                                        │
│ 4:15 PM                                │
│ ◉ Maria Lopez created this note        │
│ │ From template: "Study Guide"         │
│                                        │
│ [Load earlier history...]              │
│                                        │
└────────────────────────────────────────┘
```

**Specifications**:

| Element | Size | Notes |
|---------|------|-------|
| Timeline line | 2px | Vertical, accent color |
| Activity circle | 20px | Filled or hollow |
| Avatar | 32px | Left of circle |
| Timestamp | 12px | Above activity line |
| Action text | 14px | Bold action verb |
| Details | 12px | Muted, secondary info |
| Date header | 14px | Uppercase, muted |
| Padding | 12px | Between items |

**Activity Types & Icons**:
- **created**: 📝 "Created"
- **edited**: ✏️ "Edited" (with change summary)
- **commented**: 💬 "Added comment"
- **deleted**: 🗑️ "Deleted"
- **shared**: 🔗 "Shared with..."
- **restored**: ↩️ "Restored from trash"
- **invited**: 👥 "Invited..."

**States**:
- **Normal**: Static timeline
- **Hover**: Item background highlight, more details visible
- **Expandable**: "Show details" for diff view
- **Loading**: Spinner while fetching more history

**Accessibility**:
- `role="region"`, `aria-label="Activity Log"`
- Items: `role="listitem"` or `<article>`
- Timestamps: `<time>` element with `datetime`
- Action types: Clear description (not just icon)
- Load more: Button with `aria-label="Load earlier history"`

**Code Example**:
```tsx
export function ActivityTimeline({ activities }: ActivityTimelineProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const groupedByDate = groupActivitiesByDate(activities);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      await fetchMoreActivities();
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="space-y-6 p-4">
      {Object.entries(groupedByDate).map(([date, dayActivities]) => (
        <div key={date}>
          {/* Date header */}
          <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-4">
            {formatDate(date)}
          </h3>

          {/* Activity items */}
          <div className="space-y-4 relative">
            {/* Timeline line */}
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gradient-to-b from-indigo-500 to-transparent" />

            {dayActivities.map((activity, index) => (
              <article
                key={activity.id}
                className="ml-16 relative"
              >
                {/* Timeline circle */}
                <div className="absolute -left-10 top-0.5 w-6 h-6 rounded-full bg-indigo-500 border-4 border-white dark:border-zinc-800" />

                {/* Timestamp */}
                <time className="text-xs text-zinc-500 dark:text-zinc-400">
                  {formatTime(activity.timestamp)}
                </time>

                {/* Action */}
                <div className="mt-1 flex items-center gap-2">
                  <img
                    src={activity.user.avatar}
                    alt={activity.user.name}
                    className="w-6 h-6 rounded-full"
                  />
                  <div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      <span className="font-semibold">{activity.user.name}</span>
                      {' '}{getActionLabel(activity.action)} {' '}
                      <span className="text-indigo-600 dark:text-indigo-400">
                        {activity.target}
                      </span>
                    </p>
                    
                    {activity.metadata?.description && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                        {activity.metadata.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Expandable details */}
                {activity.metadata?.diff && (
                  <button
                    onClick={() =>
                      setExpanded(expanded === activity.id ? null : activity.id)
                    }
                    className="text-xs text-indigo-600 dark:text-indigo-400 mt-2 hover:underline"
                  >
                    {expanded === activity.id ? 'Hide' : 'Show'} changes
                  </button>
                )}

                {expanded === activity.id && activity.metadata?.diff && (
                  <Diff diff={activity.metadata.diff} />
                )}
              </article>
            ))}
          </div>
        </div>
      ))}

      {/* Load more button */}
      <button
        onClick={handleLoadMore}
        disabled={loadingMore}
        className="w-full py-2 text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
        aria-label="Load earlier activity"
      >
        {loadingMore ? 'Loading...' : 'Load earlier history'}
      </button>
    </div>
  );
}
```

---

## 4. Real-Time Presence Indicators

### 4.1 Who's Editing (Live Status)

**Purpose**: Show active editors and their real-time cursor positions.

**Visual Examples**:

**In Sidebar** (Compact):
```
┌─────────────────┐
│ Collaborators   │
├─────────────────┤
│ 👤 Sarah Chen   │  Editing now
│ 🟢 (live cursor) │
│                 │
│ 👤 John Smith   │  Viewed 2m ago
│ ⚪ (offline)     │
└─────────────────┘
```

**In Editor Header**:
```
┌────────────────────────────────────────┐
│ [👤] 👤 Sarah Chen is editing now...   │
└────────────────────────────────────────┘
```

**On Canvas/Drawing**:
```
Excalidraw with:
- Color-coded cursors per user
- Username labels
- Real-time draw strokes
- Color-coded selection boxes
```

**Component Props**:
```typescript
interface PresenceIndicator {
  userId: string;
  user: User;
  status: 'editing' | 'viewing' | 'offline';
  lastSeen: Date;
  cursorPosition?: { x: number; y: number };
  color: string;
  selection?: Element[];
}

interface CollaboratorsProps {
  collaborators: PresenceIndicator[];
  currentUserId: string;
  variant?: 'compact' | 'expanded' | 'avatarOnly';
}
```

**Specifications**:

| Element | Size | Notes |
|---------|------|-------|
| Avatar | 32px | With status dot |
| Status dot | 8px | Green (editing), Gray (offline) |
| Username | 14px | Abbreviated if needed |
| Cursor label | 10px | Hover to show name |
| Cursor indicator | 1-2px | Thin line, user color |
| Selection box | 2px | Border, user color, dashed |

**States**:
- **Active (Editing)**: Green dot, real-time cursor, selection visible
- **Viewing**: Yellow/orange dot, no cursor/selection
- **Offline**: Gray dot, "Viewed X minutes ago"
- **Hover**: Show full name, role, email

**Real-Time Updates**:
- Cursor position: 100ms throttle (smooth movement)
- Selection changes: Immediate broadcast
- Typing indicator: "Sarah is typing..."
- Status changes: Immediate (online/offline)

**Accessibility**:
- Status conveyed by dot color AND text
- Cursor labels: `aria-label="Sarah's cursor"`
- Status updates: `aria-live="polite"`
- Keyboard accessible: Focus through collaborators

**Code Example**:
```tsx
export function CollaboratorsPanel({
  collaborators,
  currentUserId,
}: CollaboratorsPanelProps) {
  return (
    <div className="p-4 border-t border-zinc-200 dark:border-zinc-800">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
        Collaborators ({collaborators.length})
      </h3>
      <div className="space-y-2">
        {collaborators
          .filter((c) => c.userId !== currentUserId)
          .map((collaborator) => (
            <div
              key={collaborator.userId}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
              role="status"
              aria-label={`${collaborator.user.name} ${collaborator.status}`}
            >
              <div className="relative">
                <img
                  src={collaborator.user.avatar}
                  alt={collaborator.user.name}
                  className="w-8 h-8 rounded-full"
                  style={{ borderColor: collaborator.color, borderWidth: '2px' }}
                />
                <div
                  className={cn(
                    'absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border border-white dark:border-zinc-800',
                    {
                      'bg-green-500': collaborator.status === 'editing',
                      'bg-yellow-500': collaborator.status === 'viewing',
                      'bg-gray-400': collaborator.status === 'offline',
                    }
                  )}
                  aria-hidden="true"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                  {collaborator.user.name}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {collaborator.status === 'editing' && 'Editing now'}
                  {collaborator.status === 'viewing' && 'Viewing'}
                  {collaborator.status === 'offline' &&
                    `Viewed ${formatRelativeTime(collaborator.lastSeen)}`}
                </p>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

// In editor header
export function EditorHeader({ activeEditor, collaborators }: EditorHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4 p-4 border-b border-zinc-200 dark:border-zinc-800">
      <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        Note Title
      </h1>

      {activeEditor && (
        <div
          className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-50 dark:bg-green-500/15 text-sm text-green-700 dark:text-green-400"
          role="status"
          aria-live="polite"
        >
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <img
            src={activeEditor.avatar}
            alt={activeEditor.name}
            className="w-5 h-5 rounded-full"
          />
          <span>{activeEditor.name} is editing now</span>
        </div>
      )}

      {/* Collaborators avatars */}
      <div className="flex -space-x-2">
        {collaborators.slice(0, 3).map((collab) => (
          <img
            key={collab.userId}
            src={collab.user.avatar}
            alt={collab.user.name}
            title={collab.user.name}
            className="w-8 h-8 rounded-full border-2 border-white dark:border-zinc-800"
            style={{ backgroundColor: collab.color }}
          />
        ))}
        {collaborators.length > 3 && (
          <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-700 border-2 border-white dark:border-zinc-800 flex items-center justify-center text-xs font-semibold text-zinc-600 dark:text-zinc-300">
            +{collaborators.length - 3}
          </div>
        )}
      </div>
    </header>
  );
}
```

---

## 5. Permission Badges & Role Indicators

### 5.1 Role Badge Specifications

**Purpose**: Indicate user permissions and role within the document.

**Visual Examples**:
```
👤 Sarah Chen       Owner
👤 John Smith       Editor
👤 Maria Lopez      Viewer
```

**Badge Variants**:

| Role | Color | Icon | Permissions |
|------|-------|------|-------------|
| **Owner** | Indigo | 👑 | Full control, invite, delete |
| **Editor** | Blue | ✏️ | Create, edit, comment, delete own |
| **Viewer** | Gray | 👁️ | View, comment (optional) |
| **Commenter** | Amber | 💬 | View, comment only |

**Specifications**:

| Element | Size | Notes |
|---------|------|-------|
| Badge | 16px height | Inline text |
| Padding | 4px 8px | Compact |
| Border radius | 4px | Small |
| Font size | 11px | Small text |
| Font weight | 600 | Bold |

**States**:
- **Normal**: Static badge
- **Hover**: Tooltip with full permission list
- **Self**: Special indicator (e.g., "you")

**Accessibility**:
- Badge text clearly identifies role
- Tooltip with expanded permissions on hover
- `aria-label="Editor - can create and edit"` on role indicator

**Code Example**:
```tsx
export function RoleBadge({ role, userId, currentUserId }: RoleBadgeProps) {
  const roleConfig = {
    owner: {
      label: 'Owner',
      icon: <Crown size={12} />,
      color: 'indigo',
      permissions: ['view', 'edit', 'delete', 'share', 'invite'],
    },
    editor: {
      label: 'Editor',
      icon: <Edit size={12} />,
      color: 'blue',
      permissions: ['view', 'edit', 'comment', 'delete_own'],
    },
    viewer: {
      label: 'Viewer',
      icon: <Eye size={12} />,
      color: 'gray',
      permissions: ['view'],
    },
    commenter: {
      label: 'Commenter',
      icon: <MessageCircle size={12} />,
      color: 'amber',
      permissions: ['view', 'comment'],
    },
  };

  const config = roleConfig[role];
  const isCurrentUser = userId === currentUserId;

  return (
    <div className="group relative">
      <Badge
        variant={config.color}
        className="text-xs font-semibold flex items-center gap-1"
      >
        {config.icon}
        {config.label}
        {isCurrentUser && ' (you)'}
      </Badge>

      {/* Tooltip */}
      <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block bg-zinc-900 dark:bg-zinc-800 text-white dark:text-zinc-100 text-xs rounded px-2 py-1 w-max z-10">
        <div className="font-semibold mb-1">{config.label}</div>
        <ul className="space-y-0.5">
          {config.permissions.map((perm) => (
            <li key={perm}>✓ {permissionLabel(perm)}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
```

---

## 6. Share & Invite UI

### 6.1 Share Dialog

**Visual Structure**:
```
┌────────────────────────────────────────┐
│ Share                           [×]    │
├────────────────────────────────────────┤
│ Share link                             │
│ [🔗 Copy link]  [🔒 Change access]    │
│ Access: Viewers can view only          │
│                                        │
│ Add people                             │
│ [@Search by name or email...     ]     │
│                                        │
│ Shared with                            │
│ ┌──────────────────────────────────┐  │
│ │ 👤 Sarah Chen       Owner    [×]  │  │
│ │ 👤 John Smith       Editor   [⋯]  │  │
│ │ 👤 Maria Lopez      Viewer   [⋯]  │  │
│ └──────────────────────────────────┘  │
│                                        │
│         [Share]                        │
└────────────────────────────────────────┘
```

**Specifications**:
- Share link with copy button
- Access level selector dropdown
- User search/invite input
- List of shared users with role dropdown
- Remove button (X) per user

---

This collaboration UI specification ensures seamless real-time collaboration experiences with clear communication about who's doing what and when in LuminaLearn.
