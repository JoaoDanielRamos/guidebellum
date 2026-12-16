import type { ReactNode } from "react";
import { Frame } from "@/components/ui/frame";

/**
 * The frame of the sign-in pages: the game's own sign-in screen on the left,
 * with no words on it, and the page's content on the right. On a narrow
 * screen the picture is a short band above the content.
 */
export function AuthPanel({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl py-4">
      <Frame className="grid md:grid-cols-2">
        <div className="relative isolate h-40 overflow-hidden bg-panel md:h-auto md:min-h-136">
          {/* Served as it is, in the two sizes it is drawn at: the host resizes only so many pictures a month. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/site/login-960.jpg"
            srcSet="/site/login-960.jpg 960w, /site/login-1920.jpg 1920w"
            sizes="(min-width: 48rem) 75rem, 100vw"
            width={1920}
            height={1080}
            alt=""
            decoding="async"
            fetchPriority="high"
            className="absolute inset-0 -z-10 size-full object-cover object-[40%_30%] md:object-[40%_50%]"
          />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-linear-to-t from-void/80 to-transparent" />
          <div className="absolute inset-y-0 right-0 -z-10 hidden w-24 bg-linear-to-l from-panel/70 to-transparent md:block" />
        </div>

        <div className="p-6 sm:p-8">{children}</div>
      </Frame>
    </div>
  );
}
