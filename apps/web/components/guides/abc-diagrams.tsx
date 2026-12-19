import { Dot, TrimmedArrow } from "@/components/guides/exchange-diagrams"
import {
  Arrow,
  ArrowHead,
  NODE_H,
  NODE_W,
  Node,
} from "@/components/guides/link-patterns-diagram"

/**
 * Original diagrams for /guides/abc-link-exchange: the two setups people call
 * an ABC exchange, who picks which end of the trade, and the 4-way loop vs.
 * the link wheel. Inline SVG on the design tokens so they follow light/dark
 * mode; each panel is its own SVG so labels stay readable when they stack.
 */

/** Centre of a <Node> placed at (x, y). */
const center = (x: number, y: number) => ({
  x: x + NODE_W / 2,
  y: y + NODE_H / 2,
})

/** Arrow between two node centres, trimmed so it starts and ends at the box edges. */
function NodeArrow({
  id,
  from,
  to,
}: {
  id: string
  from: { x: number; y: number }
  to: { x: number; y: number }
}) {
  const dx = Math.abs(to.x - from.x)
  const dy = Math.abs(to.y - from.y)
  const len = Math.hypot(dx, dy)
  // Distance from a box centre to its edge along the arrow's direction.
  const edge = Math.min(
    dx ? NODE_W / 2 / (dx / len) : Infinity,
    dy ? NODE_H / 2 / (dy / len) : Infinity
  )
  return (
    <TrimmedArrow
      id={id}
      x1={from.x}
      y1={from.y}
      x2={to.x}
      y2={to.y}
      trimStart={edge + 3}
      trimEnd={edge + 4}
    />
  )
}

/** Dashed "same owner" box around the sites one person controls. */
function OwnerBox({
  x,
  y,
  width,
  height,
  labelY,
}: {
  x: number
  y: number
  width: number
  height: number
  labelY: number
}) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={14}
        className="fill-brand-tint stroke-brand-border"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <text
        x={x + width / 2}
        y={labelY}
        textAnchor="middle"
        className="fill-ink-muted text-[11px] font-medium"
      >
        same owner
      </text>
    </>
  )
}

function DiagramPanel({
  title,
  body,
  children,
}: {
  title: string
  body: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col rounded-xl border border-border bg-surface p-4 shadow-card">
      <div className="flex flex-1 items-center">
        <div className="mx-auto w-full max-w-[260px]">{children}</div>
      </div>
      <p className="mt-2 font-heading text-[15px] font-bold text-ink">
        {title}
      </p>
      <div className="mt-1 text-sm leading-6 text-ink-secondary">{body}</div>
    </div>
  )
}

/* ---------- 1. The two setups people call an ABC exchange ---------- */

const TRI = {
  a: { x: 20, y: 70 },
  b: { x: 136, y: 22 },
  c: { x: 136, y: 118 },
}

const LOOP = {
  a: { x: 78, y: 14 },
  b: { x: 146, y: 118 },
  c: { x: 10, y: 118 },
}

export function AbcSetupsDiagram() {
  return (
    <figure className="my-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <DiagramPanel
          title="The triangle (most common)"
          body="One person owns B and C. B links to A, and A pays it back with a link to C. A never links to the site that linked to it."
        >
          <svg viewBox="0 0 220 192" role="img" aria-labelledby="abc-tri">
            <title id="abc-tri">
              Site B links to site A, and site A links to site C. Sites B and C
              have the same owner.
            </title>
            <ArrowHead id="abc-ah-1" />
            <OwnerBox x={124} y={10} width={88} height={156} labelY={184} />
            <Node x={TRI.a.x} y={TRI.a.y} label="Site A" />
            <Node x={TRI.b.x} y={TRI.b.y} label="Site B" />
            <Node x={TRI.c.x} y={TRI.c.y} label="Site C" />
            <NodeArrow
              id="abc-ah-1"
              from={center(TRI.b.x, TRI.b.y)}
              to={center(TRI.a.x, TRI.a.y)}
            />
            <NodeArrow
              id="abc-ah-1"
              from={center(TRI.a.x, TRI.a.y)}
              to={center(TRI.c.x, TRI.c.y)}
            />
          </svg>
        </DiagramPanel>
        <DiagramPanel
          title="The loop (three owners)"
          body="Three different sites: A links to B, B links to C, and C links back to A. Credit platforms use this shape so that no two members link to each other."
        >
          <svg viewBox="0 0 220 172" role="img" aria-labelledby="abc-loop">
            <title id="abc-loop">
              Site A links to site B, site B links to site C, and site C links
              to site A
            </title>
            <ArrowHead id="abc-ah-2" />
            <Node x={LOOP.a.x} y={LOOP.a.y} label="Site A" />
            <Node x={LOOP.b.x} y={LOOP.b.y} label="Site B" />
            <Node x={LOOP.c.x} y={LOOP.c.y} label="Site C" />
            <NodeArrow
              id="abc-ah-2"
              from={center(LOOP.a.x, LOOP.a.y)}
              to={center(LOOP.b.x, LOOP.b.y)}
            />
            <NodeArrow
              id="abc-ah-2"
              from={center(LOOP.b.x, LOOP.b.y)}
              to={center(LOOP.c.x, LOOP.c.y)}
            />
            <NodeArrow
              id="abc-ah-2"
              from={center(LOOP.c.x, LOOP.c.y)}
              to={center(LOOP.a.x, LOOP.a.y)}
            />
          </svg>
        </DiagramPanel>
      </div>
      <figcaption className="mt-3 text-sm leading-6 text-ink-muted">
        Two setups go by the name &quot;ABC link exchange.&quot; In both, every
        link exists because of the deal; only the shape changes.
      </figcaption>
    </figure>
  )
}

/* ---------- 2. Who picks which end of the trade ---------- */

function TradeRows({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="mt-1 space-y-1.5">
      {rows.map((row) => (
        <div key={row.label} className="flex gap-2">
          <dt className="w-[4.5rem] shrink-0 font-semibold text-ink">
            {row.label}
          </dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function AbcTradeDiagram() {
  return (
    <figure className="my-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <DiagramPanel
          title="Direct swap: you see both ends"
          body={
            <TradeRows
              rows={[
                { label: "You give", value: "a link to B, a site you vetted" },
                { label: "You get", value: "a link from that same site" },
              ]}
            />
          }
        >
          <svg viewBox="0 0 220 120" role="img" aria-labelledby="abc-direct">
            <title id="abc-direct">
              Your site and site B link to each other
            </title>
            <ArrowHead id="abc-ah-3" />
            <Node x={24} y={40} label="You" />
            <Node x={132} y={40} label="Site B" />
            <Arrow id="abc-ah-3" x1={90} y1={52} x2={129} y2={52} />
            <Arrow id="abc-ah-3" x1={130} y1={68} x2={91} y2={68} />
          </svg>
        </DiagramPanel>
        <DiagramPanel
          title="ABC swap: they pick both ends"
          body={
            <TradeRows
              rows={[
                {
                  label: "You give",
                  value: "a link to C, the site they most want to grow",
                },
                {
                  label: "You get",
                  value: "a link from B, the site they can most spare",
                },
              ]}
            />
          }
        >
          <svg viewBox="0 0 220 192" role="img" aria-labelledby="abc-trade">
            <title id="abc-trade">
              Site B links to your site, and your site links to site C. The
              other party owns both B and C and chooses which one gives and
              which one receives.
            </title>
            <ArrowHead id="abc-ah-4" />
            <OwnerBox x={124} y={10} width={88} height={156} labelY={184} />
            <Node x={TRI.a.x} y={TRI.a.y} label="You" />
            <Node x={TRI.b.x} y={TRI.b.y} label="Site B" />
            <Node x={TRI.c.x} y={TRI.c.y} label="Site C" />
            <NodeArrow
              id="abc-ah-4"
              from={center(TRI.b.x, TRI.b.y)}
              to={center(TRI.a.x, TRI.a.y)}
            />
            <NodeArrow
              id="abc-ah-4"
              from={center(TRI.a.x, TRI.a.y)}
              to={center(TRI.c.x, TRI.c.y)}
            />
          </svg>
        </DiagramPanel>
      </div>
      <figcaption className="mt-3 text-sm leading-6 text-ink-muted">
        In a direct swap, the site you link to is the site that links to you. In
        an ABC swap, the other side decides which of its sites gives the link
        and which one receives yours.
      </figcaption>
    </figure>
  )
}

/* ---------- 3. 4-way loop vs. link wheel ---------- */

const SQUARE = [
  { x: 20, y: 14, label: "Site A" },
  { x: 136, y: 14, label: "Site B" },
  { x: 136, y: 122, label: "Site C" },
  { x: 20, y: 122, label: "Site D" },
]

const WHEEL_CENTER = { x: 110, y: 86 }
const WHEEL_R = 26
const WHEEL = Array.from({ length: 6 }, (_, i) => {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 6
  return {
    x: WHEEL_CENTER.x + Math.cos(angle) * 68,
    y: WHEEL_CENTER.y + Math.sin(angle) * 68,
  }
})

export function LinkWheelDiagram() {
  return (
    <figure className="my-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <DiagramPanel
          title="4-way loop"
          body="A links to B, B to C, C to D, and D back to A. One more corner than a triangle, and one more site in on the deal."
        >
          <svg viewBox="0 0 220 176" role="img" aria-labelledby="abc-four">
            <title id="abc-four">
              Four sites linking in a loop: A to B, B to C, C to D, and D to A
            </title>
            <ArrowHead id="abc-ah-5" />
            {SQUARE.map((node) => (
              <Node key={node.label} x={node.x} y={node.y} label={node.label} />
            ))}
            {SQUARE.map((node, i) => {
              const next = SQUARE[(i + 1) % SQUARE.length]!
              return (
                <NodeArrow
                  key={`arrow-${node.label}`}
                  id="abc-ah-5"
                  from={center(node.x, node.y)}
                  to={center(next.x, next.y)}
                />
              )
            })}
          </svg>
        </DiagramPanel>
        <DiagramPanel
          title="Link wheel"
          body="A ring of sites, often built by one person, that link to each other and all point at one target site. Google calls it a link scheme."
        >
          <svg viewBox="0 0 220 176" role="img" aria-labelledby="abc-wheel">
            <title id="abc-wheel">
              Six small sites linking to each other in a ring, each also linking
              to one target site in the middle
            </title>
            <ArrowHead id="abc-ah-6" />
            {WHEEL.map((node, i) => {
              const next = WHEEL[(i + 1) % WHEEL.length]!
              return (
                <g key={`wheel-${i}`}>
                  <TrimmedArrow
                    id="abc-ah-6"
                    x1={node.x}
                    y1={node.y}
                    x2={next.x}
                    y2={next.y}
                    trimStart={11}
                    trimEnd={12}
                  />
                  <TrimmedArrow
                    id="abc-ah-6"
                    x1={node.x}
                    y1={node.y}
                    x2={WHEEL_CENTER.x}
                    y2={WHEEL_CENTER.y}
                    trimStart={11}
                    trimEnd={WHEEL_R + 3}
                  />
                </g>
              )
            })}
            <circle
              cx={WHEEL_CENTER.x}
              cy={WHEEL_CENTER.y}
              r={WHEEL_R}
              className="fill-card stroke-border"
              strokeWidth={1.5}
            />
            <text
              x={WHEEL_CENTER.x}
              y={WHEEL_CENTER.y}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-ink text-[11px] font-semibold"
            >
              Target
            </text>
            {WHEEL.map((node, i) => (
              <Dot key={`dot-${i}`} cx={node.x} cy={node.y} />
            ))}
          </svg>
        </DiagramPanel>
      </div>
      <figcaption className="mt-3 text-sm leading-6 text-ink-muted">
        Adding sites changes the shape of the deal, not what it is. More sites
        means more people who can remove your link, and a bigger footprint.
      </figcaption>
    </figure>
  )
}
