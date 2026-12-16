"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { VoteControl } from "@/components/strategies/vote-control";
import { FAILED } from "@/lib/accounts/auth-client";
import { withNext } from "@/lib/accounts/rules";
import { useSignedInHint } from "@/lib/accounts/signed-in-hint";
import type { OwnVote } from "@/lib/server/votes";
import { track } from "@/lib/site/analytics";
import { myVotes, vote } from "@/lib/strategies/actions";
import { MY_VOTES_MAX, type Vote } from "@/lib/strategies/rules";
import { keepScore, keptScores } from "@/lib/strategies/voted-scores";

const OWN = "You cannot vote on your own strategy";

/** What a page holds about the visitor's votes, each part by strategy. */
type Held = {
  /** How the visitor stands to each strategy the server has answered about. */
  votes: Record<string, OwnVote | 0>;
  /** The scores the visitor's own votes ended on, which the page's are behind. */
  scores: Record<string, number>;
  /** Why the last vote on a strategy was not taken. */
  problems: Record<string, string>;
  /** The strategies the server was asked about and gave no answer on. */
  unanswered: Record<string, true>;
};

type Votes = Held & {
  signedIn: boolean;
  /** Casts a vote on a strategy that shows this score and this vote. */
  cast: (id: string, value: Vote, mine: Vote, shown?: number) => void;
};

const NOTHING: Held = { votes: {}, scores: {}, problems: {}, unanswered: {} };

const VotesContext = createContext<Votes>({
  ...NOTHING,
  signedIn: false,
  cast: () => {},
});

type MyVotesProps = {
  /** The strategies on the page. More can come, and are then asked about. */
  ids: string[];
  children: ReactNode;
};

/**
 * The visitor's own votes on the strategies of a page, for the controls
 * inside. How the visitor stands to each is asked of the server once the
 * page is open, and only of a browser that someone signed in on, so the
 * page itself stays the same for everyone. A vote shows at once, and is
 * put right by the server's answer: the score it gives, or why it took
 * none.
 */
export function MyVotes({ ids, children }: MyVotesProps) {
  const router = useRouter();
  const signedIn = useSignedInHint();
  const [held, setHeld] = useState(NOTHING);
  /** The strategies the server was asked about, answered or not yet. */
  const asked = useRef(new Set<string>());
  /** The strategies with a vote on its way: a press on one is left out. */
  const busy = useRef(new Set<string>());
  const key = ids.join(",");

  useEffect(() => {
    if (!signedIn) return;

    const missing = key.split(",").filter((id) => id && !asked.current.has(id));

    for (let at = 0; at < missing.length; at += MY_VOTES_MAX) {
      const some = missing.slice(at, at + MY_VOTES_MAX);
      for (const id of some) asked.current.add(id);

      // An answer is about strategies, whatever the page shows by then, and
      // a vote cast before it came stands over it.
      myVotes(some).then(
        (answer) =>
          setHeld((now) => ({
            ...now,
            votes: {
              ...Object.fromEntries(some.map((id) => [id, answer[id] ?? 0])),
              ...now.votes,
            },
            scores: { ...keptScores(), ...now.scores },
          })),
        // Without an answer the page is as anyone sees it, and may ask again.
        () => {
          for (const id of some) asked.current.delete(id);
          setHeld((now) => ({
            ...now,
            unanswered: {
              ...now.unanswered,
              ...Object.fromEntries(some.map((id) => [id, true as const])),
            },
          }));
        },
      );
    }
  }, [key, signedIn]);

  const cast = useCallback(
    (id: string, value: Vote, mine: Vote, shown?: number) => {
      if (!signedIn) {
        const { pathname, search } = window.location;
        router.push(withNext("/sign-in", pathname + search));
        return;
      }
      if (busy.current.has(id)) return;
      busy.current.add(id);

      const put = (ownVote: Vote, score?: number, problem?: string) =>
        setHeld((now) => {
          const problems = { ...now.problems };
          if (problem) problems[id] = problem;
          else delete problems[id];

          return {
            ...now,
            votes: { ...now.votes, [id]: ownVote },
            scores:
              score === undefined ? now.scores : { ...now.scores, [id]: score },
            problems,
          };
        });

      put(value, shown === undefined ? undefined : shown + value - mine);
      vote(id, value)
        .then(
          (answer) => {
            if ("error" in answer) {
              put(mine, shown, answer.error);
              return;
            }

            put(value, answer.score);
            keepScore(id, answer.score);
            track("strategy_voted", { value });
          },
          () => put(mine, shown, FAILED),
        )
        .finally(() => busy.current.delete(id));
    },
    [router, signedIn],
  );

  const votes = useMemo(
    () => ({ ...(signedIn ? held : NOTHING), signedIn, cast }),
    [held, signedIn, cast],
  );

  return <VotesContext value={votes}>{children}</VotesContext>;
}

/** How the visitor stands to a strategy, as far as the page knows. */
export function useOwnVote(id: string) {
  const { signedIn, votes, problems, unanswered } = use(VotesContext);
  const ownVote = votes[id];

  return {
    signedIn,
    /** Whether the server has answered about this strategy. */
    known: ownVote !== undefined,
    /** Whether its answer is still on the way, for a visitor it is asked for. */
    waiting: signedIn && ownVote === undefined && !unanswered[id],
    own: ownVote === "own",
    mine: (ownVote === 1 || ownVote === -1 ? ownVote : 0) as Vote,
    /** Why the visitor's last vote on it was not taken. */
    problem: problems[id],
  };
}

type VotingProps = {
  id: string;
  /** The score as the page has it, which can be a few minutes old. */
  score?: number;
  size: "small" | "large";
  /** See `VoteControl`. */
  across?: boolean;
};

/** A strategy's score with the visitor's vote on it, inside `MyVotes`. */
export function Voting({ id, score, size, across }: VotingProps) {
  const { scores, cast } = use(VotesContext);
  const { own, mine } = useOwnVote(id);
  const shown = scores[id] ?? score;

  return (
    <VoteControl
      score={shown}
      mine={mine}
      size={size}
      across={across}
      disabled={own ? OWN : undefined}
      onVote={(value) => cast(id, value, mine, shown)}
    />
  );
}

/** Why the visitor's last vote on a strategy was not taken, if it was not. */
export function VoteProblem({
  id,
  className = "",
}: {
  id: string;
  className?: string;
}) {
  const { problem } = useOwnVote(id);

  return (
    <p
      role="alert"
      className={`text-base text-red-300 empty:hidden ${className}`}
    >
      {problem}
    </p>
  );
}
