const CONTRIBUTORS = [
  {
    name: 'Vishwajith G S',
    role: 'Backend and AI pipeline',
  },
  {
    name: 'Harish K',
    role: 'Frontend and design system',
  },
  {
    name: 'Yaswanth V',
    role: 'Full-stack integration and UI polish',
  },
] as const;

export function DevelopedBySection() {
  return (
    <section
      id="developed-by"
      className="scroll-mt-16 border-t border-border bg-surface py-10"
    >
      <div className="mx-auto w-full max-w-6xl space-y-4 px-4 sm:px-6 lg:px-8">
        <div className="space-y-1">
          <h2 className="font-heading text-xl font-semibold text-secondary sm:text-2xl">
            Built at TCE
          </h2>
          <p className="text-sm text-muted-fg">
            Department of Artificial Intelligence.
          </p>
        </div>

        <ul className="divide-y divide-border sm:flex sm:divide-x sm:divide-y-0">
          {CONTRIBUTORS.map((person, idx) => (
            <li
              key={person.name}
              className={`py-3 sm:py-0 ${idx > 0 ? 'sm:pl-8' : ''} ${
                idx < CONTRIBUTORS.length - 1 ? 'sm:pr-8' : ''
              }`}
            >
              <p className="font-heading text-base font-semibold text-fg">
                {person.name}
              </p>
              <p className="mt-0.5 text-sm text-muted-fg">{person.role}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
