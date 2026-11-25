
import {
  Activity,
  GitPullRequest,
  ShieldCheck,
} from "lucide-react";

const features = [
  {
    title: "Live Road Health",
    description: "Monitor road conditions using connected vehicles.",
    Icon: Activity,
  },
  {
    title: "Repair Pull Requests",
    description: "Manage road repairs and detect scheduling conflicts.",
    Icon: GitPullRequest,
  },
  {
    title: "Road CI Checks",
    description: "Verify completed repairs using vehicle observations.",
    Icon: ShieldCheck,
  },
];

function App() {
  return (
    <main className="min-h-screen bg-[#0b1220] px-6 py-12 text-white">
      <div className="mx-auto max-w-6xl">
        <header className="mb-14">
          <p className="mb-3 text-sm font-semibold tracking-[0.3em] text-emerald-400">
            FLEETGUARD LABS
          </p>

          <h1 className="text-5xl font-bold tracking-tight">
            ROAD.GIT <span className="text-emerald-400">CI</span>
          </h1>

          <p className="mt-4 text-lg text-slate-400">
            GitHub for India's Roads.
          </p>

          <p className="mt-2 text-slate-500">
            Cars detect it. Engineers fix it. Cars verify it.
          </p>
        </header>

        <section className="grid gap-5 md:grid-cols-3">
          {features.map(({ title, description, Icon }) => (
            <article
              key={title}
              className="rounded-2xl border border-slate-700 bg-slate-900 p-6"
            >
              <Icon className="mb-6 h-9 w-9 text-emerald-400" />

              <h2 className="mb-3 text-xl font-semibold">
                {title}
              </h2>

              <p className="text-sm leading-6 text-slate-400">
                {description}
              </p>
            </article>
          ))}
        </section>

        <footer className="mt-12 text-sm text-slate-500">
          Configure 2026 · Frontend preview only
        </footer>
      </div>
    </main>
  );
}

export default App;
