type FormProblemProps = {
  /** What is wrong, or nothing. */
  problem?: string;
  /** Set where its line is kept free while nothing is wrong. */
  keepsPlace?: boolean;
};

/** Why a form could not be sent, said under its fields. */
export function FormProblem({ problem, keepsPlace = false }: FormProblemProps) {
  if (!problem && !keepsPlace) return null;

  return (
    <p role="alert" className="text-base text-red-300">
      {problem}
    </p>
  );
}
