import { CostIcon, StatIcon } from "@/components/ui/icons";
import { RunningNumber } from "@/components/ui/running-number";
import { getDps, type Build } from "@/lib/game/loadout";
import { STATS, type Stat } from "@/lib/game/stats";
import type { Unit, UnitStats } from "@/lib/game/units";

type Row = {
  id: string;
  label: string;
  stat: Stat;
  base: string;
  result: string;
};

/**
 * The panel's rows without the cost, which has a section to itself. A row for
 * ATK or range against one kind of target follows the stat it belongs to.
 */
function getRows(base: UnitStats, { stats, versus }: Build): Row[] {
  return STATS.filter((stat) => stat.key !== "cost").flatMap((stat) => [
    {
      id: stat.key,
      label: stat.label,
      stat,
      base: stat.format(base),
      result: stat.format(stats),
    },
    ...versus
      .filter((entry) => entry.stat === stat.key)
      .map(({ against, value }) => ({
        id: `${stat.key}-${against}`,
        label: `${stat.label} vs ${against}`,
        stat,
        base: stat.format(base),
        result: stat.format({ ...stats, [stat.key]: value }),
      })),
  ]);
}

/**
 * Damage per second, which the game's panel does not have: for one unit, and
 * for the whole squad where it has more than one. Where the loadout sets the
 * ATK against one kind of target apart, so is the damage.
 */
function getDpsRows(base: UnitStats, { stats, versus }: Build): Row[] {
  const stat = STATS.find(({ key }) => key === "attack");
  if (!stat) return [];

  const size = base.unitCount;
  const attacks = [
    { id: "dps", label: "DPS", base: base.attack, result: stats.attack },
    ...versus
      .filter((entry) => entry.stat === "attack")
      .map(({ against, value }) => ({
        id: `dps-${against}`,
        label: `DPS vs ${against}`,
        base: base.attack,
        result: value,
      })),
  ];
  const sizes =
    size > 1
      ? [
          { units: 1, suffix: ", one unit" },
          { units: size, suffix: `, squad of ${size}` },
        ]
      : [{ units: 1, suffix: "" }];

  return attacks.flatMap((attack) =>
    sizes.map(({ units, suffix }) => ({
      id: `${attack.id}-${units}`,
      label: `${attack.label}${suffix}`,
      stat,
      base: String(getDps(base, units)),
      result: String(getDps({ ...stats, attack: attack.result }, units)),
    })),
  );
}

function ResultRow({ label, stat, base, result }: Row) {
  const changed = base !== result;
  // The target is a few words where the rest are numbers. While it is
  // unchanged it is written once, across both columns.
  const once = stat.key === "target" && !changed;

  return (
    <tr className={changed ? "text-white" : "text-ice"}>
      <th scope="row" className="text-left font-normal uppercase">
        <span className="flex items-center gap-2.5">
          <StatIcon
            stat={stat}
            className={`mx-0.5 size-6 ${changed ? "" : "text-sky"}`}
          />
          {label}
        </span>
      </th>
      {!once && (
        <td className="pl-3 text-right text-base whitespace-nowrap text-text-dim tabular-nums">
          {base}
        </td>
      )}
      <td
        colSpan={once ? 2 : undefined}
        className="pl-3 text-right whitespace-nowrap"
      >
        <RunningNumber value={result} />
      </td>
    </tr>
  );
}

type LabResultProps = {
  unit: Unit;
  build: Build;
};

/** The unit's panel beside its plain numbers, and what the loadout costs. */
export function LabResult({ unit, build }: LabResultProps) {
  const { lines, total, unpriced } = build.cost;

  return (
    <>
      <table className="w-full border-separate border-spacing-y-1 text-xl">
        <thead className="text-base text-text-dim">
          <tr>
            <th scope="col" className="sr-only">
              Stat
            </th>
            <th scope="col" className="pl-3 text-right font-normal">
              Base
            </th>
            <th scope="col" className="pl-3 text-right font-normal">
              Result
            </th>
          </tr>
        </thead>
        <tbody>
          {getRows(unit.stats, build).map((row) => (
            <ResultRow key={row.id} {...row} />
          ))}
        </tbody>
        {/* Not rows of the game's panel, so they stand apart from it. */}
        <tbody>
          <tr>
            <th
              scope="rowgroup"
              colSpan={3}
              className="border-t border-edge/60 pt-2.5 text-left text-base font-normal text-text-dim"
            >
              Damage per second: ATK over the attack interval
            </th>
          </tr>
          {getDpsRows(unit.stats, build).map((row) => (
            <ResultRow key={row.id} {...row} />
          ))}
        </tbody>
      </table>
      <p className="mt-1.5 text-base text-text-dim">
        The ATK is that of one hit. A unit that fires several in one attack,
        or whose beam grows as it holds, deals more than this.
      </p>

      <div className="mt-4 border-t border-edge/60 pt-3">
        <div className="flex items-center justify-between gap-4 text-2xl font-semibold uppercase text-credit">
          <h3>Total cost</h3>
          <p className="flex items-center gap-2">
            <CostIcon className="size-7" />
            <RunningNumber value={total} />
          </p>
        </div>
        <dl className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1">
          {lines.map(({ label, detail, amount }) => (
            <div key={label} className="contents">
              <dt className="text-text">
                {label}
                {detail && <span className="text-text-dim"> ({detail})</span>}
              </dt>
              <dd
                className={`text-right ${
                  amount > 0 ? "text-credit-soft" : "text-text-dim"
                }`}
              >
                <RunningNumber value={amount} />
              </dd>
            </div>
          ))}
        </dl>

        {unpriced.length > 0 && (
          <p className="mt-3 text-base text-text-dim">
            {unpriced.map((item) => item.name).join(" and ")}{" "}
            {unpriced.length > 1 ? "are" : "is"} not sold as a card, so{" "}
            {unpriced.length > 1 ? "they add" : "it adds"} nothing to the
            total.
          </p>
        )}
      </div>
    </>
  );
}
