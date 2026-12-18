import { AlertTriangle, Crosshair, Sparkles, TrendingUp } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../../hooks/useApp'
import {
  generateWeakKeyDrill,
  getMostImprovedKeys,
  getTopSubstitution,
  getWeakestKeys,
  labelForKey,
} from '../../services/analytics/keyStats'
import { formatDecimal } from '../../utils/format'
import { ProgressBar } from '../ui/ProgressBar'

function KeyCap({ label }: { label: string }) {
  return (
    <span className="kbd inline-flex min-w-8 items-center justify-center px-2 py-1 font-mono text-sm font-semibold text-white">
      {label}
    </span>
  )
}

export function KeyInsights() {
  const { data } = useApp()
  const weakest = useMemo(() => getWeakestKeys(data.keyStats, 5), [data.keyStats])
  const improved = useMemo(() => getMostImprovedKeys(data.keyStats, 5), [data.keyStats])
  const drill = useMemo(() => generateWeakKeyDrill(data.keyStats), [data.keyStats])
  const practiced = useMemo(() => {
    return Object.entries(data.keyStats)
      .filter(([, stat]) => stat.attempts > 0)
      .sort((a, b) => b[1].attempts - a[1].attempts || a[0].localeCompare(b[0]))
      .slice(0, 12)
      .map(([key, stat]) => {
        const sub = getTopSubstitution(stat)
        return {
          key,
          label: labelForKey(key),
          attempts: stat.attempts,
          correct: stat.correct,
          incorrect: stat.incorrect,
          accuracy: (stat.correct / stat.attempts) * 100,
          sub,
        }
      })
  }, [data.keyStats])

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-300" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-100">Weakest keys</h3>
            <span className="ml-auto text-[11px] text-slate-500">Ranked by accuracy</span>
          </div>
          {weakest.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              No weak keys to report yet. A key is listed only after at least 4 attempts and at least
              one mistake, so this space stays honest until there is real data.
            </p>
          ) : (
            <ul className="mt-3.5 space-y-3">
              {weakest.map((item) => (
                <li key={item.key} className="rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <KeyCap label={item.label} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold tabular-nums text-white">
                          {formatDecimal(item.accuracy, 1)}% accuracy
                        </span>
                        <span className="text-[11px] tabular-nums text-slate-500">
                          {item.correct}/{item.attempts} correct
                        </span>
                      </div>
                      <ProgressBar
                        value={item.accuracy}
                        max={100}
                        color={item.accuracy < 80 ? '#f87171' : item.accuracy < 92 ? '#fbbf24' : '#34d399'}
                        height={5}
                        className="mt-1.5"
                        label={`${item.label} accuracy`}
                      />
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-slate-400">
                      {item.finger} finger
                    </span>
                    {item.topSubstitution && (
                      <span className="rounded-full border border-red-300/20 bg-red-400/10 px-2 py-0.5 text-red-200">
                        Pressed <span className="font-mono font-semibold">{item.topSubstitution.label}</span> instead{' '}
                        {item.topSubstitution.count}×
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{item.tip}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-4">
          <section className="panel p-5">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-100">Most improved keys</h3>
              <span className="ml-auto text-[11px] text-slate-500">Recent vs earlier</span>
            </div>
            {improved.length === 0 ? (
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                Not enough history yet. Improvement compares each key&apos;s latest attempts against
                its earlier attempts; keys need at least 10 attempts before a trend is reported.
              </p>
            ) : (
              <ul className="mt-3.5 space-y-2">
                {improved.map((item) => (
                  <li
                    key={item.key}
                    className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-black/20 px-3.5 py-2.5"
                  >
                    <KeyCap label={item.label} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold tabular-nums text-emerald-300">
                        +{formatDecimal(item.improvement, 1)} pts
                      </p>
                      <p className="text-[11px] tabular-nums text-slate-500">
                        {formatDecimal(item.previousAccuracy, 0)}% → {formatDecimal(item.recentAccuracy, 0)}% recent
                        accuracy · {item.attempts} attempts
                      </p>
                    </div>
                    <Sparkles className="h-4 w-4 shrink-0 text-emerald-300/70" aria-hidden="true" />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel relative overflow-hidden p-5">
            <div className="flex items-center gap-2">
              <Crosshair className="h-4 w-4 text-rose-300" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-100">Personalized weak-key drill</h3>
            </div>
            {drill ? (
              <>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{drill.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500">Focus keys:</span>
                  {drill.keys.map((key) => (
                    <KeyCap key={key} label={labelForKey(key)} />
                  ))}
                </div>
                <Link to="/practice" state={{ startDrill: true }} className="btn btn-violet mt-4 w-full">
                  <Crosshair className="h-4 w-4" aria-hidden="true" />
                  Practice weak keys
                </Link>
              </>
            ) : (
              <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                Complete a few arcade or practice sessions first. Once specific keys show repeated
                mistakes, a drill made of key pairs and real words using those keys will unlock
                here and on the Practice page.
              </p>
            )}
          </section>
        </div>
      </div>

      <section className="panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-100">Per-key breakdown</h3>
          <span className="text-[11px] text-slate-500">
            Expected-key attempts · top 12 most practiced keys
          </span>
        </div>
        {practiced.length === 0 ? (
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            No keystroke data recorded yet. Typing in arcade or practice sessions automatically
            builds per-key attempts, accuracy and substitution statistics on this device.
          </p>
        ) : (
          <div className="scroll-thin mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-slate-500">
                  <th className="pb-2 pr-3 font-semibold">Key</th>
                  <th className="pb-2 pr-3 text-right font-semibold">Attempts</th>
                  <th className="pb-2 pr-3 text-right font-semibold">Correct</th>
                  <th className="pb-2 pr-3 text-right font-semibold">Incorrect</th>
                  <th className="pb-2 pr-3 text-right font-semibold">Accuracy</th>
                  <th className="pb-2 font-semibold">Most common substitution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {practiced.map((row) => (
                  <tr key={row.key}>
                    <td className="py-2 pr-3">
                      <span className="kbd inline-flex min-w-7 justify-center px-1.5 py-0.5 font-mono font-semibold text-white">
                        {row.label}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums text-slate-300">{row.attempts}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-emerald-300">{row.correct}</td>
                    <td className="py-2 pr-3 text-right tabular-nums text-red-300">{row.incorrect}</td>
                    <td className="py-2 pr-3 text-right tabular-nums font-semibold text-white">
                      {row.accuracy.toFixed(1)}%
                    </td>
                    <td className="py-2 text-slate-400">
                      {row.sub ? (
                        <>
                          <span className="font-mono text-slate-200">{row.sub.label}</span> ×{row.sub.count}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
