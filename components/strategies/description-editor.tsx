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

/** How the editor stands in what is around it. */
const LOOKS = {
  /** A box of its own, as a form has for every field. */
  field: {
    all: "",
    tools: "gap-1 border border-b-0 border-edge bg-panel/60 p-1",
    body: "",
    text: "max-h-96 min-h-40 py-2",
    asks: "border border-transparent px-3 py-2 text-text-dim/50",
  },
  /** No box: it fills the panel around it, and the text scrolls in there. */
  panel: {
    all: "flex min-h-0 flex-1 flex-col",
    tools: "gap-0.5 border-b border-edge/60 px-2.5 pb-2",
    // The panel's corner is cut, and the text ends over it.
    body: "mb-3 min-h-0 flex-1",
    text: "h-full px-4 pt-3 pb-1 text-lg text-text outline-none [scrollbar-color:var(--color-edge)_transparent] [scrollbar-width:thin]",
    asks: "px-4 pt-3 text-text-dim/60",
  },
};

type DescriptionEditorProps = {
  look?: keyof typeof LOOKS;
  /** A description as it is kept. See `lib/strategies/description.ts`. */
  value: string;
  onChange: (value: string) => void;
  /** Whether the cursor starts in it. */
  autoFocus?: boolean;
  placeholder?: string;
  /** What `FieldFrame` gives an input, for the box the text is typed in. */
  field: { id: string; className: string; "aria-describedby"?: string };
  label: string;
  invalid: boolean;
};

/**
 * Where a description is written, looking as it will on the strategy's page.
 * It brings the editor's library, so it is only loaded where it is needed, by
 * `DescriptionField`.
 */
export default function DescriptionEditor({
  look = "field",
  value,
  onChange,
  autoFocus = false,
  placeholder,
  field,
  label,
  invalid,
}: DescriptionEditorProps) {
  const { all, tools, body, text, asks } = LOOKS[look];
  // What this editor last said it holds. Any other value came from outside.
  const told = useRef(value);

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: readDescription(value),
    autofocus: autoFocus && "end",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        id: field.id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        ...(field["aria-describedby"] && {
          "aria-describedby": field["aria-describedby"],
        }),
        ...(invalid && { "aria-invalid": "true" }),
        // What is written here is no business of the analytics.
        class: `${field.className} ${DESCRIPTION_LOOK} ${text} ph-no-capture block overflow-y-auto`,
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
    <div className={all}>
      <div
        role="toolbar"
        aria-label={`${label} formatting`}
        className={`flex flex-wrap ${tools}`}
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
      <div className={`relative ${body}`}>
        {now?.empty && placeholder && (
          <p
            aria-hidden
            className={`pointer-events-none absolute inset-x-0 top-0 z-1 text-lg leading-relaxed ${asks}`}
          >
            {placeholder}
          </p>
        )}
        <EditorContent editor={editor} className="h-full" />
      </div>
    </div>
  );
}
