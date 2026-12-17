"use client";

import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, type ReactNode } from "react";
import { DESCRIPTION_LOOK } from "@/components/strategies/description";
import {
  BoldIcon,
  BulletsIcon,
  HeadingIcon,
  ItalicIcon,
  NumbersIcon,
} from "@/components/ui/icons";
import { HEADING, readDescription } from "@/lib/strategies/description";

/** Only what `lib/strategies/description.ts` keeps can be put in. */
const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [HEADING] },
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    link: false,
    strike: false,
    underline: false,
    // It would add an empty line under every list that ends a description.
    trailingNode: false,
  }),
];

function ToolButton({
  label,
  on,
  onClick,
  children,
}: {
  label: string;
  /** Whether the words the cursor is in have it. */
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={on}
      // The cursor and what is picked stay where they are in the text.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="grid size-8 place-items-center border border-transparent text-text-dim transition-colors hover:text-white aria-pressed:border-edge-bright aria-pressed:bg-signal-deep/50 aria-pressed:text-white"
    >
      {children}
    </button>
  );
}

type DescriptionEditorProps = {
  /** A description as it is kept. See `lib/strategies/description.ts`. */
  value: string;
  onChange: (value: string) => void;
  /** Whether the cursor starts in it. */
  autoFocus?: boolean;
  placeholder?: string;
  /** The id of the box the text is typed in. */
  id: string;
  label: string;
  invalid: boolean;
};

/**
 * Where a description is written, looking as it will on the strategy's page.
 * It fills what is around it, and the text scrolls in there. It brings the
 * editor's library, so it is only loaded where it is needed.
 */
export default function DescriptionEditor({
  value,
  onChange,
  autoFocus = false,
  placeholder,
  id,
  label,
  invalid,
}: DescriptionEditorProps) {
  // What this editor last said it holds. Any other value came from outside.
  const told = useRef(value);

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: readDescription(value),
    autofocus: autoFocus && "end",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        ...(invalid && { "aria-invalid": "true" }),
        // What is written here is no business of the analytics.
        class: `${DESCRIPTION_LOOK} ph-no-capture block h-full overflow-y-auto px-4 pt-3 pb-1 text-lg text-text outline-none [scrollbar-color:var(--color-edge)_transparent] [scrollbar-width:thin]`,
      },
    },
    onUpdate: ({ editor }) => {
      told.current = editor.isEmpty ? "" : JSON.stringify(editor.getJSON());
      onChange(told.current);
    },
  });

  const now = useEditorState({
    editor,
    selector: ({ editor }) => ({
      empty: editor?.isEmpty ?? value === "",
      bold: editor?.isActive("bold") ?? false,
      italic: editor?.isActive("italic") ?? false,
      heading: editor?.isActive("heading") ?? false,
      bullets: editor?.isActive("bulletList") ?? false,
      numbers: editor?.isActive("orderedList") ?? false,
    }),
  });

  // New Strategy takes the words away from outside the editor, and Undo after
  // it brings them back.
  useEffect(() => {
    if (!editor || value === told.current) return;

    told.current = value;
    editor.commands.setContent(readDescription(value), { emitUpdate: false });
  }, [editor, value]);

  const change = () => editor!.chain().focus();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        role="toolbar"
        aria-label={`${label} formatting`}
        className="flex flex-wrap gap-0.5 border-b border-edge/60 px-2.5 pb-2"
      >
        <ToolButton
          label="Bold"
          on={now?.bold ?? false}
          onClick={() => change().toggleBold().run()}
        >
          <BoldIcon className="size-5" />
        </ToolButton>
        <ToolButton
          label="Italic"
          on={now?.italic ?? false}
          onClick={() => change().toggleItalic().run()}
        >
          <ItalicIcon className="size-5" />
        </ToolButton>
        <ToolButton
          label="Heading"
          on={now?.heading ?? false}
          onClick={() => change().toggleHeading({ level: HEADING }).run()}
        >
          <HeadingIcon className="size-5" />
        </ToolButton>
        <ToolButton
          label="Bulleted list"
          on={now?.bullets ?? false}
          onClick={() => change().toggleBulletList().run()}
        >
          <BulletsIcon className="size-5" />
        </ToolButton>
        <ToolButton
          label="Numbered list"
          on={now?.numbers ?? false}
          onClick={() => change().toggleOrderedList().run()}
        >
          <NumbersIcon className="size-5" />
        </ToolButton>
      </div>
      {/* The panel's corner is cut, and the text ends over it. */}
      <div className="relative mb-3 min-h-0 flex-1">
        {now?.empty && placeholder && (
          <p
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 z-1 px-4 pt-3 text-lg leading-relaxed text-text-dim/60"
          >
            {placeholder}
          </p>
        )}
        <EditorContent editor={editor} className="h-full" />
      </div>
    </div>
  );
}
