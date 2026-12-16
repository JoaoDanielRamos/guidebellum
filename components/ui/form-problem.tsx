type FormProblemProps = {
  /** What is wrong, or nothing. */
  problem?: string;
  /** Set where its line is there, and empty, while nothing is wrong. */
  always?: boolean;
  className?: string;
};

/** Why something that was asked for could not be done. */
export function FormProblem({
  problem,
  always = false,
  className = "",
}: FormProblemProps) {
  if (!problem && !always) return null;

  return (
    <p role="alert" className={`text-base text-red-300 ${className}`}>
      {problem}
    </p>
  );
}
